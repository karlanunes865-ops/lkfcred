"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type DossierItem = {
  item_id: string;
  occurred_at: string;
  direction: "in" | "out" | "internal";
  source_type: "client" | "bot" | "seller" | "system";
  author_name: string;
  item_type: string;
  title: string;
  content?: string | null;
  status: string;
  technical_id?: string | null;
  attachment_count: number;
};

type DossierResponse = {
  items: DossierItem[];
  pagination: { page: number; page_size: number; total: number };
};

type Props = { clientId: number; clientName: string; phone?: string; responsible?: string; stage?: string; token: string };
const filters = [["all", "Todos"], ["client", "Cliente"], ["bot", "Bot"], ["seller", "Vendedor"], ["system", "Sistema"], ["files", "Arquivos"]] as const;

function sourceLabel(item: DossierItem) {
  if (item.source_type === "client") return "Cliente";
  if (item.source_type === "bot") return "Bot LKFCRED";
  if (item.source_type === "seller") return item.author_name || "Vendedor";
  return "Sistema";
}

function directionLabel(direction: DossierItem["direction"]) {
  return direction === "in" ? "Recebida" : direction === "out" ? "Enviada" : "Interna / sistema";
}

export function ClientDossier({ clientId, clientName, phone, responsible, stage, token }: Props) {
  const [data, setData] = useState<DossierResponse>({ items: [], pagination: { page: 1, page_size: 30, total: 0 } });
  const [filter, setFilter] = useState("all");
  const [order, setOrder] = useState("desc");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!clientId || !token) return;
    setLoading(true); setError("");
    const params = new URLSearchParams({ filter, order, page: String(page), page_size: "30" });
    if (search.trim()) params.set("search", search.trim());
    try {
      const response = await fetch(`/api/clients/${clientId}/dossier?${params}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload?.error || "Não foi possível carregar o Dossiê.");
      setData(payload as DossierResponse);
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Não foi possível carregar o Dossiê."); }
    finally { setLoading(false); }
  }, [clientId, filter, order, page, search, token]);

  useEffect(() => {
    const pendingLoad = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(pendingLoad);
  }, [load]);

  const lastInteraction = useMemo(() => data.items[0]?.occurred_at, [data.items]);
  async function openDocument(item: DossierItem) {
    const id = item.item_id.startsWith("document:") ? item.item_id.split(":")[1] : "";
    if (!id) return;
    const response = await fetch(`/api/clients/${clientId}/dossier/documents/${id}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
    if (!response.ok) { setError(response.status === 404 ? "Arquivo não encontrado ou não pertence a este cliente." : "Não foi possível abrir o arquivo."); return; }
    const blob = await response.blob(); const url = URL.createObjectURL(blob); window.open(url, "_blank", "noopener,noreferrer"); window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  return <section className="mt-2 overflow-hidden rounded-xl border border-[#cdd8c2] bg-white shadow-sm" aria-label="Dossiê e WhatsApp do cliente">
    <header className="border-b border-[#d8e1d0] bg-[#17200f] px-4 py-3 text-white">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#cbe55c]">Dossiê / WhatsApp</p><h2 className="mt-1 text-lg font-semibold">{clientName || "Cliente"}</h2><p className="text-xs text-[#dbe6d3]">{phone || "Telefone não informado"} · {responsible || "Responsável não informado"}</p></div>
        <div className="text-right text-xs text-[#dbe6d3]"><div>{stage || "Etapa não informada"}</div><div>Última interação: {lastInteraction ? new Date(lastInteraction).toLocaleString("pt-BR") : "sem histórico"}</div></div>
      </div>
    </header>
    <div className="space-y-3 p-3">
      <div className="flex flex-wrap gap-2" aria-label="Filtros do histórico">{filters.map(([key,label]) => <button key={key} type="button" onClick={()=>{ setFilter(key); setPage(1); }} className={`rounded-full border px-3 py-1 text-xs font-semibold ${filter===key?"border-[#607d2f] bg-[#d8ff1f] text-[#17200f]":"border-slate-300 bg-white text-slate-600 hover:bg-slate-50"}`}>{label}</button>)}</div>
      <div className="grid gap-2 sm:grid-cols-[1fr_190px_auto]"><label className="sr-only" htmlFor="dossier-search">Pesquisar no histórico</label><input id="dossier-search" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="Pesquisar no histórico" value={search} onChange={(event)=>{ setSearch(event.target.value); setPage(1); }} /><select aria-label="Ordenação" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" value={order} onChange={(event)=>{ setOrder(event.target.value); setPage(1); }}><option value="desc">Mais novo primeiro</option><option value="asc">Mais antigo primeiro</option></select><button className="rounded-lg bg-[#17200f] px-3 py-2 text-sm font-semibold text-white" onClick={()=>void load()} type="button">Atualizar</button></div>
      {loading ? <div className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">Carregando histórico…</div> : null}
      {error ? <div role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">{error}</div> : null}
      {!loading && !error && data.items.length===0 ? <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">Este cliente ainda não possui mensagens ou eventos registrados.</div> : null}
      <ol className="relative space-y-3 border-l-2 border-[#dbe6d3] pl-5">{data.items.map(item => <li key={item.item_id} className="relative rounded-lg border border-slate-200 bg-[#fbfcf9] p-3"><span className="absolute -left-[27px] top-4 h-3 w-3 rounded-full border-2 border-white bg-[#6ea04a]" aria-hidden="true"/><div className="flex flex-wrap items-center justify-between gap-2"><div className="flex flex-wrap items-center gap-2"><span className="rounded bg-[#eef4e9] px-2 py-0.5 text-[11px] font-bold text-[#30461f]">{sourceLabel(item)}</span><span className="text-[11px] font-semibold text-slate-600">{directionLabel(item.direction)}</span><span className="text-[11px] text-slate-500">{item.item_type}</span></div><time className="text-[11px] text-slate-500">{new Date(item.occurred_at).toLocaleString("pt-BR")}</time></div><h3 className="mt-2 text-sm font-semibold text-[#17200f]">{item.title}</h3>{item.content && item.content!==item.title ? <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-700">{item.content}</p> : null}<div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500"><span>Status: {item.status} · ID: {item.technical_id || item.item_id}</span>{item.item_id.startsWith("document:") ? <button type="button" onClick={()=>void openDocument(item)} className="rounded border border-[#7c995f] bg-[#eef4e9] px-2 py-1 font-semibold text-[#1f2a13]">Abrir arquivo</button> : null}</div></li>)}</ol>
      {data.pagination.total>data.pagination.page_size ? <nav className="flex items-center justify-between text-xs" aria-label="Paginação do Dossiê"><button disabled={page<=1} onClick={()=>setPage(value=>Math.max(1,value-1))} className="rounded border px-3 py-1 disabled:opacity-40">Anterior</button><span>Página {page} · {data.pagination.total} registros</span><button disabled={page*data.pagination.page_size>=data.pagination.total} onClick={()=>setPage(value=>value+1)} className="rounded border px-3 py-1 disabled:opacity-40">Próxima</button></nav> : null}
    </div>
  </section>;
}
