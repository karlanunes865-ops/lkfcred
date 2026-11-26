"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { ClientDossier } from "@/components/clientDossier";

type Client = {
  id: number;
  cpf: string;
  name: string;
  email?: string | null;
  phones_json?: string[] | null;
  profile_json?: ClientProfile | null;
  created_at: string;
};

type ClientProfile = {
  fone_comercial: string;
  n_identificacao: string;
  fone_recados: string;
  nome_recados: string;
  rua: string;
  bairro: string;
  cidade: string;
  uf: string;
  rg: string;
  orgao_emissor: string;
  data_expedicao: string;
  nascimento: string;
  uf_nasc: string;
  mae: string;
  pai: string;
  estado_civil: string;
  escolaridade: string;
  beneficio1_numero: string;
  beneficio1_esp: string;
  beneficio1_produto: string;
  beneficio1_upag: string;
  beneficio2_numero: string;
  beneficio2_esp: string;
  beneficio2_produto: string;
  beneficio2_upag: string;
  beneficio3_numero: string;
  beneficio3_esp: string;
  beneficio3_produto: string;
  beneficio3_upag: string;
};

type SearchResult = {
  query: string;
  clients: Array<{ id: number; cpf: string; name: string; email?: string | null; phones_json?: string[] | null; profile_json?: ClientProfile | null; created_at: string }>;
  documents: Array<{
    id: number;
    client_id: number;
    client_name: string;
    client_cpf: string;
    filename: string;
    mime_type: string;
    size_bytes: number;
    created_at: string;
  }>;
};

type AuditItem = {
  id: number;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
};

type CallLog = {
  id: number;
  client_id: number | null;
  username: string | null;
  phone: string | null;
  provider: string | null;
  status: string | null;
  provider_call_id: string | null;
  recording_url: string | null;
  created_at: string;
};

type TelephonySettings = {
  sip_user: string;
  sip_proxy: string;
  sip_transport: "UDP" | "TCP" | "TLS";
  has_password: boolean;
};

type SessionUser = {
  id: number;
  username: string;
  role: "administrador" | "gerente" | "operador" | "vendedor" | "admin";
};

type UserRow = {
  id: number;
  username: string;
  role: "administrador" | "gerente" | "operador" | "vendedor" | "admin";
  created_at: string;
};

type Appointment = {
  id: number;
  client_id: number | null;
  client_name: string;
  client_cpf: string | null;
  phone: string | null;
  subject: string;
  notes: string | null;
  scheduled_for: string;
  created_by: string;
  status: string;
  telemarketing_status_id?: number | null;
  telemarketing_status_descricao?: string | null;
  created_at: string;
};

type AppointmentResult = {
  view: string;
  date: string;
  rangeStart: string;
  rangeEnd: string;
  items: Appointment[];
};

type TelemarketingFlowAction = "agendar_retorno" | "retornar_campanha" | "somente_chama";
type TelemarketingPhoneQualification = "nada" | "ocupado" | "caixa_postal" | "nao_atende" | "errado" | "numero_incorreto" | "obtido_contato";
type TelemarketingStatus = {
  id: number;
  descricao: string;
  restrito_grupo: string | null;
  ativo: boolean;
  orientacao: string | null;
  destacar: boolean;
  operacao_efetivada: boolean;
  cor: string | null;
  trocar_usuario: boolean;
  nao_contactar_novamente: boolean;
  status_controle: boolean;
  auto_remover_dias: number;
  confirmar_selecao: boolean;
  dispensar_observacao: boolean;
  manter_em_outras_campanhas: boolean;
  manter_outros_retornos: boolean;
  ligar_proximo_numero: boolean;
  retornar_ligacao: boolean;
  qualificacao_telefone: TelemarketingPhoneQualification;
  executar_ao_tabular: string | null;
  acao_fluxo: TelemarketingFlowAction;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

type TelemarketingStatusForm = {
  descricao: string;
  restrito_grupo: string;
  ativo: boolean;
  orientacao: string;
  destacar: boolean;
  operacao_efetivada: boolean;
  cor: string;
  trocar_usuario: boolean;
  nao_contactar_novamente: boolean;
  status_controle: boolean;
  auto_remover_dias: string;
  confirmar_selecao: boolean;
  dispensar_observacao: boolean;
  manter_em_outras_campanhas: boolean;
  manter_outros_retornos: boolean;
  ligar_proximo_numero: boolean;
  retornar_ligacao: boolean;
  qualificacao_telefone: TelemarketingPhoneQualification;
  executar_ao_tabular: string;
  acao_fluxo: TelemarketingFlowAction;
};

type Campaign = {
  id: number;
  nome: string;
  descricao: string | null;
  status: "ativa" | "pausada" | "encerrada";
  modo_distribuicao: "sequencial" | "round_robin";
  total_leads?: number;
  novos?: number;
  retorno_agendado?: number;
  em_atendimento?: number;
  concluidos?: number;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
};

type CampaignLead = {
  id: number;
  campaign_id: number;
  cliente_id: number | null;
  legacy_client_id: number | null;
  nome: string;
  cpf: string | null;
  telefone: string | null;
  assigned_to: number | null;
  assigned_username?: string | null;
  estado: "novo" | "em_atendimento" | "retorno_agendado" | "concluido" | "descartado";
  prioridade: number;
  last_status_id: number | null;
  last_observacao: string | null;
  next_contact_at: string | null;
  opened_at: string | null;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
};

type AgendaView = "month" | "week" | "day" | "list";
type ViewMode = "dashboard" | "pipeline" | "whatsappKanban" | "clientes" | "auditoria" | "agenda" | "usuarios" | "statusTelemarketing" | "campanhas" | "consultaOffline";
type IntegrationPanel =
  | "lemitt"
  | "consultaOffline"
  | "brb360"
  | "portalConsignado"
  | "discador"
  | "whatsapp"
  | "instagram"
  | "facebook"
  | "tiktok"
  | "googleAds"
  | "sms"
  | "ura"
  | null;
type UserRole = "administrador" | "gerente" | "operador" | "vendedor" | "admin";
type DashboardModule = {
  key: string;
  title: string;
  subtitle: string;
  category: string;
  status: string;
  roles: UserRole[];
  targetView?: ViewMode;
  integrationPanel?: Exclude<IntegrationPanel, null>;
};
type ModulePermission = {
  key: string;
  name: string;
  description?: string | null;
  category?: string | null;
  enabled?: boolean;
  sort_order?: number;
  can_view: boolean;
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
  can_export: boolean;
  can_configure: boolean;
  can_approve: boolean;
};
type ModulePermissionFlag =
  | "can_view"
  | "can_create"
  | "can_edit"
  | "can_delete"
  | "can_export"
  | "can_configure"
  | "can_approve";
type IntegrationCredentials = {
  lemitt_login: string;
  lemitt_password: string;
  whatsapp_number: string;
  whatsapp_password: string;
  instagram_login: string;
  instagram_password: string;
  facebook_login: string;
  facebook_password: string;
  tiktok_login: string;
  tiktok_password: string;
  google_ads_login: string;
  google_ads_password: string;
  sms_login: string;
  sms_password: string;
  ura_login: string;
  ura_password: string;
  offline_login: string;
  offline_password: string;
  brb360_login: string;
  brb360_password: string;
  portal_login: string;
  portal_password: string;
};

type IntegrationSavedPasswordFlags = Record<Exclude<IntegrationPanel, null>, boolean>;

type IntegrationConnectionResponse = {
  id?: number | null;
  panel: Exclude<IntegrationPanel, null>;
  connection_name: string;
  login_value: string;
  limit_enabled: boolean;
  active_enabled: boolean;
  has_password: boolean;
  password_mask?: string;
};

type SavedIntegrationConnection = IntegrationConnectionResponse & {
  created_at?: string | null;
  updated_at?: string | null;
};

type IntegrationSessionResponse = {
  id?: number | null;
  panel: Exclude<IntegrationPanel, null>;
  status: "desconectada" | "aguardando_captcha" | "pronta" | "expirada" | "erro";
  notes: string;
  session_started_at?: string | null;
  session_ready_at?: string | null;
  expires_at?: string | null;
  last_error?: string;
};

type IntegrationActionMode = "conexao" | "individual" | "lote" | "progresso";
type IntegrationJob = {
  id: number;
  panel: Exclude<IntegrationPanel, null>;
  total: number;
  processed: number;
  synced_clients?: number;
  connection_name?: string | null;
  notes?: string | null;
  status: "aguardando_conexao" | "fila_criada" | "em_preparo" | "processado_parcial" | "concluido" | "erro";
  created_at: string;
  source: "texto";
};

type GuidedBatchItem = {
  id: number;
  cpf: string;
  nome?: string | null;
  status_consulta: string;
};

type PipelineLead = {
  id: number;
  legacy_client_id?: number | null;
  nome: string;
  cpf: string;
  telefone?: string | null;
  email?: string | null;
  convenio?: string | null;
  banco?: string | null;
  etapa?: string | null;
  cliente_status?: string | null;
  proposta_status?: string | null;
  parcela?: string | number | null;
  prazo?: string | number | null;
  total_documentos?: number;
  origem?: string | null;
  created_at?: string;
};

type PipelineStage = {
  key: string;
  title: string;
  leads: PipelineLead[];
};

type WhatsAppStageKey = "nova" | "em_atendimento" | "aguardando_cliente" | "proposta" | "fechado" | "perdido";

type WhatsAppAttachment = {
  tipo: string;
  mime: string;
  nome: string;
  legenda: string;
  url: string;
  storageKey?: string;
  providerMessageId?: string;
  downloadUrl?: string;
  precisaDecodificar?: boolean;
  arquivoGuardado: boolean;
};

type WhatsAppMessage = {
  id: string;
  direcao: "in" | "out" | "internal";
  texto: string;
  enviadaEm: string;
  evento: string;
  anexos: WhatsAppAttachment[];
};

type WhatsAppConversation = {
  id: string;
  cliente: string;
  telefone: string;
  vendedor: string;
  stage: WhatsAppStageKey;
  ultimaMensagem: string;
  ultimaMensagemEm: string;
  atualizadoEm?: string;
  kanbanAtualizadoEm?: string;
  origem: "Evolution" | "Manual" | "Campanha";
  naoLidas: number;
  prioridade: "normal" | "alta";
  bot?: {
    status: "inactive" | "active" | "human" | "completed" | string;
    etapa?: string;
    respostas?: Record<string, unknown>;
    atualizadoEm?: string;
  };
  mensagens?: WhatsAppMessage[];
};

type WhatsAppStage = {
  key: WhatsAppStageKey;
  title: string;
  hint: string;
  accent: string;
  soft: string;
  text: string;
};

type ClientTabKey = "dados" | "informacoes" | "simular" | "monitores";

const API_URL = "/api";

const WHATSAPP_KANBAN_STORAGE_KEY = "lkfcred_whatsapp_kanban_v1";

const WHATSAPP_STAGES: WhatsAppStage[] = [
  { key: "nova", title: "Nova conversa", hint: "Entrou agora", accent: "#f2b84b", soft: "rgba(242,184,75,0.14)", text: "#ffe5ad" },
  { key: "em_atendimento", title: "Em atendimento", hint: "Vendedor falando", accent: "#55c878", soft: "rgba(85,200,120,0.14)", text: "#bff5ce" },
  { key: "aguardando_cliente", title: "Aguardando cliente", hint: "Retorno pendente", accent: "#d8ff1f", soft: "rgba(216,255,31,0.13)", text: "#eaff87" },
  { key: "proposta", title: "Proposta", hint: "Simulacao ou formalizacao", accent: "#ff7a45", soft: "rgba(255,122,69,0.15)", text: "#ffc4aa" },
  { key: "fechado", title: "Fechado", hint: "Venda ganha", accent: "#49d2c2", soft: "rgba(73,210,194,0.14)", text: "#b8fff6" },
  { key: "perdido", title: "Perdido", hint: "Sem negocio", accent: "#e05b6f", soft: "rgba(224,91,111,0.14)", text: "#ffc1ca" },
];

const CLIENT_TABS: { key: ClientTabKey; label: string }[] = [
  { key: "dados", label: "Dados Cadastrais" },
  { key: "informacoes", label: "Dossiê / WhatsApp" },
  { key: "simular", label: "Simular" },
  { key: "monitores", label: "Monitores" },
];

function toDateInputValue(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatShortDateTime(value: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function whatsappAttachmentName(attachment: WhatsAppAttachment) {
  return attachment.nome || attachment.legenda || attachment.mime || attachment.tipo || "anexo";
}

function whatsappAttachmentHref(attachment: WhatsAppAttachment) {
  if (attachment.downloadUrl) return attachment.downloadUrl;
  if (!attachment.url) return "";
  if (attachment.url.includes(".enc?") || attachment.url.endsWith(".enc")) return "";
  return attachment.url;
}

function whatsappMessageOrigin(message: Pick<WhatsAppMessage, "direcao" | "evento">) {
  const event = String(message.evento || "").toUpperCase();
  if (message.direcao === "internal") return event.startsWith("BOT_") ? "Bot · nota interna" : "CRM · nota interna";
  if (message.direcao === "in") return "Cliente · WhatsApp";
  if (event.startsWith("TRIAGE_") || event.startsWith("BOT_")) return "Bot · WhatsApp";
  return "Vendedor · CRM";
}

const AGENTES = [
  { ramal: "301207", nome: "ANGELICA", status: "Offline", borda: "border-green-500" },
  { ramal: "301208", nome: "JESSICA", status: "Offline", borda: "border-red-400" },
  { ramal: "301209", nome: "JESSICA2", status: "Deslogado", borda: "border-red-400" },
  { ramal: "301210", nome: "ELOA", status: "Offline", borda: "border-red-400" },
  { ramal: "301211", nome: "LETICIA", status: "Offline", borda: "border-green-500" },
];

const SEARCH_OPTIONS = [
  "padrao",
  "emprestimo",
  "protocolo",
  "beneficio",
  "tarefa historico",
  "campanha",
  "usuario",
  "cadastro",
  "email",
  "telefone",
  "atendimento",
  "site",
  "ficha de credito",
  "lancamento",
  "receita",
  "despesa",
];

const INTEGRATION_CARDS = [
  {
    key: "lemitt",
    title: "Lemitt",
    subtitle: "Consulta de esteira e dados comerciais",
    hint: "login e senha da integração",
  },
  {
    key: "consultaOffline",
    title: "Consulta Offline",
    subtitle: "Dados e enriquecimento cadastral",
    hint: "consulta manual e em lote",
  },
  {
    key: "brb360",
    title: "BRB360",
    subtitle: "Operação bancária e retorno de consulta",
    hint: "consulta com regra própria",
  },
  {
    key: "portalConsignado",
    title: "Portal do Consignado",
    subtitle: "Margem, convênio e retorno por CPF",
    hint: "usa login do portal",
  },
  {
    key: "whatsapp",
    title: "WhatsApp / Evolution",
    subtitle: "Conversas, automação e Kanban de atendimento",
    hint: "número, instância ou token da Evolution",
  },
  {
    key: "instagram",
    title: "Instagram",
    subtitle: "Leads de direct, formulário e comentários",
    hint: "conexão Meta Business",
  },
  {
    key: "facebook",
    title: "Facebook",
    subtitle: "Leads de página, anúncios e formulários",
    hint: "conexão Meta Business",
  },
  {
    key: "tiktok",
    title: "TikTok",
    subtitle: "Leads de campanhas e formulários",
    hint: "conta ou token do TikTok Ads",
  },
  {
    key: "googleAds",
    title: "Google Ads",
    subtitle: "Leads de tráfego pago e campanhas",
    hint: "conta, tag ou webhook do Google",
  },
  {
    key: "sms",
    title: "SMS",
    subtitle: "Entrada de resposta e disparos assistidos",
    hint: "provedor de SMS",
  },
  {
    key: "ura",
    title: "URA",
    subtitle: "Leads de ligação, filas e retorno",
    hint: "telefonia ou discador",
  },
];

const INTEGRATION_LABELS: Record<Exclude<IntegrationPanel, null>, string> = {
  lemitt: "Lemitt",
  consultaOffline: "Consulta Offline",
  brb360: "BRB360",
  portalConsignado: "Portal do Consignado",
  discador: "Discador",
  whatsapp: "WhatsApp",
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
  googleAds: "Google Ads",
  sms: "SMS",
  ura: "URA",
};

const CONSULTATION_PANELS: Exclude<IntegrationPanel, null>[] = ["lemitt", "consultaOffline", "brb360", "portalConsignado"];

const ALL_ROLES: UserRole[] = ["administrador", "gerente", "operador", "vendedor", "admin"];
const MANAGER_ROLES: UserRole[] = ["administrador", "gerente", "admin"];
const ADMIN_ROLES: UserRole[] = ["administrador", "admin"];

const CRM_MODULES: DashboardModule[] = [
  {
    key: "lkfcred",
    title: "LKF CRED",
    subtitle: "Landing page, simulacao e entrada de leads",
    category: "Producao",
    status: "Conectado ao site",
    roles: ALL_ROLES,
    targetView: "clientes",
  },
  {
    key: "leads",
    title: "Leads e clientes",
    subtitle: "Cadastro, busca, historico e pipeline",
    category: "CRM",
    status: "Modulo ativo",
    roles: ALL_ROLES,
    targetView: "pipeline",
  },
  {
    key: "agenda",
    title: "Agenda",
    subtitle: "Retornos, tarefas e proximos contatos",
    category: "Operacao",
    status: "Modulo ativo",
    roles: ALL_ROLES,
    targetView: "agenda",
  },
  {
    key: "campanhas",
    title: "Campanhas",
    subtitle: "Carteiras, distribuicao e filas de atendimento",
    category: "Operacao",
    status: "Gerente/admin",
    roles: MANAGER_ROLES,
    targetView: "campanhas",
  },
  {
    key: "whatsapp",
    title: "WhatsApp / Evolution",
    subtitle: "Atendimento, automacao e Kanban",
    category: "Canais",
    status: "Kanban",
    roles: MANAGER_ROLES,
    targetView: "whatsappKanban",
  },
  {
    key: "propostas_facta",
    title: "Propostas Facta",
    subtitle: "Simulacoes, propostas e retorno bancario",
    category: "Bancos",
    status: "Em integracao",
    roles: MANAGER_ROLES,
    targetView: "clientes",
  },
  {
    key: "consulta_margem",
    title: "Consulta de margem",
    subtitle: "INSS, CLT, FGTS, SIAPE e convenios",
    category: "Consultas",
    status: "Projeto",
    roles: MANAGER_ROLES,
    integrationPanel: "portalConsignado",
  },
  {
    key: "usuarios",
    title: "Usuarios e permissoes",
    subtitle: "Liberar abas e funcoes por usuario",
    category: "Administrativo",
    status: "Admin",
    roles: ADMIN_ROLES,
    targetView: "usuarios",
  },
  {
    key: "auditoria",
    title: "Auditoria",
    subtitle: "Historico de acesso e operacao",
    category: "Seguranca",
    status: "Admin",
    roles: ADMIN_ROLES,
    targetView: "auditoria",
  },
  {
    key: "lemitt",
    title: "Lemit",
    subtitle: "Consulta e enriquecimento cadastral",
    category: "Integracoes",
    status: "Configuravel",
    roles: MANAGER_ROLES,
    integrationPanel: "lemitt",
  },
  {
    key: "brb360",
    title: "BRB 360",
    subtitle: "Operacao bancaria e retorno de consulta",
    category: "Integracoes",
    status: "Configuravel",
    roles: MANAGER_ROLES,
    integrationPanel: "brb360",
  },
  {
    key: "discador",
    title: "Discador",
    subtitle: "Telefonia, ramais e click-to-call",
    category: "Canais",
    status: "Configuravel",
    roles: MANAGER_ROLES,
  },
];

function createEmptyIntegrationPasswordFlags(): IntegrationSavedPasswordFlags {
  return {
    lemitt: false,
    consultaOffline: false,
    brb360: false,
    portalConsignado: false,
    discador: false,
    whatsapp: false,
    instagram: false,
    facebook: false,
    tiktok: false,
    googleAds: false,
    sms: false,
    ura: false,
  };
}

const EMPTY_PROFILE: ClientProfile = {
  fone_comercial: "",
  n_identificacao: "",
  fone_recados: "",
  nome_recados: "",
  rua: "",
  bairro: "",
  cidade: "",
  uf: "",
  rg: "",
  orgao_emissor: "",
  data_expedicao: "",
  nascimento: "",
  uf_nasc: "",
  mae: "",
  pai: "",
  estado_civil: "",
  escolaridade: "",
  beneficio1_numero: "",
  beneficio1_esp: "",
  beneficio1_produto: "",
  beneficio1_upag: "",
  beneficio2_numero: "",
  beneficio2_esp: "",
  beneficio2_produto: "",
  beneficio2_upag: "",
  beneficio3_numero: "",
  beneficio3_esp: "",
  beneficio3_produto: "",
  beneficio3_upag: "",
};

const EMPTY_TELEMARKETING_STATUS_FORM: TelemarketingStatusForm = {
  descricao: "",
  restrito_grupo: "",
  ativo: true,
  orientacao: "",
  destacar: false,
  operacao_efetivada: false,
  cor: "#d9eac3",
  trocar_usuario: false,
  nao_contactar_novamente: false,
  status_controle: false,
  auto_remover_dias: "0",
  confirmar_selecao: false,
  dispensar_observacao: false,
  manter_em_outras_campanhas: false,
  manter_outros_retornos: false,
  ligar_proximo_numero: false,
  retornar_ligacao: false,
  qualificacao_telefone: "nada",
  executar_ao_tabular: "",
  acao_fluxo: "retornar_campanha",
};

function IconPhone({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2A19.86 19.86 0 0 1 3.1 5.18 2 2 0 0 1 5.08 3h3a2 2 0 0 1 2 1.72c.12.9.33 1.77.62 2.6a2 2 0 0 1-.45 2.11L9.03 10.68a16 16 0 0 0 4.29 4.29l1.25-1.25a2 2 0 0 1 2.11-.45c.83.29 1.7.5 2.6.62A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}

function IconWhatsApp({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M20.52 3.48A11.86 11.86 0 0 0 12.07 0 12 12 0 0 0 1.67 17.98L0 24l6.18-1.62A12 12 0 0 0 24 12.04a11.9 11.9 0 0 0-3.48-8.56zM12.07 21.9a9.83 9.83 0 0 1-5-1.36l-.36-.21-3.67.96.98-3.57-.23-.37a9.9 9.9 0 1 1 8.28 4.55zm5.43-7.42c-.3-.15-1.77-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.95 1.17-.17.2-.35.22-.65.07-.3-.15-1.28-.47-2.43-1.49a9.18 9.18 0 0 1-1.68-2.08c-.18-.3-.02-.46.13-.61.14-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.5h-.57c-.2 0-.52.07-.8.37-.27.3-1.05 1.02-1.05 2.5s1.08 2.9 1.23 3.1c.15.2 2.13 3.25 5.16 4.56.72.31 1.28.5 1.72.63.72.23 1.37.2 1.88.12.58-.09 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35z" />
    </svg>
  );
}

function IconDialer({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 5h16v14H4z" />
      <path d="M8 9h8" />
      <path d="M8 13h3" />
      <path d="M15 13h1" />
      <path d="M8 17h1" />
      <path d="M12 17h1" />
    </svg>
  );
}

function IconEllipsis({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="12" cy="5" r="2" />
      <circle cx="12" cy="12" r="2" />
      <circle cx="12" cy="19" r="2" />
    </svg>
  );
}

function IconGridDots({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="5" cy="5" r="2" />
      <circle cx="12" cy="5" r="2" />
      <circle cx="19" cy="5" r="2" />
      <circle cx="5" cy="12" r="2" />
      <circle cx="12" cy="12" r="2" />
      <circle cx="19" cy="12" r="2" />
      <circle cx="5" cy="19" r="2" />
      <circle cx="12" cy="19" r="2" />
      <circle cx="19" cy="19" r="2" />
    </svg>
  );
}

function IconSms({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      <path d="M8 9h8" />
      <path d="M8 13h5" />
    </svg>
  );
}

function IconMobile({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="7" y="2" width="10" height="20" rx="2" ry="2" />
      <line x1="12" y1="18" x2="12.01" y2="18" />
    </svg>
  );
}

function IconOfficePhone({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" ry="2" />
      <path d="M7 9h10" />
      <path d="M7 13h6" />
    </svg>
  );
}

function IconCopy({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function IconPaperclip({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
    </svg>
  );
}

function IconTrash({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="3 6 5 6 21 6" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <line x1="10" y1="11" x2="10" y2="17" />
      <line x1="14" y1="11" x2="14" y2="17" />
    </svg>
  );
}

function IconUserLock({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <rect x="15.5" y="12.5" width="7" height="5" rx="1.5" />
      <path d="M17 12.5v-1a2 2 0 0 1 4 0v1" />
    </svg>
  );
}

export default function Home() {
  const [token, setToken] = useState("");
  const [me, setMe] = useState<SessionUser | null>(null);
  const [view, setView] = useState<ViewMode>("dashboard");

  const [loginUser, setLoginUser] = useState("admin");
  const [loginPass, setLoginPass] = useState("Admin@123");

  const [name, setName] = useState("MARIA TESTE");
  const [cpf, setCpf] = useState("12345678900");
  const [clientEmail, setClientEmail] = useState("");
  const [isEditingClient, setIsEditingClient] = useState(false);
  const [clientId, setClientId] = useState<number | null>(null);
  const [uploadClientId, setUploadClientId] = useState("");
  const [query, setQuery] = useState("Maria");
  const [file, setFile] = useState<File | null>(null);
  const [kanbanFiles, setKanbanFiles] = useState<Record<string, File | null>>({});
  const [kanbanUploadingId, setKanbanUploadingId] = useState("");
  const [status, setStatus] = useState("");
  const [searchResult, setSearchResult] = useState<SearchResult | null>(null);
  const [audit, setAudit] = useState<AuditItem[]>([]);
  const [callLogs, setCallLogs] = useState<CallLog[]>([]);
  const [dialingPhone, setDialingPhone] = useState("");
  const [gridPhones, setGridPhones] = useState(["(16)974050474", "(16)991237114", "(16)991354918"]);
  const [sipUser, setSipUser] = useState("");
  const [sipProxy, setSipProxy] = useState("");
  const [sipPassword, setSipPassword] = useState("");
  const [sipTransport, setSipTransport] = useState<"UDP" | "TCP" | "TLS">("UDP");
  const [sipHasPassword, setSipHasPassword] = useState(false);
  const [integrationPanel, setIntegrationPanel] = useState<IntegrationPanel>(null);
  const [integrationCredentials, setIntegrationCredentials] = useState<IntegrationCredentials>({
    lemitt_login: "",
    lemitt_password: "",
    whatsapp_number: "",
    whatsapp_password: "",
    instagram_login: "",
    instagram_password: "",
    facebook_login: "",
    facebook_password: "",
    tiktok_login: "",
    tiktok_password: "",
    google_ads_login: "",
    google_ads_password: "",
    sms_login: "",
    sms_password: "",
    ura_login: "",
    ura_password: "",
    offline_login: "",
    offline_password: "",
    brb360_login: "",
    brb360_password: "",
    portal_login: "",
    portal_password: "",
  });
  const [integrationConnectionName, setIntegrationConnectionName] = useState("");
  const [integrationConnectionsList, setIntegrationConnectionsList] = useState<SavedIntegrationConnection[]>([]);
  const [selectedIntegrationConnectionId, setSelectedIntegrationConnectionId] = useState<number | null>(null);
  const [creatingNewIntegrationConnection, setCreatingNewIntegrationConnection] = useState(false);
  const [integrationLimitEnabled, setIntegrationLimitEnabled] = useState(false);
  const [integrationActiveEnabled, setIntegrationActiveEnabled] = useState(true);
  const [integrationSavedPasswords, setIntegrationSavedPasswords] = useState<IntegrationSavedPasswordFlags>(
    createEmptyIntegrationPasswordFlags()
  );
  const [dashboardConnectionsOpen, setDashboardConnectionsOpen] = useState(false);
  const [integrationActionMode, setIntegrationActionMode] = useState<IntegrationActionMode>("conexao");
  const [integrationSingleCpf, setIntegrationSingleCpf] = useState("");
  const [integrationBatchCpfList, setIntegrationBatchCpfList] = useState("");
  const [integrationBatchFileName, setIntegrationBatchFileName] = useState("");
  const [integrationJobs, setIntegrationJobs] = useState<IntegrationJob[]>([]);
  const [integrationShowCompleted, setIntegrationShowCompleted] = useState(false);
  const [integrationReturnDrafts, setIntegrationReturnDrafts] = useState<Record<number, string>>({});
  const [integrationImportingBatchId, setIntegrationImportingBatchId] = useState<number | null>(null);
  const [integrationSession, setIntegrationSession] = useState<IntegrationSessionResponse | null>(null);
  const [integrationSessionNotes, setIntegrationSessionNotes] = useState("");
  const [integrationGuidedItems, setIntegrationGuidedItems] = useState<Record<number, GuidedBatchItem | null>>({});
  const [integrationGuidedRemaining, setIntegrationGuidedRemaining] = useState<Record<number, number>>({});
  const [quickSearchOpen, setQuickSearchOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState("");
  const [quickFilter, setQuickFilter] = useState("padrao");
  const [lastAutoCpf, setLastAutoCpf] = useState("");
  const [phones, setPhones] = useState(["", "", ""]);
  const [profile, setProfile] = useState<ClientProfile>(EMPTY_PROFILE);
  const [activeClientTab, setActiveClientTab] = useState<ClientTabKey>("dados");

  const [newUsername, setNewUsername] = useState("operador1");
  const [newPassword, setNewPassword] = useState("Operador@123");
  const [newRole, setNewRole] = useState<"administrador" | "gerente" | "operador" | "vendedor">("operador");
  const [usersList, setUsersList] = useState<UserRow[]>([]);
  const [dashboardModuleKeys, setDashboardModuleKeys] = useState<string[] | null>(null);
  const [selectedPermissionUser, setSelectedPermissionUser] = useState<UserRow | null>(null);
  const [selectedUserPermissions, setSelectedUserPermissions] = useState<ModulePermission[]>([]);
  const [agendaView, setAgendaView] = useState<AgendaView>("week");
  const [agendaDate, setAgendaDate] = useState(() => toDateInputValue(new Date()));
  const [agendaItems, setAgendaItems] = useState<Appointment[]>([]);
  const [agendaClientName, setAgendaClientName] = useState("");
  const [agendaClientCpf, setAgendaClientCpf] = useState("");
  const [agendaClientPhone, setAgendaClientPhone] = useState("");
  const [agendaSubject, setAgendaSubject] = useState("Retorno de contato");
  const [agendaNotes, setAgendaNotes] = useState("");
  const [agendaContactDate, setAgendaContactDate] = useState(() => toDateInputValue(new Date()));
  const [agendaContactTime, setAgendaContactTime] = useState("09:00");
  const [showClientScheduler, setShowClientScheduler] = useState(false);
  const [clientScheduleDate, setClientScheduleDate] = useState(() => toDateInputValue(new Date()));
  const [clientScheduleTime, setClientScheduleTime] = useState("09:00");
  const [clientScheduleSubject, setClientScheduleSubject] = useState("Retorno de contato");
  const [clientScheduleNotes, setClientScheduleNotes] = useState("");
  const [telemarketingStatuses, setTelemarketingStatuses] = useState<TelemarketingStatus[]>([]);
  const [telemarketingEditingId, setTelemarketingEditingId] = useState<number | null>(null);
  const [telemarketingForm, setTelemarketingForm] = useState<TelemarketingStatusForm>(EMPTY_TELEMARKETING_STATUS_FORM);
  const [selectedTelemarketingStatusId, setSelectedTelemarketingStatusId] = useState<number>(0);
  const [telemarketingObs, setTelemarketingObs] = useState("");
  const [telemarketingCampaignName, setTelemarketingCampaignName] = useState("Campanha principal");
  const [telemarketingScheduleDate, setTelemarketingScheduleDate] = useState(() => toDateInputValue(new Date()));
  const [telemarketingScheduleTime, setTelemarketingScheduleTime] = useState("09:00");
  const [clientReturnHistory, setClientReturnHistory] = useState<Appointment[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedCampaignId, setSelectedCampaignId] = useState<number>(0);
  const [campaignLeads, setCampaignLeads] = useState<CampaignLead[]>([]);
  const [campaignLeadFilter, setCampaignLeadFilter] = useState("");
  const [campaignLeadEstado, setCampaignLeadEstado] = useState("");
  const [campaignName, setCampaignName] = useState("");
  const [campaignDesc, setCampaignDesc] = useState("");
  const [campaignMode, setCampaignMode] = useState<"sequencial" | "round_robin">("sequencial");
  const [pipelineStages, setPipelineStages] = useState<PipelineStage[]>([]);
  const [pipelineTotal, setPipelineTotal] = useState(0);
  const [whatsappConversations, setWhatsappConversations] = useState<WhatsAppConversation[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem(WHATSAPP_KANBAN_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as WhatsAppConversation[];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_err) {
      return [];
    }
  });
  const [whatsappSearch, setWhatsappSearch] = useState("");
  const [whatsappSellerFilter, setWhatsappSellerFilter] = useState("todos");
  const [whatsappNewClient, setWhatsappNewClient] = useState("");
  const [whatsappNewPhone, setWhatsappNewPhone] = useState("");
  const [whatsappNewSeller, setWhatsappNewSeller] = useState("");
  const [whatsappReplyDrafts, setWhatsappReplyDrafts] = useState<Record<string, string>>({});
  const [whatsappSendingId, setWhatsappSendingId] = useState<string | null>(null);
  const [selectedWhatsappConversationId, setSelectedWhatsappConversationId] = useState("");
  const [newLeadNome, setNewLeadNome] = useState("");
  const [newLeadCpf, setNewLeadCpf] = useState("");
  const [newLeadTelefone, setNewLeadTelefone] = useState("");
  const [newLeadPriority, setNewLeadPriority] = useState("0");
  const [activeCampaignLeadId, setActiveCampaignLeadId] = useState<number | null>(null);
  const [activeCampaignId, setActiveCampaignId] = useState<number | null>(null);
  const [activeCampaignName, setActiveCampaignName] = useState("");
  const dueLockRef = useRef(false);
  const normalizedRole = String(me?.role || "").trim().toLowerCase();
  const isAdminUser = normalizedRole === "admin" || normalizedRole === "administrador";
  const allowedDashboardModules = CRM_MODULES.filter((module) => {
    if (dashboardModuleKeys) return dashboardModuleKeys.includes(module.key);
    return module.roles.includes(normalizedRole as UserRole);
  });

  useEffect(() => {
    const restoreSession = async () => {
      if (typeof window === "undefined") return;
      const raw = window.localStorage.getItem("lkfcred_session_v1");
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw) as { token?: string; user?: SessionUser };
        const restoredToken = String(parsed?.token || "");
        if (!restoredToken) return;

        const response = await safeFetch(`${API_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${restoredToken}` },
        });
        const data = await parseResponse(response);
        if (!response.ok || !data?.user) {
          window.localStorage.removeItem("lkfcred_session_v1");
          return;
        }

        setToken(restoredToken);
        setMe(data.user as SessionUser);
        setView("dashboard");
        await loadTelephonySettingsWithToken(restoredToken);
        await loadDashboardModulesWithToken(restoredToken);
      } catch (_err) {
        window.localStorage.removeItem("lkfcred_session_v1");
      }
    };
    void restoreSession();
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const raw = window.localStorage.getItem("lkfcred_integrations_v1");
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as Partial<IntegrationCredentials>;
      setIntegrationCredentials((current) => ({
        ...current,
        ...parsed,
      }));
    } catch (_err) {
      // ignore invalid local data
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem("lkfcred_integrations_v1", JSON.stringify(integrationCredentials));
  }, [integrationCredentials]);

  useEffect(() => {
    if (!token) return;
    const timer = setInterval(async () => {
      const health = await safeFetch(`${API_URL}/health`);
      if (!health.ok) {
        setStatus("Conexao oscilando. O sistema tentara reconectar automaticamente.");
      }
    }, 30000);
    return () => clearInterval(timer);
  }, [token]);

  async function parseResponse(response: Response) {
    const text = await response.text();
    try {
      return JSON.parse(text);
    } catch (_err) {
      return { error: text || "erro desconhecido" };
    }
  }

  async function safeFetch(url: string, options: RequestInit = {}) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } catch (_err) {
      return new Response(JSON.stringify({ error: "servidor indisponivel no momento" }), {
        status: 503,
        headers: { "Content-Type": "application/json" },
      });
    } finally {
      clearTimeout(timeout);
    }
  }

  async function apiRequest(url: string, options: RequestInit = {}) {
    const headers = new Headers(options.headers || {});
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    const response = await safeFetch(url, { ...options, headers });
    const data = await parseResponse(response);
    return { response, data };
  }

  async function loadDashboardModulesWithToken(authToken: string) {
    const response = await safeFetch(`${API_URL}/modules`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const data = await parseResponse(response);
    if (!response.ok || !Array.isArray(data)) {
      setDashboardModuleKeys(null);
      return;
    }

    const keys = (data as ModulePermission[])
      .filter((item) => item.can_view)
      .map((item) => item.key)
      .filter(Boolean);
    setDashboardModuleKeys(keys);
  }

  async function loadPermissionsForUser(user: UserRow) {
    setSelectedPermissionUser(user);
    setSelectedUserPermissions([]);
    const { response, data } = await apiRequest(`${API_URL}/users/${user.id}/module-permissions`);
    if (!response.ok || !Array.isArray(data)) {
      setStatus(`Falha ao carregar permissoes: ${data.error || "erro desconhecido"}`);
      return;
    }
    setSelectedUserPermissions(data as ModulePermission[]);
    setStatus(`Permissoes carregadas: ${user.username}`);
  }

  async function loadPipeline() {
    const { response, data } = await apiRequest(`${API_URL}/crm/pipeline`);
    if (!response.ok) {
      setStatus(`Falha ao carregar pipeline: ${data.error || "erro desconhecido"}`);
      return;
    }
    const stages = Array.isArray(data.stages) ? (data.stages as PipelineStage[]) : [];
    setPipelineStages(stages);
    setPipelineTotal(Number(data.total || 0));
  }

  function updateSelectedPermission(moduleKey: string, field: ModulePermissionFlag, value: boolean) {
    setSelectedUserPermissions((current) =>
      current.map((item) => {
        if (item.key !== moduleKey) return item;
        if (field === "can_view" && value === false) {
          return {
            ...item,
            can_view: false,
            can_create: false,
            can_edit: false,
            can_delete: false,
            can_export: false,
            can_configure: false,
            can_approve: false,
          };
        }
        return { ...item, [field]: value };
      })
    );
  }

  async function saveSelectedUserPermissions() {
    if (!selectedPermissionUser) {
      setStatus("Selecione um usuario antes de salvar permissoes");
      return;
    }

    const { response, data } = await apiRequest(`${API_URL}/users/${selectedPermissionUser.id}/module-permissions`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ permissions: selectedUserPermissions }),
    });

    if (!response.ok) {
      setStatus(`Falha ao salvar permissoes: ${data.error || "erro desconhecido"}`);
      return;
    }

    if (selectedPermissionUser.id === me?.id && token) {
      await loadDashboardModulesWithToken(token);
    }
    setStatus(`Permissoes salvas para ${selectedPermissionUser.username}`);
  }

  async function login(e: FormEvent) {
    e.preventDefault();
    setStatus("Entrando...");
    const loginPayload = JSON.stringify({ username: loginUser, password: loginPass });
    let response = await safeFetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: loginPayload,
    });
    let data = await parseResponse(response);

    if (!response.ok && response.status !== 401) {
      response = await safeFetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: loginPayload,
      });
      data = await parseResponse(response);
    }

    if (!response.ok) {
      setStatus(`Falha no login: ${data.error || "erro desconhecido"}`);
      return;
    }

    const nextToken = String(data.token || "");
    const nextUser = data.user as SessionUser;
    setToken(nextToken);
    setMe(nextUser);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("lkfcred_session_v1", JSON.stringify({ token: nextToken, user: nextUser }));
    }
    setView("dashboard");
    setStatus(`Login OK: ${nextUser.username} (${nextUser.role})`);
    await loadTelephonySettingsWithToken(nextToken);
    await loadDashboardModulesWithToken(nextToken);
  }

  function logout() {
    setToken("");
    setMe(null);
    setDashboardModuleKeys(null);
    setSelectedPermissionUser(null);
    setSelectedUserPermissions([]);
    setView("dashboard");
    setSipUser("");
    setSipProxy("");
    setSipPassword("");
    setSipHasPassword(false);
    if (typeof window !== "undefined") {
      window.localStorage.removeItem("lkfcred_session_v1");
    }
    setStatus("Sessao encerrada");
  }

  function restartCRM() {
    setStatus("Reiniciando CRM...");
    window.location.reload();
  }

  async function createUser(e: FormEvent) {
    e.preventDefault();
    if (!isAdminUser) {
      setStatus("Apenas administrador pode criar usuarios");
      return;
    }

    setStatus("Criando usuario...");
    const { response, data } = await apiRequest(`${API_URL}/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: newUsername, password: newPassword, role: newRole }),
    });

    if (!response.ok) {
      setStatus(`Falha ao criar usuario: ${data.error || "erro desconhecido"}`);
      return;
    }

    setStatus(`Usuario criado: ${data.username} (${data.role})`);
    setNewUsername("");
    setNewPassword("");
    setNewRole("operador");
    await loadUsers();
  }

  async function loadUsers() {
    if (!token || !isAdminUser) {
      return;
    }
    const { response, data } = await apiRequest(`${API_URL}/users`);
    if (!response.ok) {
      setStatus(`Falha ao carregar usuarios: ${data.error || "erro desconhecido"}`);
      return;
    }
    setUsersList(data as UserRow[]);
  }

  function toTelemarketingPayload(form: TelemarketingStatusForm) {
    return {
      descricao: form.descricao.trim(),
      restrito_grupo: form.restrito_grupo.trim(),
      ativo: form.ativo,
      orientacao: form.orientacao.trim(),
      destacar: form.destacar,
      operacao_efetivada: form.operacao_efetivada,
      cor: form.cor.trim(),
      trocar_usuario: form.trocar_usuario,
      nao_contactar_novamente: form.nao_contactar_novamente,
      status_controle: form.status_controle,
      auto_remover_dias: Number(form.auto_remover_dias || "0") || 0,
      confirmar_selecao: form.confirmar_selecao,
      dispensar_observacao: form.dispensar_observacao,
      manter_em_outras_campanhas: form.manter_em_outras_campanhas,
      manter_outros_retornos: form.manter_outros_retornos,
      ligar_proximo_numero: form.ligar_proximo_numero,
      retornar_ligacao: form.retornar_ligacao,
      qualificacao_telefone: form.qualificacao_telefone,
      executar_ao_tabular: form.executar_ao_tabular.trim(),
      acao_fluxo: form.acao_fluxo,
    };
  }

  function fillTelemarketingForm(item: TelemarketingStatus) {
    setTelemarketingForm({
      descricao: item.descricao || "",
      restrito_grupo: item.restrito_grupo || "",
      ativo: Boolean(item.ativo),
      orientacao: item.orientacao || "",
      destacar: Boolean(item.destacar),
      operacao_efetivada: Boolean(item.operacao_efetivada),
      cor: item.cor || "#d9eac3",
      trocar_usuario: Boolean(item.trocar_usuario),
      nao_contactar_novamente: Boolean(item.nao_contactar_novamente),
      status_controle: Boolean(item.status_controle),
      auto_remover_dias: String(item.auto_remover_dias ?? 0),
      confirmar_selecao: Boolean(item.confirmar_selecao),
      dispensar_observacao: Boolean(item.dispensar_observacao),
      manter_em_outras_campanhas: Boolean(item.manter_em_outras_campanhas),
      manter_outros_retornos: Boolean(item.manter_outros_retornos),
      ligar_proximo_numero: Boolean(item.ligar_proximo_numero),
      retornar_ligacao: Boolean(item.retornar_ligacao),
      qualificacao_telefone: (item.qualificacao_telefone || "nada") as TelemarketingPhoneQualification,
      executar_ao_tabular: item.executar_ao_tabular || "",
      acao_fluxo: (item.acao_fluxo || "retornar_campanha") as TelemarketingFlowAction,
    });
  }

  async function loadTelemarketingStatuses() {
    if (!token) return;
    const { response, data } = await apiRequest(`${API_URL}/telemarketing-statuses?includeInactive=true`);
    if (!response.ok) {
      setStatus(`Falha ao carregar status telemarketing: ${data.error || "erro desconhecido"}`);
      return;
    }
    const rows = (data as TelemarketingStatus[]) || [];
    setTelemarketingStatuses(rows);
    if (!selectedTelemarketingStatusId && rows.length) {
      setSelectedTelemarketingStatusId(rows[0].id);
    }
  }

  function startNewTelemarketingStatus() {
    setTelemarketingEditingId(null);
    setTelemarketingForm(EMPTY_TELEMARKETING_STATUS_FORM);
  }

  function editTelemarketingStatus(item: TelemarketingStatus) {
    setTelemarketingEditingId(item.id);
    fillTelemarketingForm(item);
  }

  async function saveTelemarketingStatus(e: FormEvent) {
    e.preventDefault();
    if (!token) {
      setStatus("Faca login antes de operar");
      return;
    }
    if (!isAdminUser && normalizedRole !== "gerente") {
      setStatus("Somente administrador/gerente pode cadastrar status telemarketing");
      return;
    }
    if (!telemarketingForm.descricao.trim()) {
      setStatus("Informe a descricao do status telemarketing");
      return;
    }

    const payload = toTelemarketingPayload(telemarketingForm);
    const url = telemarketingEditingId
      ? `${API_URL}/telemarketing-statuses/${telemarketingEditingId}`
      : `${API_URL}/telemarketing-statuses`;
    const method = telemarketingEditingId ? "PUT" : "POST";
    setStatus(telemarketingEditingId ? "Atualizando status telemarketing..." : "Cadastrando novo status telemarketing...");
    const { response, data } = await apiRequest(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      setStatus(`Falha ao salvar status telemarketing: ${data.error || "erro desconhecido"}`);
      return;
    }
    const item = data as TelemarketingStatus;
    setSelectedTelemarketingStatusId(item.id);
    setTelemarketingEditingId(item.id);
    setStatus(`Status telemarketing salvo: ${item.descricao}`);
    await loadTelemarketingStatuses();
  }

  async function loadClientReturnHistory(currentClientId: number) {
    if (!token || !currentClientId) return;
    const { response, data } = await apiRequest(`${API_URL}/appointments?clientId=${currentClientId}&includeDone=true&view=month&date=${encodeURIComponent(toDateInputValue(new Date()))}`);
    if (!response.ok) {
      setStatus(`Falha ao carregar historico de retornos: ${data.error || "erro desconhecido"}`);
      return;
    }
    const typed = data as AppointmentResult;
    setClientReturnHistory(Array.isArray(typed.items) ? typed.items : []);
  }

  async function applyTelemarketingStatusToClient() {
    if (!token) {
      setStatus("Faca login antes de operar");
      return;
    }
    const clienteId = selectedClient?.id || clientId || 0;
    if (!clienteId) {
      setStatus("Selecione um cliente antes de aplicar status");
      return;
    }
    if (!selectedTelemarketingStatusId) {
      setStatus("Selecione um status telemarketing");
      return;
    }
    const selected = telemarketingStatuses.find((s) => s.id === selectedTelemarketingStatusId);
    if (!selected) {
      setStatus("Status telemarketing nao encontrado");
      return;
    }

    const body: Record<string, unknown> = {
      cliente_id: clienteId,
      observacao: telemarketingObs.trim(),
      campanha: telemarketingCampaignName.trim() || "Campanha principal",
      subject: `Retorno - ${selected.descricao}`,
      phone: (phones[0] || gridPhones[0] || "").trim(),
      campaign_id: activeCampaignId || null,
      campaign_lead_id: activeCampaignLeadId || null,
    };
    if (selected.acao_fluxo === "agendar_retorno") {
      if (!telemarketingScheduleDate || !telemarketingScheduleTime) {
        setStatus("Este status exige data e hora para retorno");
        return;
      }
      const scheduleDate = new Date(`${telemarketingScheduleDate}T${telemarketingScheduleTime}:00`);
      if (Number.isNaN(scheduleDate.getTime())) {
        setStatus("Data/hora invalida para retorno");
        return;
      }
      body.scheduled_for = scheduleDate.toISOString();
    }

    setStatus(`Aplicando status ${selected.descricao}...`);
    const { response, data } = await apiRequest(`${API_URL}/telemarketing-statuses/${selectedTelemarketingStatusId}/apply`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      setStatus(`Falha ao aplicar status: ${data.error || "erro desconhecido"}`);
      return;
    }
    setTelemarketingObs("");
    await loadAppointments();
    await loadClientReturnHistory(clienteId);
    setStatus(String((data as { message?: string }).message || "Status aplicado com sucesso"));
  }

  async function loadCampaigns() {
    if (!token) return;
    const { response, data } = await apiRequest(`${API_URL}/campaigns`);
    if (!response.ok) {
      setStatus(`Falha ao carregar campanhas: ${data.error || "erro desconhecido"}`);
      return;
    }
    const rows = (data as Campaign[]) || [];
    setCampaigns(rows);
    if (!selectedCampaignId && rows.length) {
      setSelectedCampaignId(rows[0].id);
      setCampaignName(rows[0].nome || "");
      setCampaignDesc(rows[0].descricao || "");
      setCampaignMode((rows[0].modo_distribuicao || "sequencial") as "sequencial" | "round_robin");
    }
  }

  async function loadCampaignLeads(campaignId: number) {
    if (!token || !campaignId) return;
    const params = new URLSearchParams();
    if (campaignLeadEstado) params.set("estado", campaignLeadEstado);
    if (campaignLeadFilter.trim()) params.set("q", campaignLeadFilter.trim());
    params.set("limit", "300");
    const { response, data } = await apiRequest(`${API_URL}/campaigns/${campaignId}/leads?${params.toString()}`);
    if (!response.ok) {
      setStatus(`Falha ao carregar carteira da campanha: ${data.error || "erro desconhecido"}`);
      return;
    }
    setCampaignLeads((data as CampaignLead[]) || []);
  }

  function selectCampaign(campaign: Campaign) {
    setSelectedCampaignId(campaign.id);
    setCampaignName(campaign.nome || "");
    setCampaignDesc(campaign.descricao || "");
    setCampaignMode((campaign.modo_distribuicao || "sequencial") as "sequencial" | "round_robin");
  }

  async function saveCampaign(e: FormEvent) {
    e.preventDefault();
    if (!token) {
      setStatus("Faca login antes de operar");
      return;
    }
    if (!campaignName.trim()) {
      setStatus("Informe o nome da campanha");
      return;
    }
    const payload = {
      nome: campaignName.trim(),
      descricao: campaignDesc.trim(),
      modo_distribuicao: campaignMode,
    };
    const hasSelected = selectedCampaignId && campaigns.some((c) => c.id === selectedCampaignId);
    const url = hasSelected ? `${API_URL}/campaigns/${selectedCampaignId}` : `${API_URL}/campaigns`;
    const method = hasSelected ? "PUT" : "POST";
    setStatus(hasSelected ? "Atualizando campanha..." : "Criando campanha...");
    const { response, data } = await apiRequest(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      setStatus(`Falha ao salvar campanha: ${data.error || "erro desconhecido"}`);
      return;
    }
    const saved = data as Campaign;
    setSelectedCampaignId(saved.id);
    await loadCampaigns();
    await loadCampaignLeads(saved.id);
    setStatus(`Campanha salva: ${saved.nome}`);
  }

  async function changeCampaignStatus(nextStatus: "ativa" | "pausada" | "encerrada") {
    if (!token || !selectedCampaignId) {
      setStatus("Selecione uma campanha");
      return;
    }
    const { response, data } = await apiRequest(`${API_URL}/campaigns/${selectedCampaignId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (!response.ok) {
      setStatus(`Falha ao alterar status da campanha: ${data.error || "erro desconhecido"}`);
      return;
    }
    await loadCampaigns();
    setStatus(`Campanha marcada como ${nextStatus}`);
  }

  async function addLeadToCampaign(e: FormEvent) {
    e.preventDefault();
    if (!token || !selectedCampaignId) {
      setStatus("Selecione uma campanha");
      return;
    }
    if (!newLeadNome.trim() && !newLeadCpf.trim() && !clientId) {
      setStatus("Informe ao menos nome/CPF ou abra um cliente");
      return;
    }
    const payload = {
      items: [
        {
          cliente_id: clientId || null,
          nome: (newLeadNome.trim() || name.trim()) || null,
          cpf: (newLeadCpf.trim() || cpf.trim()) || null,
          telefone: (newLeadTelefone.trim() || phones[0] || gridPhones[0] || "").trim() || null,
          prioridade: Number(newLeadPriority || "0") || 0,
        },
      ],
    };
    const { response, data } = await apiRequest(`${API_URL}/campaigns/${selectedCampaignId}/leads`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      setStatus(`Falha ao incluir lead: ${data.error || "erro desconhecido"}`);
      return;
    }
    setNewLeadNome("");
    setNewLeadCpf("");
    setNewLeadTelefone("");
    setNewLeadPriority("0");
    await loadCampaigns();
    await loadCampaignLeads(selectedCampaignId);
    setStatus("Lead incluído na campanha.");
  }

  async function runRoundRobinAssignment() {
    if (!token || !selectedCampaignId) {
      setStatus("Selecione uma campanha");
      return;
    }
    const { response, data } = await apiRequest(`${API_URL}/campaigns/${selectedCampaignId}/assign-round-robin`, {
      method: "POST",
    });
    if (!response.ok) {
      setStatus(`Falha na distribuição da carteira: ${data.error || "erro desconhecido"}`);
      return;
    }
    await loadCampaigns();
    await loadCampaignLeads(selectedCampaignId);
    setStatus(`Distribuição concluída. Leads distribuídos: ${String((data as { changed?: number }).changed || 0)}`);
  }

  async function openNextLeadFromCampaign() {
    if (!token || !selectedCampaignId) {
      setStatus("Selecione uma campanha");
      return;
    }
    const { response, data } = await apiRequest(`${API_URL}/campaigns/${selectedCampaignId}/next`, {
      method: "POST",
    });
    if (!response.ok) {
      setStatus(`Sem próximo cliente agora: ${data.error || "erro desconhecido"}`);
      return;
    }
    const payload = data as { campaign: Campaign; lead: CampaignLead };
    const lead = payload.lead;
    setActiveCampaignId(payload.campaign?.id || selectedCampaignId);
    setActiveCampaignName(payload.campaign?.nome || "");
    setActiveCampaignLeadId(lead.id);
    setTelemarketingCampaignName(payload.campaign?.nome || "Campanha principal");
    await loadCampaignLeads(selectedCampaignId);

    const key = (lead.cpf || lead.nome || "").trim();
    if (key) {
      await runSidebarSearch(key);
    }
    setView("clientes");
    setStatus(`Cliente da campanha aberto: ${lead.nome}`);
  }

  async function createClient(e: FormEvent) {
    e.preventDefault();
    if (!token) {
      setStatus("Faca login antes de operar");
      return;
    }

    setStatus("Criando cliente...");
    const phonesToSave = Array.from(new Set([...phones, ...gridPhones].map((p) => p.trim()).filter(Boolean)));
    const { response, data } = await apiRequest(`${API_URL}/clients`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, cpf, email: clientEmail, phones: phonesToSave, profile }),
    });

    if (!response.ok) {
      setStatus(`Falha ao criar cliente: ${data.error || "erro desconhecido"}`);
      return;
    }

    const client = data as Client;
    setClientId(client.id);
    setUploadClientId(String(client.id));
    setIsEditingClient(false);
    setStatus(`Cliente criado com ID ${client.id}`);
  }

  async function uploadDocument(e: FormEvent) {
    e.preventDefault();
    if (!token) {
      setStatus("Faca login antes de operar");
      return;
    }

    const normalizedClientId = String(selectedClient?.id || clientId || uploadClientId).replace(/\D/g, "").trim();
    if (!normalizedClientId) {
      setStatus("Abra o cadastro do cliente antes de anexar documento");
      return;
    }
    if (!file) {
      setStatus("Selecione um arquivo para enviar");
      return;
    }

    setStatus("Enviando documento...");
    const formData = new FormData();
    formData.append("clientId", normalizedClientId);
    formData.append("file", file);

    const { response, data } = await apiRequest(`${API_URL}/documents/upload`, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      setStatus(`Falha no upload: ${data.error || "erro desconhecido"}`);
      return;
    }

    setFile(null);
    const refreshQuery = selectedClient?.cpf || cpf || searchResult?.query || query;
    if (refreshQuery) {
      const refresh = await apiRequest(`${API_URL}/search?q=${encodeURIComponent(refreshQuery)}`);
      if (refresh.response.ok) {
        setSearchResult(refresh.data as SearchResult);
      }
    }
    setStatus(`Documento guardado no dossie do cliente. ID: ${data.id}`);
  }

  function samePhoneDigits(left: string, right: string) {
    const leftDigits = normalizeWhatsAppPhone(left).replace(/\D/g, "");
    const rightDigits = normalizeWhatsAppPhone(right).replace(/\D/g, "");
    if (!leftDigits || !rightDigits) return false;
    return leftDigits.endsWith(rightDigits.slice(-11)) || rightDigits.endsWith(leftDigits.slice(-11));
  }

  async function uploadKanbanDocument(conversation: WhatsAppConversation) {
    if (!token) {
      setStatus("Faca login antes de operar");
      return;
    }

    const selectedFile = kanbanFiles[conversation.id];
    if (!selectedFile) {
      setStatus("Selecione um arquivo para anexar neste atendimento");
      return;
    }

    setKanbanUploadingId(conversation.id);
    setStatus("Localizando cadastro do cliente pelo telefone...");

    const lookup = await apiRequest(`${API_URL}/search?q=${encodeURIComponent(conversation.telefone)}`);
    if (!lookup.response.ok) {
      setKanbanUploadingId("");
      setStatus(`Nao consegui localizar o cadastro: ${lookup.data.error || "erro desconhecido"}`);
      return;
    }

    const lookupResult = lookup.data as SearchResult;
    const matchedClient =
      lookupResult.clients.find((client) => (client.phones_json || []).some((phone) => samePhoneDigits(phone, conversation.telefone))) ||
      lookupResult.clients[0];

    if (!matchedClient?.id) {
      setKanbanUploadingId("");
      setStatus("Nao encontrei cadastro para esse telefone. Abra ou cadastre o cliente antes de anexar.");
      return;
    }

    const formData = new FormData();
    formData.append("clientId", String(matchedClient.id));
    formData.append("file", selectedFile);

    setStatus("Guardando arquivo no cadastro do cliente...");
    const upload = await apiRequest(`${API_URL}/documents/upload`, {
      method: "POST",
      body: formData,
    });
    setKanbanUploadingId("");

    if (!upload.response.ok) {
      setStatus(`Falha ao anexar no cadastro: ${upload.data.error || "erro desconhecido"}`);
      return;
    }

    setKanbanFiles((current) => ({ ...current, [conversation.id]: null }));
    updateWhatsappConversation(conversation.id, {
      ultimaMensagem: `Documento anexado no cadastro: ${selectedFile.name}`,
      ultimaMensagemEm: new Date().toISOString(),
      mensagens: [
        ...(conversation.mensagens || []),
        {
          id: `crm_upload_${Date.now()}`,
          direcao: "internal",
          texto: `Documento anexado no cadastro do cliente: ${selectedFile.name}`,
          enviadaEm: new Date().toISOString(),
          evento: "CRM_DOCUMENT_UPLOADED",
          anexos: [],
        },
      ],
    });

    if (selectedClient?.id === matchedClient.id || samePhoneDigits(matchedClient.phones_json?.[0] || "", conversation.telefone)) {
      setSearchResult(lookupResult);
    }

    setStatus(`Arquivo guardado no cadastro de ${matchedClient.name}.`);
  }

  async function runSearch(e: FormEvent) {
    e.preventDefault();
    await runSearchDirect();
  }

  async function runSearchDirect() {
    if (!token) {
      setStatus("Faca login antes de operar");
      return;
    }

    setStatus("Executando busca...");
    const { response, data } = await apiRequest(`${API_URL}/search?q=${encodeURIComponent(query)}`);

    if (!response.ok) {
      setStatus(`Falha na busca: ${data.error || "erro desconhecido"}`);
      return;
    }

    const typed = data as SearchResult;
    setSearchResult(typed);
    if (typed.clients.length === 1) {
      hydrateClientForm(typed.clients[0]);
      setUploadClientId(String(typed.clients[0].id));
      await loadCallLogs(typed.clients[0].id);
      await loadClientReturnHistory(typed.clients[0].id);
    } else {
      const queryDigits = typed.query.replace(/\D/g, "");
      if (queryDigits.length === 11) {
        setCpf(queryDigits);
      }
      setCallLogs([]);
      setClientReturnHistory([]);
    }
    setIsEditingClient(false);
    setStatus("Busca concluida");
  }

  async function loadAudit() {
    if (!token) {
      setStatus("Faca login antes de operar");
      return;
    }

    setStatus("Carregando auditoria...");
    const { response, data } = await apiRequest(`${API_URL}/audit`);

    if (!response.ok) {
      setStatus(`Falha ao carregar auditoria: ${data.error || "erro desconhecido"}`);
      return;
    }

    setAudit(data as AuditItem[]);
    setStatus("Auditoria carregada");
  }

  async function loadTelephonySettingsWithToken(authToken: string) {
    const response = await fetch(`${API_URL}/telephony/settings`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const data = await parseResponse(response);
    if (!response.ok) {
      return;
    }

    const cfg = data as TelephonySettings;
    setSipUser(cfg.sip_user || "");
    setSipProxy(cfg.sip_proxy || "");
    setSipTransport((cfg.sip_transport || "UDP") as "UDP" | "TCP" | "TLS");
    setSipHasPassword(Boolean(cfg.has_password));
  }

  async function saveTelephonySettings(e: FormEvent) {
    e.preventDefault();
    if (!token) {
      setStatus("Faca login antes de operar");
      return;
    }
    if (!sipUser.trim() || !sipProxy.trim()) {
      setStatus("Preencha usuario SIP e proxy");
      return;
    }

    setStatus("Salvando configuracao de telefonia...");
    const { response, data } = await apiRequest(`${API_URL}/telephony/settings`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sip_user: sipUser,
        sip_proxy: sipProxy,
        sip_password: sipPassword,
        sip_transport: sipTransport,
      }),
    });
    if (!response.ok) {
      setStatus(`Falha ao salvar telefonia: ${data.error || "erro desconhecido"}`);
      return;
    }
    setSipHasPassword(Boolean((data as TelephonySettings).has_password));
    setSipPassword("");
    setStatus("Telefonia atualizada. CRM + Voros + MicroSIP configurados para este usuario.");
  }

  async function runQuickRegisterAndSearch() {
    if (!token) {
      setStatus("Faca login antes de operar");
      return;
    }

    const autoCpf = String(Math.floor(10000000000 + Math.random() * 89999999999));
    const autoName = `CLIENTE TESTE ${new Date().toLocaleTimeString("pt-BR", { hour12: false })}`;
    setName(autoName);
    setCpf(autoCpf);
    setQuery(autoCpf);

    setStatus("Executando teste rapido: cadastro + busca...");
    const create = await apiRequest(`${API_URL}/clients`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: autoName, cpf: autoCpf }),
    });

    if (!create.response.ok) {
      setStatus(`Falha no teste rapido (cadastro): ${create.data.error || "erro desconhecido"}`);
      return;
    }

    const created = create.data as Client;
    setClientId(created.id);
    setUploadClientId(String(created.id));
    setCallLogs([]);
    setIsEditingClient(false);

    const find = await apiRequest(`${API_URL}/search?q=${encodeURIComponent(autoCpf)}`);
    if (!find.response.ok) {
      setStatus(`Cadastro ok, mas busca falhou: ${find.data.error || "erro desconhecido"}`);
      return;
    }

    setSearchResult(find.data as SearchResult);
    const result = find.data as SearchResult;
    if (result.clients.length >= 1) {
      hydrateClientForm(result.clients[0]);
      await loadCallLogs(result.clients[0].id);
      await loadClientReturnHistory(result.clients[0].id);
    } else {
      setCallLogs([]);
      setClientReturnHistory([]);
    }
    setStatus(`Teste rapido OK. Cliente ${created.id} criado e localizado por CPF.`);
  }

  async function runSidebarSearch(forcedQuery?: string) {
    if (!token) {
      setStatus("Faca login antes de operar");
      return;
    }

    const normalized = (forcedQuery ?? quickQuery).trim();
    if (!normalized) {
      setStatus("Digite um CPF ou termo para buscar");
      return;
    }
    setQuickSearchOpen(false);

    setStatus("Buscando e abrindo cadastro...");
    const { response, data } = await apiRequest(`${API_URL}/search?q=${encodeURIComponent(normalized)}`);

    if (!response.ok) {
      setStatus(`Falha na busca lateral: ${data.error || "erro desconhecido"}`);
      return;
    }

    const typed = data as SearchResult;
    setQuery(normalized);
    setSearchResult(typed);
    setView("clientes");

    if (typed.clients.length >= 1) {
      const first = typed.clients[0];
      hydrateClientForm(first);
      setUploadClientId(String(first.id));
      await loadCallLogs(first.id);
      await loadClientReturnHistory(first.id);
      setIsEditingClient(false);
      setStatus(`Cadastro aberto. Cliente localizado: ${first.name}`);
      return;
    }

    const queryDigits = normalized.replace(/\D/g, "");
    if (queryDigits.length === 11) {
      setCpf(queryDigits);
    }
    setCallLogs([]);
    setClientReturnHistory([]);
    setStatus("Busca concluida, mas nenhum cliente foi encontrado");
  }

  useEffect(() => {
    if (!token) {
      return;
    }
    const onlyDigits = quickQuery.replace(/\D/g, "");
    if (onlyDigits.length !== 11) {
      if (lastAutoCpf) {
        setLastAutoCpf("");
      }
      return;
    }
    if (onlyDigits === lastAutoCpf) {
      return;
    }

    const timer = setTimeout(() => {
      setLastAutoCpf(onlyDigits);
      void runSidebarSearch(onlyDigits);
    }, 350);

    return () => clearTimeout(timer);
  }, [quickQuery, token, lastAutoCpf]);

  useEffect(() => {
    setAgendaClientName(name || "");
    setAgendaClientCpf(cpf || "");
    setAgendaClientPhone(phones[0] || "");
  }, [name, cpf, phones]);

  useEffect(() => {
    if (!token || view !== "agenda") {
      return;
    }
    void loadAppointments();
  }, [token, view, agendaView, agendaDate]);

  useEffect(() => {
    if (!token || view !== "pipeline") {
      return;
    }
    void loadPipeline();
  }, [token, view]);

  useEffect(() => {
    if (!token || view !== "whatsappKanban") {
      return;
    }
    void loadWhatsappConversations();
    const timer = setInterval(() => {
      void loadWhatsappConversations();
    }, 12000);
    return () => clearInterval(timer);
  }, [token, view]);

  useEffect(() => {
    if (!token || view !== "clientes" || !searchResult?.clients?.length) {
      return;
    }
    void loadWhatsappConversations();
    if (activeClientTab !== "informacoes") {
      return;
    }
    const timer = setInterval(() => {
      void loadWhatsappConversations();
    }, 12000);
    return () => clearInterval(timer);
  }, [token, view, activeClientTab, searchResult?.clients?.[0]?.id]);

  useEffect(() => {
    if (!token || view !== "usuarios") {
      return;
    }
    void loadUsers();
  }, [token, view, me?.role]);

  useEffect(() => {
    if (!token || view !== "campanhas") return;
    void loadCampaigns();
  }, [token, view]);

  useEffect(() => {
    if (!token || !selectedCampaignId) return;
    if (view === "campanhas") {
      void loadCampaignLeads(selectedCampaignId);
    }
  }, [token, selectedCampaignId, view, campaignLeadFilter, campaignLeadEstado]);

  useEffect(() => {
    if (!token) return;
    if (view === "statusTelemarketing" || view === "clientes") {
      void loadTelemarketingStatuses();
    }
  }, [token, view]);

  useEffect(() => {
    if (!token || !integrationPanel) return;
    if (integrationPanel !== "discador") {
      void loadIntegrationConnection(integrationPanel);
    }
    if (CONSULTATION_PANELS.includes(integrationPanel)) {
      void loadIntegrationJobs(integrationPanel);
      void loadIntegrationSession(integrationPanel);
    }
  }, [token, integrationPanel]);

  useEffect(() => {
    if (!token || !integrationPanel || integrationActionMode !== "progresso") return;
    if (!CONSULTATION_PANELS.includes(integrationPanel)) return;
    const timer = setInterval(() => {
      void loadIntegrationJobs(integrationPanel);
    }, 15000);
    return () => clearInterval(timer);
  }, [token, integrationPanel, integrationActionMode]);

  useEffect(() => {
    if (!token) {
      return;
    }
    void checkDueAppointments();
    const timer = setInterval(() => {
      void checkDueAppointments();
    }, 30000);
    return () => clearInterval(timer);
  }, [token]);

  function hydrateClientForm(client: {
    id: number;
    cpf: string;
    name: string;
    email?: string | null;
    phones_json?: string[] | null;
    profile_json?: ClientProfile | null;
  }) {
    setClientId(client.id);
    setName(client.name || "");
    setCpf(client.cpf || "");
    setClientEmail(client.email || "");
    const serverPhones = Array.isArray(client.phones_json) ? client.phones_json.filter(Boolean) : [];
    if (serverPhones.length) {
      setPhones(serverPhones);
      setGridPhones(serverPhones);
    } else {
      setPhones(["", "", ""]);
      setGridPhones(["", "", ""]);
    }
    setProfile({ ...EMPTY_PROFILE, ...(client.profile_json || {}) });
  }

  function syncSearchClient(updated: Client) {
    setSearchResult((current) => {
      if (!current) return current;
      return {
        ...current,
        clients: current.clients.map((c) =>
          c.id === updated.id
            ? {
                ...c,
                name: updated.name,
                cpf: updated.cpf,
                email: updated.email || null,
                phones_json: Array.isArray(updated.phones_json) ? updated.phones_json : [],
                profile_json: updated.profile_json || null,
              }
            : c
        ),
      };
    });
  }

  async function saveClientData() {
    if (!token) {
      setStatus("Faca login antes de operar");
      return;
    }
    const id = selectedClient?.id || clientId || 0;
    if (!id) {
      setStatus("Selecione um cliente antes de salvar");
      return;
    }
    if (!name.trim() || !cpf.trim()) {
      setStatus("Nome e CPF sao obrigatorios");
      return;
    }

    setStatus("Salvando dados do cliente...");
    const phonesToSave = Array.from(new Set([...phones, ...gridPhones].map((p) => p.trim()).filter(Boolean)));
    const { response, data } = await apiRequest(`${API_URL}/clients/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: name.trim(),
        cpf: cpf.trim(),
        email: clientEmail.trim(),
        phones: phonesToSave,
        profile,
      }),
    });
    if (!response.ok) {
      setStatus(`Falha ao salvar cliente: ${data.error || "erro desconhecido"}`);
      return;
    }

    const updated = data as Client;
    syncSearchClient(updated);
    hydrateClientForm({
      id: updated.id,
      name: updated.name,
      cpf: updated.cpf,
      email: updated.email || "",
      phones_json: Array.isArray(updated.phones_json) ? updated.phones_json : [],
      profile_json: updated.profile_json || null,
    });
    setIsEditingClient(false);
    setStatus("Dados do cliente salvos com sucesso");
  }

  async function loadAppointments(targetView?: AgendaView, targetDate?: string) {
    if (!token) return;
    const view = targetView || agendaView;
    const date = targetDate || agendaDate;
    const backendView = view === "list" ? "month" : view;
    const { response, data } = await apiRequest(`${API_URL}/appointments?view=${backendView}&date=${encodeURIComponent(date)}`);
    if (!response.ok) {
      setStatus(`Falha ao carregar agenda: ${data.error || "erro desconhecido"}`);
      return;
    }
    const typed = data as AppointmentResult;
    setAgendaItems(Array.isArray(typed.items) ? typed.items : []);
  }

  async function openClientFromAppointment(item: Appointment, markAsNotified = false) {
    const key = (item.client_cpf || item.client_name || "").trim();
    if (!key) {
      setStatus("Agendamento sem cliente para abrir cadastro");
      return;
    }

    await runSidebarSearch(key);
    setView("clientes");
    if (markAsNotified) {
      await apiRequest(`${API_URL}/appointments/${item.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "notificado" }),
      });
    }
  }

  async function completeAppointment(item: Appointment) {
    if (!token) return;
    const { response, data } = await apiRequest(`${API_URL}/appointments/${item.id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "concluido" }),
    });
    if (!response.ok) {
      setStatus(`Falha ao concluir agendamento: ${data.error || "erro desconhecido"}`);
      return;
    }
    setStatus(`Agendamento de ${item.client_name} concluido com sucesso.`);
    await loadAppointments();
  }

  async function checkDueAppointments() {
    if (!token || dueLockRef.current) {
      return;
    }
    dueLockRef.current = true;
    try {
      const { response, data } = await apiRequest(`${API_URL}/appointments/due?beforeMinutes=2&afterMinutes=1`);
      if (!response.ok) {
        return;
      }
      const items = Array.isArray((data as { items?: Appointment[] }).items)
        ? ((data as { items: Appointment[] }).items || [])
        : [];
      if (!items.length) {
        return;
      }
      const first = items[0];
      setStatus(`Contato agendado agora: ${first.client_name}. Abrindo cadastro...`);
      await openClientFromAppointment(first, true);
    } finally {
      dueLockRef.current = false;
    }
  }

  async function createAppointment(e: FormEvent) {
    e.preventDefault();
    if (!token) {
      setStatus("Faca login antes de operar");
      return;
    }

    const clientNameValue = agendaClientName.trim() || name.trim();
    if (!clientNameValue) {
      setStatus("Informe o nome do cliente para agendar");
      return;
    }
    if (!agendaContactDate || !agendaContactTime) {
      setStatus("Informe data e hora do agendamento");
      return;
    }

    const scheduleDate = new Date(`${agendaContactDate}T${agendaContactTime}:00`);
    if (Number.isNaN(scheduleDate.getTime())) {
      setStatus("Data/hora do agendamento invalida");
      return;
    }

    setStatus("Salvando agendamento...");
    const { response, data } = await apiRequest(`${API_URL}/appointments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clientId: clientId || null,
        clientName: clientNameValue,
        clientCpf: agendaClientCpf.trim() || cpf.trim(),
        phone: agendaClientPhone.trim() || phones[0] || "",
        subject: agendaSubject.trim() || "Retorno",
        notes: agendaNotes.trim(),
        scheduledFor: scheduleDate.toISOString(),
      }),
    });

    if (!response.ok) {
      setStatus(`Falha ao salvar agendamento: ${data.error || "erro desconhecido"}`);
      return;
    }

    setAgendaNotes("");
    setStatus("Agendamento cadastrado com sucesso");
    await loadAppointments();
  }

  async function scheduleFromClient(e: FormEvent) {
    e.preventDefault();
    if (!token) {
      setStatus("Faca login antes de operar");
      return;
    }
    if (!name.trim()) {
      setStatus("Selecione um cliente antes de agendar");
      return;
    }
    if (!clientScheduleDate || !clientScheduleTime) {
      setStatus("Informe data e hora do agendamento");
      return;
    }

    const scheduleDate = new Date(`${clientScheduleDate}T${clientScheduleTime}:00`);
    if (Number.isNaN(scheduleDate.getTime())) {
      setStatus("Data/hora do agendamento invalida");
      return;
    }

    setStatus("Salvando agendamento do cliente...");
    const { response, data } = await apiRequest(`${API_URL}/appointments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clientId: selectedClient?.id || clientId || null,
        clientName: name.trim(),
        clientCpf: cpf.trim(),
        phone: (phones[0] || gridPhones[0] || "").trim(),
        subject: clientScheduleSubject.trim() || "Retorno",
        notes: clientScheduleNotes.trim(),
        scheduledFor: scheduleDate.toISOString(),
      }),
    });

    if (!response.ok) {
      setStatus(`Falha ao agendar cliente: ${data.error || "erro desconhecido"}`);
      return;
    }

    setAgendaClientName(name.trim());
    setAgendaClientCpf(cpf.trim());
    setAgendaClientPhone((phones[0] || gridPhones[0] || "").trim());
    setAgendaSubject(clientScheduleSubject.trim() || "Retorno de contato");
    setAgendaContactDate(clientScheduleDate);
    setAgendaContactTime(clientScheduleTime);
    setClientScheduleNotes("");
    setShowClientScheduler(false);
    await loadAppointments();
    setStatus("Cliente agendado com sucesso. Veja em Agenda.");
  }

  function goTodayAgenda() {
    const today = toDateInputValue(new Date());
    setAgendaDate(today);
    void loadAppointments(agendaView, today);
  }

  function changeAgendaPeriod(direction: -1 | 1) {
    const base = new Date(`${agendaDate}T00:00:00`);
    if (Number.isNaN(base.getTime())) return;
    if (agendaView === "day") {
      base.setDate(base.getDate() + direction);
    } else if (agendaView === "week") {
      base.setDate(base.getDate() + 7 * direction);
    } else {
      base.setMonth(base.getMonth() + direction);
    }
    const next = toDateInputValue(base);
    setAgendaDate(next);
    void loadAppointments(agendaView, next);
  }

  function normalizeWhatsAppPhone(rawPhone: string) {
    const digits = rawPhone.replace(/\D/g, "");
    if (!digits) return "";
    return digits.startsWith("55") ? digits : `55${digits}`;
  }

  function whatsappBotLabel(conversation: WhatsAppConversation) {
    const status = conversation.bot?.status || "inactive";
    if (status === "active") return "Bot ativo";
    if (status === "completed") return "Triagem concluida";
    if (status === "human") return "Humano assumiu";
    return "Sem bot";
  }

  function whatsappBotClass(conversation: WhatsAppConversation) {
    const status = conversation.bot?.status || "inactive";
    if (status === "active") return "border-[#b6db49] bg-[#eefbd1] text-[#3d5c12]";
    if (status === "completed") return "border-[#7fcfbd] bg-[#e1faf4] text-[#185a4d]";
    if (status === "human") return "border-[#d8dfd0] bg-white text-[#637053]";
    return "border-[#edf1e8] bg-[#fafbf8] text-[#87917c]";
  }

  function persistWhatsappConversations(next: WhatsAppConversation[]) {
    setWhatsappConversations(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(WHATSAPP_KANBAN_STORAGE_KEY, JSON.stringify(next));
    }
  }

  function isLandingConversation(item: WhatsAppConversation) {
    return Boolean(item.mensagens?.some((message) => ["LANDING_LEAD", "TRIAGE_PENDING", "TRIAGE_SENT"].includes(message.evento)));
  }

  function mergeWhatsappConversations(remote: WhatsAppConversation[]) {
    const localById = new Map(whatsappConversations.map((item) => [item.id, item]));
    const remoteWithLocalPending = remote.map((item) => {
      const local = localById.get(item.id);
      if (!local || local.origem !== "Evolution") return item;

      const localKanbanTime = Date.parse(local.kanbanAtualizadoEm || "");
      const remoteUpdateTime = Date.parse(item.atualizadoEm || item.ultimaMensagemEm || "");
      const hasPendingLocalState =
        Number.isFinite(localKanbanTime) &&
        (local.stage !== item.stage || local.vendedor !== item.vendedor);

      if (!hasPendingLocalState) return item;

      return {
        ...item,
        stage: local.stage,
        vendedor: local.vendedor,
        naoLidas: local.stage === "em_atendimento" ? 0 : item.naoLidas,
        kanbanAtualizadoEm: local.kanbanAtualizadoEm,
      };
    });
    const localManual = whatsappConversations.filter((item) => item.origem !== "Evolution");
    const merged = [...remoteWithLocalPending, ...localManual].filter((item, index, list) => list.findIndex((current) => current.id === item.id) === index);
    const landingUpdated = remoteWithLocalPending.some((item) => {
      const local = localById.get(item.id);
      if (!isLandingConversation(item)) return false;
      if (!local) return true;
      const localTime = Date.parse(local.atualizadoEm || local.ultimaMensagemEm || "");
      const remoteTime = Date.parse(item.atualizadoEm || item.ultimaMensagemEm || "");
      return Number.isFinite(remoteTime) && (!Number.isFinite(localTime) || remoteTime > localTime);
    });
    if (landingUpdated) {
      setWhatsappSearch("");
      setWhatsappSellerFilter("todos");
      const latestLanding = remoteWithLocalPending.find((item) => isLandingConversation(item));
      if (latestLanding) {
        setSelectedWhatsappConversationId(latestLanding.id);
      }
    }
    persistWhatsappConversations(merged);
  }

  async function loadWhatsappConversations() {
    if (!token) return;
    const response = await safeFetch("/api/whatsapp/conversations");
    const data = await parseResponse(response);
    if (!response.ok || !Array.isArray(data.conversations)) {
      setStatus(`Falha ao carregar WhatsApp: ${data.error || "erro desconhecido"}`);
      return;
    }
    mergeWhatsappConversations(data.conversations as WhatsAppConversation[]);
    setStatus(`WhatsApp atualizado: ${Number(data.conversations.length || 0)} conversa(s) da Evolution.`);
  }

  function createWhatsappConversation(e: FormEvent) {
    e.preventDefault();
    const cliente = whatsappNewClient.trim();
    const telefone = whatsappNewPhone.trim();
    if (!cliente || !telefone) {
      setStatus("Informe cliente e telefone para criar a conversa");
      return;
    }

    const next: WhatsAppConversation = {
      id: `manual_${Date.now()}`,
      cliente,
      telefone,
      vendedor: whatsappNewSeller || me?.username || "sem responsavel",
      stage: "nova",
      ultimaMensagem: "Conversa criada no Kanban.",
      ultimaMensagemEm: new Date().toISOString(),
      origem: "Manual",
      naoLidas: 0,
      prioridade: "normal",
      mensagens: [
        {
          id: `manual_msg_${Date.now()}`,
          direcao: "out",
          texto: "Conversa criada no Kanban.",
          enviadaEm: new Date().toISOString(),
          evento: "CRM_MANUAL",
          anexos: [],
        },
      ],
    };

    persistWhatsappConversations([next, ...whatsappConversations]);
    setWhatsappNewClient("");
    setWhatsappNewPhone("");
    setStatus(`Conversa criada para ${cliente}`);
  }

  async function openWhatsappKanbanForClient(rawPhone: string, clientName = "") {
    const telefone = normalizeWhatsAppPhone(rawPhone);
    if (!telefone) {
      setStatus("Informe um telefone valido para abrir no Kanban");
      return;
    }

    const cliente = (clientName || name || selectedClient?.name || "Cliente WhatsApp").trim();
    const assignedTo = me?.username || "sem responsavel";
    setView("whatsappKanban");
    setWhatsappSellerFilter("todos");
    setWhatsappSearch(telefone);
    setStatus(`Abrindo conversa de ${cliente} no Kanban...`);

    const response = await safeFetch("/api/whatsapp/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create_conversation",
        telefone,
        cliente,
        assigned_to: assignedTo,
        stage: "nova",
      }),
    });
    const data = await parseResponse(response);

    if (!response.ok || !data.ok || !data.conversation) {
      const fallback: WhatsAppConversation = {
        id: `manual_${telefone}`,
        cliente,
        telefone,
        vendedor: assignedTo,
        stage: "nova",
        ultimaMensagem: "Conversa aberta pelo CRM.",
        ultimaMensagemEm: new Date().toISOString(),
        origem: "Manual",
        naoLidas: 0,
        prioridade: "normal",
        mensagens: [
          {
            id: `manual_msg_${Date.now()}`,
            direcao: "out",
            texto: "Conversa aberta pelo CRM.",
            enviadaEm: new Date().toISOString(),
            evento: "CRM_START",
            anexos: [],
          },
        ],
      };
      persistWhatsappConversations([fallback, ...whatsappConversations.filter((item) => normalizeWhatsAppPhone(item.telefone) !== telefone)]);
      setSelectedWhatsappConversationId(fallback.id);
      setStatus(`Conversa aberta localmente para ${cliente}.`);
      return;
    }

    const conversation = data.conversation as WhatsAppConversation;
    persistWhatsappConversations([conversation, ...whatsappConversations.filter((item) => item.id !== conversation.id)]);
    setSelectedWhatsappConversationId(conversation.id);
    setWhatsappSearch(conversation.telefone || telefone);
    setStatus(`Conversa de ${cliente} aberta em Nova conversa no Kanban.`);
    void loadWhatsappConversations();
  }

  function updateWhatsappConversation(id: string, changes: Partial<WhatsAppConversation>) {
    const current = whatsappConversations.find((item) => item.id === id);
    const kanbanChanged = Boolean(changes.stage || changes.vendedor);
    const kanbanAtualizadoEm = kanbanChanged ? new Date().toISOString() : changes.kanbanAtualizadoEm;
    const next = whatsappConversations.map((item) => {
      if (item.id !== id) return item;
      return {
        ...item,
        ...changes,
        kanbanAtualizadoEm: kanbanAtualizadoEm || item.kanbanAtualizadoEm,
        ultimaMensagemEm: changes.ultimaMensagemEm || new Date().toISOString(),
      };
    });
    persistWhatsappConversations(next);
    if (current?.origem === "Evolution" && kanbanChanged) {
      void saveWhatsappConversationRemote(id, { ...changes, kanbanAtualizadoEm });
    }
  }

  async function saveWhatsappConversationRemote(id: string, changes: Partial<WhatsAppConversation>) {
    const response = await safeFetch("/api/whatsapp/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        stage: changes.stage,
        assigned_to: changes.vendedor,
      }),
    });
    const data = await parseResponse(response);
    if (!response.ok || !data.ok) {
      setStatus(`Nao consegui salvar a etapa no servidor: ${data.error || "erro desconhecido"}`);
      return;
    }
    setStatus("Etapa salva no Kanban. A conversa vai permanecer onde voce colocou.");
  }

  function moveWhatsappConversation(id: string, stage: WhatsAppStageKey) {
    const label = WHATSAPP_STAGES.find((item) => item.key === stage)?.title || "etapa";
    const current = whatsappConversations.find((item) => item.id === id);
    updateWhatsappConversation(id, {
      stage,
      ultimaMensagem: current?.origem === "Evolution" ? current.ultimaMensagem : `Movido para ${label}.`,
      naoLidas: stage === "em_atendimento" ? 0 : current?.naoLidas || 0,
    });
    setStatus(`Conversa movida para ${label}`);
  }

  async function assumirWhatsappConversation(conversation: WhatsAppConversation) {
    if (conversation.origem !== "Evolution") {
      updateWhatsappConversation(conversation.id, {
        stage: "em_atendimento",
        vendedor: me?.username || conversation.vendedor || "sem responsavel",
        bot: { ...(conversation.bot || { status: "inactive" }), status: "human", etapa: "" },
      });
      setStatus("Atendimento assumido localmente.");
      return;
    }

    const assignedTo = me?.username || "admin";
    updateWhatsappConversation(conversation.id, {
      stage: "em_atendimento",
      vendedor: assignedTo,
      naoLidas: 0,
      bot: { ...(conversation.bot || { status: "inactive" }), status: "human", etapa: "" },
    });
    const response = await safeFetch("/api/whatsapp/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "bot_handoff",
        id: conversation.id,
        stage: "em_atendimento",
        assigned_to: assignedTo,
        bot_status: "human",
      }),
    });
    const data = await parseResponse(response);
    if (!response.ok || !data.ok) {
      setStatus(`Nao consegui pausar o bot no servidor: ${data.error || "erro desconhecido"}`);
      return;
    }
    setStatus("Atendimento assumido. O bot foi pausado para este cliente.");
    void loadWhatsappConversations();
  }

  function selectWhatsappConversationForService(id: string) {
    setSelectedWhatsappConversationId(id);
    setStatus("Conversa aberta no card do Kanban.");
    if (typeof window !== "undefined") {
      window.setTimeout(() => {
        document.getElementById(`whatsapp-card-${id}`)?.scrollIntoView({
          behavior: "smooth",
          block: "center",
          inline: "nearest",
        });
      }, 60);
    }
  }

  async function sendWhatsappReply(conversation: WhatsAppConversation) {
    const draft = (whatsappReplyDrafts[conversation.id] || "").trim();
    if (!draft) {
      setStatus("Digite a mensagem antes de enviar");
      return;
    }
    if (conversation.origem !== "Evolution") {
      setStatus("Esta conversa ainda nao esta ligada a Evolution");
      return;
    }

    setWhatsappSendingId(conversation.id);
    setStatus("Enviando mensagem pelo CRM...");
    const response = await safeFetch("/api/whatsapp/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: conversation.id,
        telefone: conversation.telefone,
        message: draft,
      }),
    });
    const data = await parseResponse(response);
    setWhatsappSendingId(null);

    if (!response.ok || !data.ok) {
      setStatus(`Nao consegui enviar no WhatsApp: ${data.error || "erro desconhecido"}`);
      return;
    }

    setWhatsappReplyDrafts((current) => ({ ...current, [conversation.id]: "" }));
    if (data.conversation) {
      const updated = data.conversation as WhatsAppConversation;
      const next = whatsappConversations.map((item) => (item.id === updated.id ? { ...item, ...updated } : item));
      persistWhatsappConversations(next);
    }
    setStatus("Mensagem enviada e guardada no dossie da conversa.");
    void loadWhatsappConversations();
  }

  async function loadCallLogs(currentClientId: number) {
    if (!token || !currentClientId) {
      return;
    }
    const { response, data } = await apiRequest(`${API_URL}/calls?clientId=${currentClientId}`);
    if (!response.ok) {
      setStatus(`Nao foi possivel carregar ligacoes: ${data.error || "erro desconhecido"}`);
      return;
    }
    setCallLogs((data as CallLog[]) || []);
  }

  async function triggerCall(rawPhone: string, source: string) {
    if (!token) {
      setStatus("Faca login antes de operar");
      return;
    }

    const digits = rawPhone.replace(/\D/g, "");
    if (!digits) {
      setStatus("Informe um telefone valido para ligar");
      return;
    }

    setDialingPhone(rawPhone);
    setStatus(`Disparando ligacao para ${rawPhone}...`);
    const linkedClientId = selectedClient?.id || clientId || null;

    const { response, data } = await apiRequest(`${API_URL}/telephony/click-to-call`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        phone: rawPhone,
        clientId: linkedClientId,
        source,
      }),
    });

    if (!response.ok) {
      setDialingPhone("");
      setStatus(`Falha ao discar: ${data.error || "erro desconhecido"}`);
      if (linkedClientId) {
        await loadCallLogs(linkedClientId);
      }
      return;
    }

    setDialingPhone("");
    const launchUrl = typeof data.launchUrl === "string" ? data.launchUrl : "";
    if (launchUrl) {
      window.open(launchUrl, "_self");
      setStatus("Discagem SIP enviada. Se o VoIP estiver configurado, a chamada vai iniciar.");
    } else {
      setStatus("Ligacao enviada para a telefonia. Consulte o historico abaixo.");
    }
    if (linkedClientId) {
      await loadCallLogs(linkedClientId);
    }
  }

  function openIntegrationPanel(panel: Exclude<IntegrationPanel, null>) {
    setIntegrationPanel(panel);
    setIntegrationConnectionName((current) => current || INTEGRATION_LABELS[panel]);
    setSelectedIntegrationConnectionId(null);
    setIntegrationConnectionsList([]);
    setCreatingNewIntegrationConnection(false);
    setIntegrationLimitEnabled(false);
    setIntegrationActiveEnabled(true);
    setIntegrationActionMode("conexao");
  }

  function openDashboardModule(module: DashboardModule) {
    if (module.targetView) {
      setView(module.targetView);
      setStatus(`Modulo aberto: ${module.title}`);
      return;
    }

    if (module.integrationPanel) {
      openIntegrationPanel(module.integrationPanel);
      setStatus(`Modulo aberto: ${module.title}`);
      return;
    }

    setStatus(`Modulo ${module.title} ainda nao tem tela vinculada.`);
  }

  function updateIntegrationCredential(field: keyof IntegrationCredentials, value: string) {
    setIntegrationCredentials((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function applySavedIntegrationConnection(panel: Exclude<IntegrationPanel, null>, connection: SavedIntegrationConnection | null) {
    setSelectedIntegrationConnectionId(connection?.id ? Number(connection.id) : null);
    setIntegrationConnectionName(connection?.connection_name || "");
    setIntegrationLimitEnabled(Boolean(connection?.limit_enabled));
    setIntegrationActiveEnabled(connection ? connection.active_enabled !== false : true);
    updateIntegrationCredential(getIntegrationLoginField(panel), connection?.login_value || "");
    const passwordField = getIntegrationPasswordField(panel);
    if (passwordField) {
      updateIntegrationCredential(passwordField, "");
    }
    setIntegrationSavedPasswords((current) => ({
      ...current,
      [panel]: Boolean(connection?.has_password),
    }));
    setCreatingNewIntegrationConnection(!connection);
  }

  async function loadIntegrationConnection(panel: Exclude<IntegrationPanel, null>) {
    if (!token) return;
    const { response, data } = await apiRequest(`${API_URL}/integration-connections/${panel}/list`);
    if (!response.ok) {
      setStatus(`Falha ao carregar acessos da integracao ${INTEGRATION_LABELS[panel]}.`);
      return;
    }
    const list = (Array.isArray(data) ? data : []) as SavedIntegrationConnection[];
    setIntegrationConnectionsList(list);
    applySavedIntegrationConnection(panel, list[0] || null);
  }

  function selectIntegrationConnection(panel: Exclude<IntegrationPanel, null>, connectionId: number | null) {
    setSelectedIntegrationConnectionId(connectionId);
    const selected = integrationConnectionsList.find((item) => Number(item.id || 0) === Number(connectionId || 0)) || null;
    applySavedIntegrationConnection(panel, selected);
  }

  async function importIntegrationBatchFile(file: File) {
    const text = await file.text();
    setIntegrationBatchCpfList(text);
    setIntegrationBatchFileName(file.name);
    setStatus(`Arquivo ${file.name} carregado para consulta em lote.`);
  }

  async function loadIntegrationSession(panel: Exclude<IntegrationPanel, null>) {
    if (!token) return;
    const { response, data } = await apiRequest(`${API_URL}/integration-sessions/${panel}`);
    if (!response.ok) {
      setStatus(`Falha ao carregar sessao da integracao ${INTEGRATION_LABELS[panel]}.`);
      return;
    }
    const session = data as IntegrationSessionResponse;
    setIntegrationSession(session);
    setIntegrationSessionNotes(session.notes || "");
  }

  async function updateIntegrationSession(
    panel: Exclude<IntegrationPanel, null>,
    nextStatus: IntegrationSessionResponse["status"],
    options?: { expiresInMinutes?: number; lastError?: string }
  ) {
    if (!token) {
      setStatus("Faca login antes de operar");
      return;
    }
    setStatus(`Atualizando sessao da integracao ${INTEGRATION_LABELS[panel]}...`);
    const { response, data } = await apiRequest(`${API_URL}/integration-sessions/${panel}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: nextStatus,
        notes: integrationSessionNotes,
        expires_in_minutes: options?.expiresInMinutes,
        last_error: options?.lastError || "",
      }),
    });
    if (!response.ok) {
      setStatus(`Falha ao atualizar sessao: ${data.error || "erro desconhecido"}`);
      return;
    }
    const session = data as IntegrationSessionResponse;
    setIntegrationSession(session);
    setIntegrationSessionNotes(session.notes || "");
    const labels: Record<IntegrationSessionResponse["status"], string> = {
      desconectada: "Sessao encerrada.",
      aguardando_captcha: "Sessao assistida iniciada. Agora entre no portal e resolva o captcha.",
      pronta: "Sessao marcada como pronta. O portal ja pode ser usado neste ciclo.",
      expirada: "Sessao marcada como expirada.",
      erro: "Sessao marcada com erro.",
    };
    setStatus(labels[nextStatus]);
  }

  async function saveIntegrationAccess(panel: Exclude<IntegrationPanel, null>) {
    if (!token) {
      setStatus("Faca login antes de operar");
      return;
    }
    const loginField = getIntegrationLoginField(panel);
    const passwordField = getIntegrationPasswordField(panel);
    const loginValue = (integrationCredentials[loginField] || "").trim();
    const passwordValue = passwordField ? (integrationCredentials[passwordField] || "").trim() : "";
    if (!loginValue) {
      setStatus(`Preencha o login da integracao ${INTEGRATION_LABELS[panel]}.`);
      return;
    }
    if (!passwordValue && !integrationSavedPasswords[panel]) {
      setStatus(`Preencha a senha da integracao ${INTEGRATION_LABELS[panel]}.`);
      return;
    }

    setStatus(`Salvando acesso da integracao ${INTEGRATION_LABELS[panel]}...`);
    const { response, data } = await apiRequest(`${API_URL}/integration-connections/${panel}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: selectedIntegrationConnectionId || undefined,
        force_new: creatingNewIntegrationConnection,
        connection_name: integrationConnectionName || INTEGRATION_LABELS[panel],
        login_value: loginValue,
        password_value: passwordValue,
        limit_enabled: integrationLimitEnabled,
        active_enabled: integrationActiveEnabled,
      }),
    });
    if (!response.ok) {
      setStatus(`Falha ao salvar acesso da integracao: ${data.error || "erro desconhecido"}`);
      return;
    }
    const connection = data as IntegrationConnectionResponse;
    setIntegrationSavedPasswords((current) => ({
      ...current,
      [panel]: Boolean(connection.has_password),
    }));
    await loadIntegrationConnection(panel);
    setSelectedIntegrationConnectionId(connection.id ? Number(connection.id) : null);
    setCreatingNewIntegrationConnection(false);
    if (passwordField) {
      updateIntegrationCredential(passwordField, "");
    }
    setStatus(`Dados de acesso da integracao ${INTEGRATION_LABELS[panel]} salvos com seguranca.`);
    if (panel !== "portalConsignado") {
      setIntegrationPanel(null);
    } else {
      await loadIntegrationSession(panel);
    }
  }

  function getIntegrationLoginField(panel: Exclude<IntegrationPanel, null>): keyof IntegrationCredentials {
    if (panel === "lemitt") return "lemitt_login";
    if (panel === "consultaOffline") return "offline_login";
    if (panel === "brb360") return "brb360_login";
    if (panel === "portalConsignado") return "portal_login";
    if (panel === "whatsapp") return "whatsapp_number";
    if (panel === "instagram") return "instagram_login";
    if (panel === "facebook") return "facebook_login";
    if (panel === "tiktok") return "tiktok_login";
    if (panel === "googleAds") return "google_ads_login";
    if (panel === "sms") return "sms_login";
    if (panel === "ura") return "ura_login";
    return "lemitt_login";
  }

  function getIntegrationPasswordField(panel: Exclude<IntegrationPanel, null>): keyof IntegrationCredentials | null {
    if (panel === "lemitt") return "lemitt_password";
    if (panel === "consultaOffline") return "offline_password";
    if (panel === "brb360") return "brb360_password";
    if (panel === "portalConsignado") return "portal_password";
    if (panel === "whatsapp") return "whatsapp_password";
    if (panel === "instagram") return "instagram_password";
    if (panel === "facebook") return "facebook_password";
    if (panel === "tiktok") return "tiktok_password";
    if (panel === "googleAds") return "google_ads_password";
    if (panel === "sms") return "sms_password";
    if (panel === "ura") return "ura_password";
    return null;
  }

  function normalizeCpf(raw: string) {
    return raw.replace(/\D/g, "");
  }

  function parseCpfBatch(raw: string) {
    return Array.from(new Set(raw.split(/[\s,;\n\r\t]+/).map(normalizeCpf).filter((item) => item.length === 11)));
  }

  function hasIntegrationCredentials(panel: Exclude<IntegrationPanel, null>) {
    const loginField = getIntegrationLoginField(panel);
    const passwordField = getIntegrationPasswordField(panel);
    const loginValue = (integrationCredentials[loginField] || "").trim();
    const passwordValue = passwordField
      ? ((integrationCredentials[passwordField] || "").trim() || (integrationSavedPasswords[panel] ? "senha-salva" : ""))
      : "ok";
    return Boolean(loginValue && passwordValue);
  }

  function downloadIntegrationTemplate(panel: Exclude<IntegrationPanel, null>) {
    const blob = new Blob(["cpf\n12345678900\n"], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${INTEGRATION_LABELS[panel].toLowerCase().replace(/\s+/g, "-")}-modelo-consulta-lote.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
    setStatus(`Modelo de lote da integracao ${INTEGRATION_LABELS[panel]} baixado.`);
  }

  function updateIntegrationReturnDraft(batchId: number, value: string) {
    setIntegrationReturnDrafts((current) => ({ ...current, [batchId]: value }));
  }

  function buildPortalReturnExample(batchId: number) {
    const sample = [
      {
        panel: "portalConsignado",
        cpf: "15170283881",
        nome: "APARECIDA CLEUSA ISAAC",
        status_consulta: "consultado",
        codigo_retorno: "",
        mensagem_retorno: "",
        orgao: "SPPREV",
        identificacao: "5036274501",
        matricula: "11",
        provimento: "11",
        mes_referencia_margem: "06/2026",
        data_processamento_proxima_folha: "09/07/2026",
        margem_bruta_consignacoes_facultativas: "2912,11",
        margem_bruta_cartao_credito: "416,02",
        margem_bruta_cartao_beneficio: "1248,05",
        margem_disponivel: "2809,34",
        margem_disponivel_consignacoes_facultativas: "2809,34",
        margem_disponivel_cartao_credito: "416,02",
        margem_disponivel_cartao_beneficio: "1248,05",
        lotacao: "20065SPPREV",
        cargo_funcao: "",
        data_nomeacao_admissao: "07/04/2009",
        tipo_vinculo: "6 - Pensionista",
        data_fim_contrato: "",
        provimentos: [
          {
            provimento: "11",
            orgao: "SPPREV",
            identificacao: "5036274501",
            matricula: "11",
            mes_referencia_margem: "06/2026",
            data_processamento_proxima_folha: "09/07/2026",
            margem_bruta_consignacoes_facultativas: "2912,11",
            margem_bruta_cartao_credito: "416,02",
            margem_bruta_cartao_beneficio: "1248,05",
            margem_disponivel_consignacoes_facultativas: "2809,34",
            margem_disponivel_cartao_credito: "416,02",
            margem_disponivel_cartao_beneficio: "1248,05",
            lotacao: "20065SPPREV",
            cargo_funcao: "",
            data_nomeacao_admissao: "07/04/2009",
            tipo_vinculo: "6 - Pensionista",
            data_fim_contrato: ""
          }
        ]
      }
    ];
    updateIntegrationReturnDraft(batchId, JSON.stringify(sample, null, 2));
    setStatus("Exemplo de retorno carregado. Agora basta trocar pelos dados reais do portal.");
  }

  function buildPortalQuickReturn(batchId: number, mode: "margin" | "blocked" | "not_found" | "multiple") {
    const guided = integrationGuidedItems[batchId];
    const cpf = guided?.cpf || "00000000000";
    const nome = guided?.nome || "";
    let sample: unknown[] = [];

    if (mode === "blocked") {
      sample = [
        {
          panel: "portalConsignado",
          cpf,
          nome,
          status_consulta: "consulta_nao_permitida",
          codigo_retorno: "ESCC8017",
          mensagem_retorno: "Servidor nao permite a Consulta da Margem",
          provimentos: [],
        },
      ];
      setStatus("Atalho de não permitido carregado. Agora basta aplicar ou ajustar a observação.");
    } else if (mode === "not_found") {
      sample = [
        {
          panel: "portalConsignado",
          cpf,
          nome,
          status_consulta: "cpf_nao_localizado",
          codigo_retorno: "CPF_NAO_LOCALIZADO",
          mensagem_retorno: "CPF não localizado no portal",
          provimentos: [],
        },
      ];
      setStatus("Atalho de CPF não localizado carregado.");
    } else if (mode === "multiple") {
      sample = [
        {
          panel: "portalConsignado",
          cpf,
          nome,
          status_consulta: "multipla_matricula",
          codigo_retorno: "",
          mensagem_retorno: "Portal retornou múltiplos provimentos. Preencha os blocos abaixo.",
          orgao: "",
          identificacao: "",
          matricula: "",
          provimento: "",
          mes_referencia_margem: "",
          data_processamento_proxima_folha: "",
          margem_bruta_consignacoes_facultativas: "",
          margem_bruta_cartao_credito: "",
          margem_bruta_cartao_beneficio: "",
          margem_disponivel: "",
          margem_disponivel_consignacoes_facultativas: "",
          margem_disponivel_cartao_credito: "",
          margem_disponivel_cartao_beneficio: "",
          provimentos: [
            {
              provimento: "1",
              orgao: "",
              identificacao: "",
              matricula: "1",
              mes_referencia_margem: "",
              data_processamento_proxima_folha: "",
              margem_bruta_consignacoes_facultativas: "",
              margem_bruta_cartao_credito: "",
              margem_bruta_cartao_beneficio: "",
              margem_disponivel_consignacoes_facultativas: "",
              margem_disponivel_cartao_credito: "",
              margem_disponivel_cartao_beneficio: "",
              lotacao: "",
              cargo_funcao: "",
              data_nomeacao_admissao: "",
              tipo_vinculo: "",
              data_fim_contrato: "",
            },
            {
              provimento: "2",
              orgao: "",
              identificacao: "",
              matricula: "2",
              mes_referencia_margem: "",
              data_processamento_proxima_folha: "",
              margem_bruta_consignacoes_facultativas: "",
              margem_bruta_cartao_credito: "",
              margem_bruta_cartao_beneficio: "",
              margem_disponivel_consignacoes_facultativas: "",
              margem_disponivel_cartao_credito: "",
              margem_disponivel_cartao_beneficio: "",
              lotacao: "",
              cargo_funcao: "",
              data_nomeacao_admissao: "",
              tipo_vinculo: "",
              data_fim_contrato: "",
            },
          ],
        },
      ];
      setStatus("Atalho de múltipla matrícula carregado.");
    } else {
      sample = [
        {
          panel: "portalConsignado",
          cpf,
          nome,
          status_consulta: "consultado",
          codigo_retorno: "",
          mensagem_retorno: "",
          orgao: "",
          identificacao: "",
          matricula: "",
          provimento: "",
          mes_referencia_margem: "",
          data_processamento_proxima_folha: "",
          margem_bruta_consignacoes_facultativas: "",
          margem_bruta_cartao_credito: "",
          margem_bruta_cartao_beneficio: "",
          margem_disponivel: "",
          margem_disponivel_consignacoes_facultativas: "",
          margem_disponivel_cartao_credito: "",
          margem_disponivel_cartao_beneficio: "",
          lotacao: "",
          cargo_funcao: "",
          data_nomeacao_admissao: "",
          tipo_vinculo: "",
          data_fim_contrato: "",
          provimentos: [
            {
              provimento: "1",
              orgao: "",
              identificacao: "",
              matricula: "1",
              mes_referencia_margem: "",
              data_processamento_proxima_folha: "",
              margem_bruta_consignacoes_facultativas: "",
              margem_bruta_cartao_credito: "",
              margem_bruta_cartao_beneficio: "",
              margem_disponivel_consignacoes_facultativas: "",
              margem_disponivel_cartao_credito: "",
              margem_disponivel_cartao_beneficio: "",
              lotacao: "",
              cargo_funcao: "",
              data_nomeacao_admissao: "",
              tipo_vinculo: "",
              data_fim_contrato: "",
            },
          ],
        },
      ];
      setStatus("Atalho de teve margem carregado. Preencha só os campos do retorno.");
    }

    updateIntegrationReturnDraft(batchId, JSON.stringify(sample, null, 2));
  }

  async function applyIntegrationReturnModel(batchId: number, panel: Exclude<IntegrationPanel, null>) {
    const raw = (integrationReturnDrafts[batchId] || "").trim();
    if (!raw) {
      setStatus("Cole o retorno real do portal antes de aplicar no lote.");
      return;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      setStatus("O retorno precisa estar em JSON valido. Se quiser, clique em 'Usar exemplo' e troque os dados.");
      return;
    }

    const results = Array.isArray(parsed)
      ? parsed
      : typeof parsed === "object" && parsed && Array.isArray((parsed as { results?: unknown[] }).results)
        ? (parsed as { results: unknown[] }).results
        : [parsed];

    if (!results.length) {
      setStatus("Nenhum retorno foi encontrado para enviar ao lote.");
      return;
    }

    setIntegrationImportingBatchId(batchId);
    setStatus(`Aplicando retorno real em ${INTEGRATION_LABELS[panel]}...`);
    const { response, data } = await apiRequest(`${API_URL}/consultation-batches/${batchId}/results`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ results }),
    });
    setIntegrationImportingBatchId(null);

    if (!response.ok) {
      setStatus(`Falha ao aplicar retorno: ${data.error || "erro desconhecido"}`);
      return;
    }

    await loadIntegrationJobs(panel);
    updateIntegrationReturnDraft(batchId, "");
    setIntegrationGuidedItems((current) => ({ ...current, [batchId]: null }));
    await loadNextPendingIntegrationItem(batchId, panel);
    setStatus(
      `Retorno aplicado no lote ${batchId}. ${data.updated || 0} CPF(s) atualizados e ${data.synced || 0} cliente(s) sincronizados no CRM.`
    );
  }

  async function loadIntegrationJobs(panel: Exclude<IntegrationPanel, null>) {
    if (!token) return;
    const { response, data } = await apiRequest(`${API_URL}/consultation-batches?panel=${encodeURIComponent(panel)}&limit=20`);
    if (!response.ok) {
      setStatus(`Falha ao carregar lotes da integracao: ${data.error || "erro desconhecido"}`);
      return;
    }
    const rows = Array.isArray(data) ? data : [];
    setIntegrationJobs(
      rows.map((row) => ({
        id: Number(row.id),
        panel: row.panel as Exclude<IntegrationPanel, null>,
        total: Number(row.total_items || 0),
        processed: Number(row.processed_items || 0),
        synced_clients: Number(row.synced_clients || 0),
        connection_name: row.connection_name || null,
        notes: row.notes || null,
        status: (row.status || "fila_criada") as IntegrationJob["status"],
        created_at: String(row.created_at || new Date().toISOString()),
        source: "texto",
      }))
    );
  }

  function getVisibleIntegrationJobs(panel: Exclude<IntegrationPanel, null>) {
    const panelJobs = integrationJobs.filter((job) => job.panel === panel);
    const sorted = [...panelJobs].sort((a, b) => {
      const rank = (job: IntegrationJob) => (job.status === "concluido" ? 1 : 0);
      const diff = rank(a) - rank(b);
      if (diff !== 0) return diff;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
    return integrationShowCompleted ? sorted : sorted.filter((job) => job.status !== "concluido");
  }

  async function activateIntegrationBatchSession(batchId: number, panel: Exclude<IntegrationPanel, null>) {
    if (!token) {
      setStatus("Faca login antes de operar");
      return;
    }
    if (panel !== "portalConsignado") {
      setStatus("Esta ativacao assistida vale apenas para o Portal do Consignado.");
      return;
    }
    if (integrationSession?.status !== "pronta") {
      setIntegrationActionMode("conexao");
      setStatus("Primeiro marque a sessao do portal como pronta.");
      return;
    }
    setStatus("Ligando a sessao pronta ao lote...");
    const { response, data } = await apiRequest(`${API_URL}/consultation-batches/${batchId}/activate-session`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes: integrationSessionNotes }),
    });
    if (!response.ok) {
      setStatus(`Falha ao ativar lote: ${data.error || "erro desconhecido"}`);
      return;
    }
    await loadIntegrationJobs(panel);
    setStatus(`Lote ${batchId} ativado com a sessao pronta do portal. Agora voce pode executar a consulta real e depois aplicar o retorno.`);
  }

  async function loadNextPendingIntegrationItem(batchId: number, panel: Exclude<IntegrationPanel, null>) {
    if (!token) {
      setStatus("Faca login antes de operar");
      return;
    }
    setStatus("Carregando proximo CPF pendente do lote...");
    const { response, data } = await apiRequest(`${API_URL}/consultation-batches/${batchId}/next-pending`);
    if (!response.ok) {
      setStatus(`Falha ao carregar proximo CPF: ${data.error || "erro desconhecido"}`);
      return;
    }
    setIntegrationGuidedItems((current) => ({ ...current, [batchId]: (data.item as GuidedBatchItem | null) || null }));
    setIntegrationGuidedRemaining((current) => ({ ...current, [batchId]: Number(data.remaining || 0) }));
    if (data.item) {
      setStatus(`Proximo CPF do lote ${batchId} carregado. Agora faca a consulta no portal e traga o retorno para o CRM.`);
    } else {
      setStatus(`Nao ha mais CPF pendente no lote ${batchId}.`);
    }
    await loadIntegrationJobs(panel);
  }

  async function copyGuidedCpf(batchId: number) {
    const item = integrationGuidedItems[batchId];
    if (!item?.cpf) {
      setStatus("Nenhum CPF guiado carregado para copiar.");
      return;
    }
    try {
      await navigator.clipboard.writeText(item.cpf);
      setStatus(`CPF ${item.cpf} copiado. Agora cole no Portal do Consignado.`);
    } catch {
      setStatus(`Copie este CPF manualmente: ${item.cpf}`);
    }
  }

  function prepareGuidedPortalReturn(batchId: number, mode: "blank" | "blocked") {
    const item = integrationGuidedItems[batchId];
    if (!item?.cpf) {
      setStatus("Carregue primeiro o proximo CPF pendente.");
      return;
    }
    const payload =
      mode === "blocked"
        ? [
            {
              panel: "portalConsignado",
              cpf: item.cpf,
              nome: item.nome || "",
              status_consulta: "consulta_nao_permitida",
              codigo_retorno: "ESCC8017",
              mensagem_retorno: "Servidor nao permite a Consulta da Margem",
              provimentos: [],
            },
          ]
        : [
            {
              panel: "portalConsignado",
              cpf: item.cpf,
              nome: item.nome || "",
              status_consulta: "consultado",
              codigo_retorno: "",
              mensagem_retorno: "",
              orgao: "",
              identificacao: "",
              matricula: "",
              provimento: "",
              mes_referencia_margem: "",
              data_processamento_proxima_folha: "",
              margem_bruta_consignacoes_facultativas: "",
              margem_bruta_cartao_credito: "",
              margem_bruta_cartao_beneficio: "",
              margem_disponivel: "",
              margem_disponivel_consignacoes_facultativas: "",
              margem_disponivel_cartao_credito: "",
              margem_disponivel_cartao_beneficio: "",
              lotacao: "",
              cargo_funcao: "",
              data_nomeacao_admissao: "",
              tipo_vinculo: "",
              data_fim_contrato: "",
              provimentos: [],
            },
          ];
    updateIntegrationReturnDraft(batchId, JSON.stringify(payload, null, 2));
    setStatus(
      mode === "blocked"
        ? "Modelo de bloqueio carregado. Agora basta aplicar no lote."
        : "Modelo base do retorno carregado. Preencha com os dados do portal e depois aplique."
    );
  }

  async function runIntegrationSingleQuery(panel: Exclude<IntegrationPanel, null>) {
    const cleanCpf = normalizeCpf(integrationSingleCpf);
    if (cleanCpf.length < 11) {
      setStatus("Informe um CPF valido para consulta individual.");
      return;
    }
    if (!hasIntegrationCredentials(panel)) {
      setIntegrationActionMode("conexao");
      setStatus(`Preencha login e senha da integracao ${INTEGRATION_LABELS[panel]} antes de consultar.`);
      return;
    }
    setStatus(`Registrando consulta individual de ${INTEGRATION_LABELS[panel]}...`);
    const { response, data } = await apiRequest(`${API_URL}/consultation-batches`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        panel,
        connection_name: integrationConnectionName || INTEGRATION_LABELS[panel],
        connection_id: selectedIntegrationConnectionId || undefined,
        cpfs: [cleanCpf],
        has_credentials: true,
        source: "texto",
      }),
    });
    if (!response.ok) {
      setStatus(`Falha ao registrar consulta individual: ${data.error || "erro desconhecido"}`);
      return;
    }
    const execution = await apiRequest(`${API_URL}/consultation-batches/${data.id}/execute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
    await loadIntegrationJobs(panel);
    setIntegrationActionMode("progresso");
    setStatus(
      execution.response.ok
        ? `Consulta individual executada em ${INTEGRATION_LABELS[panel]}. Veja o retorno na aba Progresso.`
        : `Consulta registrada, mas a execução falhou: ${execution.data.error || "erro desconhecido"}`
    );
  }

  async function createIntegrationBatch(panel: Exclude<IntegrationPanel, null>) {
    const cpfs = parseCpfBatch(integrationBatchCpfList);
    if (!cpfs.length) {
      setStatus("Cole uma lista de CPFs para criar a consulta em lote.");
      return;
    }
    const selectedConnection =
      integrationConnectionsList.find((item) => Number(item.id || 0) === Number(selectedIntegrationConnectionId || 0)) || null;
    if (!selectedConnection) {
      setIntegrationActionMode("conexao");
      setStatus(`Escolha uma conexão salva de ${INTEGRATION_LABELS[panel]} antes de consultar em lote.`);
      return;
    }
    const hasCredentials = Boolean(selectedConnection.login_value && selectedConnection.has_password);
    setStatus(`Criando lote de consulta para ${INTEGRATION_LABELS[panel]}...`);
    const { response, data } = await apiRequest(`${API_URL}/consultation-batches`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        panel,
        connection_name: selectedConnection.connection_name || INTEGRATION_LABELS[panel],
        connection_id: Number(selectedConnection.id || 0) || undefined,
        cpfs,
        has_credentials: hasCredentials,
        source: "texto",
      }),
    });
    if (!response.ok) {
      setStatus(`Falha ao criar lote: ${data.error || "erro desconhecido"}`);
      return;
    }
    const batch = data as { id: number };
    let executionError = "";
    if (panel === "consultaOffline") {
      const execution = await apiRequest(`${API_URL}/consultation-batches/${batch.id}/execute`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      if (!execution.response.ok) {
        executionError = execution.data.error || `HTTP ${execution.response.status}`;
      }
    }
    await loadIntegrationJobs(panel);
    if (panel === "portalConsignado" && integrationSession?.status === "pronta" && Number(batch.id || 0) > 0) {
      await activateIntegrationBatchSession(Number(batch.id), panel);
      await loadNextPendingIntegrationItem(Number(batch.id), panel);
      setIntegrationActionMode("progresso");
      setStatus(`Consulta em lote preparada com ${cpfs.length} CPF(s). Sessão ligada automaticamente e primeiro CPF carregado.`);
      return;
    }
    setIntegrationActionMode(panel === "portalConsignado" ? "conexao" : "progresso");
    setStatus(
      executionError
        ? `Lote criado, mas a execução falhou: ${executionError}`
        : panel === "portalConsignado"
        ? `Lote criado com ${cpfs.length} CPF(s). Agora marque a sessão do portal como pronta para iniciar a consulta.`
        : hasCredentials
          ? `Lote criado com ${cpfs.length} CPF(s) para ${INTEGRATION_LABELS[panel]}.`
          : `Lote registrado com ${cpfs.length} CPF(s), aguardando login e senha da integracao ${INTEGRATION_LABELS[panel]}.`
    );
  }

  async function downloadIntegrationBatchExcel(batchId: number) {
    if (!token) {
      setStatus("Faca login antes de operar");
      return;
    }
    setStatus("Gerando planilha Excel do lote...");
    const response = await fetch(`${API_URL}/consultation-batches/${batchId}/export`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
      const data = await parseResponse(response);
      setStatus(`Falha ao gerar Excel: ${data.error || "erro desconhecido"}`);
      return;
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `lote-consulta-${batchId}.xlsx`;
    anchor.click();
    URL.revokeObjectURL(url);
    setStatus(`Excel do lote ${batchId} baixado com sucesso.`);
  }

  function updatePhone(index: number, value: string) {
    setPhones((current) => current.map((item, i) => (i === index ? value : item)));
  }

  function updateProfileField(field: keyof ClientProfile, value: string) {
    setProfile((current) => ({ ...current, [field]: value }));
  }

  function updateTelemarketingField<K extends keyof TelemarketingStatusForm>(field: K, value: TelemarketingStatusForm[K]) {
    setTelemarketingForm((current) => ({ ...current, [field]: value }));
  }

  function addPhoneField() {
    setPhones((current) => [...current, ""]);
  }

  function addGridPhone() {
    setGridPhones((current) => [...current, ""]);
  }

  function updateGridPhone(index: number, value: string) {
    setGridPhones((current) => current.map((item, i) => (i === index ? value : item)));
  }

  function removeGridPhone(index: number) {
    setGridPhones((current) => {
      if (current.length <= 1) {
        return [""];
      }
      return current.filter((_, i) => i !== index);
    });
  }

  async function removeCurrentClient() {
    if (!token) {
      setStatus("Faca login antes de operar");
      return;
    }
    const id = selectedClient?.id || clientId || 0;
    if (!id) {
      setStatus("Nenhum cliente selecionado para excluir");
      return;
    }
    if (typeof window !== "undefined") {
      const ok = window.confirm("Tem certeza que deseja excluir este cliente?");
      if (!ok) return;
    }

    setStatus("Excluindo cliente...");
    const { response, data } = await apiRequest(`${API_URL}/clients/${id}`, { method: "DELETE" });
    if (!response.ok) {
      setStatus(`Falha ao excluir cliente: ${data.error || "erro desconhecido"}`);
      return;
    }

    setSearchResult({ query: "", clients: [], documents: [] });
    setCallLogs([]);
    setClientReturnHistory([]);
    setClientId(null);
    setUploadClientId("");
    setName("");
    setCpf("");
    setClientEmail("");
    setPhones(["", "", ""]);
    setGridPhones(["", "", ""]);
    setProfile(EMPTY_PROFILE);
    setIsEditingClient(true);
    setStatus("Cliente excluido com sucesso");
  }

  function startNewClient() {
    setSearchResult({ query: "", clients: [], documents: [] });
    setCallLogs([]);
    setClientReturnHistory([]);
    setClientId(null);
    setUploadClientId("");
    setName("");
    setCpf("");
    setClientEmail("");
    setPhones(["", "", ""]);
    setGridPhones(["", "", ""]);
    setProfile(EMPTY_PROFILE);
    setIsEditingClient(true);
    setStatus("Novo cadastro iniciado");
  }

  function markPhoneAsCellPhone(rawPhone: string) {
    const value = rawPhone.trim();
    if (!value) return;
    setPhones((current) => [value, current[1] || "", current[2] || ""]);
    setStatus(`Telefone definido como celular principal: ${value}`);
  }

  function markPhoneAsCommercial(rawPhone: string) {
    const value = rawPhone.trim();
    if (!value) return;
    updateProfileField("fone_comercial", value);
    setStatus(`Telefone definido como comercial: ${value}`);
  }

  function markPhoneAsDefault(rawPhone: string) {
    const value = rawPhone.trim();
    if (!value) return;
    setPhones((current) => [value, current[1] || "", current[2] || ""]);
    setStatus(`Telefone definido como padrao: ${value}`);
  }

  async function copyPhone(rawPhone: string) {
    const value = rawPhone.trim();
    if (!value) return;
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      setStatus(`Numero copiado: ${value}`);
      return;
    }
    setStatus("Copiar nao suportado neste navegador");
  }

  function togglePhoneRestriction(rawPhone: string) {
    const value = rawPhone.trim();
    if (!value) return;
    setStatus(`Telefone marcado para restricao manual: ${value}`);
  }

  useEffect(() => {
    const base = phones.filter((p) => p.trim());
    if (base.length >= 1) {
      setGridPhones(base);
    }
  }, [phones]);

  const isAuthenticated = Boolean(token && me);
  const loginInput =
    "w-full rounded-lg border border-[#cdd7c2] bg-white px-3 py-2 text-[14px] text-[#17200f] outline-none transition placeholder:text-[#87917c] focus:border-[#a7d600] focus:ring-2 focus:ring-[#a7d600]/25";
  const loginButton =
    "rounded-lg border border-[#b6db49] bg-[#d8ff1f] px-4 py-2 text-[14px] font-semibold text-[#17200f] shadow-[0_10px_22px_rgba(23,32,15,0.08)] transition hover:brightness-105";
  const denseInput =
    "h-9 w-full rounded-lg border border-[#cdd7c2] bg-white px-3 text-[12px] text-[#17200f] outline-none transition placeholder:text-[#87917c] focus:border-[#a7d600] focus:ring-2 focus:ring-[#a7d600]/25";
  const slimBtn = "rounded-lg border border-[#cdd7c2] bg-white px-3 py-1.5 text-xs font-semibold text-[#2a331f] shadow-[0_8px_18px_rgba(23,32,15,0.06)] transition hover:bg-[#f0f4eb]";
  const iconBtn = "inline-flex h-9 items-center justify-center rounded-lg border border-[#cdd7c2] bg-white px-3 text-[12px] text-[#2a331f] shadow-[0_8px_18px_rgba(23,32,15,0.06)] transition hover:bg-[#f0f4eb]";
  const sectionBar = "rounded-lg border border-[#d7dece] bg-white px-4 py-3 text-lg font-semibold text-[#17200f] shadow-[0_10px_26px_rgba(23,32,15,0.06)]";
  const shellPanel = "rounded-[18px] border border-[#d7dece] bg-[#f7f8f3] text-[#17200f] shadow-[0_24px_60px_rgba(23,32,15,0.08)]";
  const surfacePanel = "rounded-lg border border-[#d7dece] bg-white text-[#17200f] shadow-[0_10px_26px_rgba(23,32,15,0.06)]";
  const sidebarSection = "mt-3 rounded-lg border border-[#d7dece] bg-[#eef2e9] px-3 py-2 text-sm font-semibold uppercase tracking-[0.12em] text-[#637053]";
  const sidebarButton = "border-b border-[#e1e7da] bg-white px-3 py-2 text-left text-sm font-medium text-[#243018] transition hover:bg-[#f0f4eb]";
  const selectedClient = searchResult?.clients?.[0] || null;
  const hasClientResult = Boolean(searchResult?.clients?.length);
  const showMissingCpfRegister = view === "clientes" && Boolean(searchResult) && !hasClientResult;
  const discadorAtivo = Boolean(sipUser.trim() && sipProxy.trim() && sipHasPassword);
  const canSeeAllWhatsapp = isAdminUser || normalizedRole === "gerente";
  const whatsappSellerNames = Array.from(
    new Set([
      ...usersList.map((item) => item.username).filter(Boolean),
      ...(me?.username ? [me.username] : []),
      ...whatsappConversations.map((item) => item.vendedor).filter(Boolean),
    ])
  );
  const visibleWhatsappConversations = whatsappConversations.filter((item) => {
    const term = whatsappSearch.trim().toLowerCase();
    const matchesSearch =
      !term ||
      item.cliente.toLowerCase().includes(term) ||
      item.telefone.replace(/\D/g, "").includes(term.replace(/\D/g, "")) ||
      item.vendedor.toLowerCase().includes(term);
    const matchesSeller = canSeeAllWhatsapp
      ? whatsappSellerFilter === "todos" || item.vendedor === whatsappSellerFilter || item.vendedor === "sem responsavel"
      : item.vendedor === me?.username || item.vendedor === "sem responsavel";
    return matchesSearch && matchesSeller;
  }).sort((a, b) => {
    const dateA = Date.parse(a.atualizadoEm || a.ultimaMensagemEm || "");
    const dateB = Date.parse(b.atualizadoEm || b.ultimaMensagemEm || "");
    return (Number.isFinite(dateB) ? dateB : 0) - (Number.isFinite(dateA) ? dateA : 0);
  });
  const whatsappHasActiveFilters = Boolean(whatsappSearch.trim()) || (canSeeAllWhatsapp && whatsappSellerFilter !== "todos");
  const whatsappTotal = visibleWhatsappConversations.length;
  const whatsappUnread = visibleWhatsappConversations.reduce((sum, item) => sum + Number(item.naoLidas || 0), 0);
  const activeWhatsappConversations = whatsappConversations.filter((item) => item.stage !== "fechado" && item.stage !== "perdido");
  const whatsappMineTotal = activeWhatsappConversations.filter((item) => item.vendedor === me?.username).length;
  const whatsappUnassignedTotal = activeWhatsappConversations.filter((item) => item.vendedor === "sem responsavel").length;
  const whatsappTeamActiveTotal = activeWhatsappConversations.length;
  const whatsappSellerOverview = Array.from(
    activeWhatsappConversations.reduce((map, item) => {
      const seller = item.vendedor || "sem responsavel";
      const current = map.get(seller) || { seller, total: 0, unread: 0 };
      current.total += 1;
      current.unread += Number(item.naoLidas || 0);
      map.set(seller, current);
      return map;
    }, new Map<string, { seller: string; total: number; unread: number }>())
      .values()
  ).sort((a, b) => b.total - a.total || a.seller.localeCompare(b.seller));
  const selectedWhatsappConversation =
    visibleWhatsappConversations.find((item) => item.id === selectedWhatsappConversationId) ||
    visibleWhatsappConversations[0] ||
    null;
  const selectedWhatsappMessages = selectedWhatsappConversation
    ? (selectedWhatsappConversation.mensagens?.length
        ? selectedWhatsappConversation.mensagens
        : [
            {
              id: `${selectedWhatsappConversation.id}-last`,
              direcao: "in" as const,
              texto: selectedWhatsappConversation.ultimaMensagem,
              enviadaEm: selectedWhatsappConversation.ultimaMensagemEm,
              evento: "LAST_MESSAGE",
              anexos: [],
            },
          ])
    : [];
  const selectedWhatsappAttachments = selectedWhatsappMessages.flatMap((message) =>
    (message.anexos || []).map((attachment) => ({ ...attachment, messageId: message.id, enviadaEm: message.enviadaEm }))
  );
  const selectedWhatsappInternalNotes = selectedWhatsappMessages.filter((message) => message.direcao === "internal").slice(-4);
  const clientPhoneDigits = Array.from(new Set([...phones, ...gridPhones].map((phone) => normalizeWhatsAppPhone(phone).replace(/\D/g, "")).filter(Boolean)));
  const clientWhatsappConversations = whatsappConversations
    .filter((conversation) => {
      const conversationDigits = normalizeWhatsAppPhone(conversation.telefone).replace(/\D/g, "");
      const samePhone = clientPhoneDigits.some((phone) => conversationDigits.endsWith(phone.slice(-11)) || phone.endsWith(conversationDigits.slice(-11)));
      const sameName =
        Boolean(name.trim()) &&
        conversation.cliente.trim().toLowerCase() === name.trim().toLowerCase();
      return samePhone || sameName;
    })
    .sort((a, b) => Date.parse(b.ultimaMensagemEm || "") - Date.parse(a.ultimaMensagemEm || ""));
  const clientWhatsappMessages = clientWhatsappConversations.flatMap((conversation) =>
    (conversation.mensagens?.length
      ? conversation.mensagens
      : [
          {
            id: `${conversation.id}-last`,
            direcao: "in" as const,
            texto: conversation.ultimaMensagem,
            enviadaEm: conversation.ultimaMensagemEm,
            evento: "LAST_MESSAGE",
            anexos: [],
          },
        ]).map((message) => ({ ...message, conversationId: conversation.id, conversationCliente: conversation.cliente }))
  );
  const clientWhatsappAttachments = clientWhatsappMessages.flatMap((message) =>
    (message.anexos || []).map((attachment) => ({
      ...attachment,
      messageId: message.id,
      enviadaEm: message.enviadaEm,
      direcao: message.direcao,
      evento: message.evento,
      conversationCliente: message.conversationCliente,
    }))
  );
  const clientStoredDocuments = (searchResult?.documents || [])
    .filter((document) => {
      if (selectedClient?.id) return Number(document.client_id) === Number(selectedClient.id);
      if (cpf.trim()) return String(document.client_cpf || "").replace(/\D/g, "") === cpf.replace(/\D/g, "");
      return false;
    })
    .sort((a, b) => Date.parse(b.created_at || "") - Date.parse(a.created_at || ""));
  const clientDossierFilesTotal = clientWhatsappAttachments.length + clientStoredDocuments.length;
  const clientDossierItemsTotal = clientWhatsappMessages.length + clientDossierFilesTotal + callLogs.length;

  const agendaRef = new Date(`${agendaDate}T00:00:00`);
  const safeAgendaRef = Number.isNaN(agendaRef.getTime()) ? new Date() : agendaRef;
  const agendaDateLabel = safeAgendaRef.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
  const agendaMonthLabel = safeAgendaRef.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  const agendaWeekStart = new Date(safeAgendaRef);
  const dayOfWeek = agendaWeekStart.getDay();
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  agendaWeekStart.setDate(agendaWeekStart.getDate() + diffToMonday);
  const agendaWeekDates = Array.from({ length: 7 }, (_, idx) => {
    const d = new Date(agendaWeekStart);
    d.setDate(agendaWeekStart.getDate() + idx);
    return d;
  });
  const agendaWeekLabel = `${agendaWeekDates[0].toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })} a ${agendaWeekDates[6].toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" })}`;
  const agendaTitle = agendaView === "month" ? agendaMonthLabel : agendaView === "week" ? agendaWeekLabel : agendaDateLabel;
  const agendaByDay = agendaItems.reduce<Record<string, Appointment[]>>((acc, item) => {
    const d = new Date(item.scheduled_for);
    const key = toDateInputValue(d);
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});

  return (
    <main className="min-h-screen bg-[#eef2e9] text-[#17200f]">
      {!isAuthenticated ? (
        <div className="flex min-h-screen items-center justify-center p-4">
          <section className="w-full max-w-[420px] rounded-[18px] border border-[#d7dece] bg-white p-5 shadow-[0_24px_60px_rgba(23,32,15,0.12)]">
            <div className="mb-4 text-center">
              <div className="text-[12px] font-semibold uppercase tracking-[0.35em] text-[#637053]">Central de Operações</div>
              <div className="mt-2 text-7xl font-semibold leading-none text-[#6f8c1a]">LKF</div>
              <div className="-mt-2 text-6xl leading-none text-[#8cab7f]">cred</div>
              <div className="mt-3 text-[13px] text-[#66715b]">CRM integrado para cadastro, agenda, campanhas e consultas externas</div>
            </div>
            <form onSubmit={login} className="space-y-2">
              <div className="grid grid-cols-[72px_1fr] items-center gap-2">
                <label className="text-right text-[15px] font-semibold text-[#17200f]">Usuario</label>
                <input className={loginInput} value={loginUser} onChange={(e) => setLoginUser(e.target.value)} />
              </div>
              <div className="grid grid-cols-[72px_1fr_auto] items-center gap-2">
                <label className="text-right text-[15px] font-semibold text-[#17200f]">Senha</label>
                <input className={loginInput} value={loginPass} onChange={(e) => setLoginPass(e.target.value)} type="password" />
                <button className={loginButton} type="submit">Entrar</button>
              </div>
            </form>
            <div className="mt-2 flex items-center justify-between text-[11px] text-[#637053]">
              <span>usuarios: 3</span>
              <span className="cursor-pointer text-[#6f8c1a] underline">esqueceu a senha?</span>
            </div>
            <div className="mt-3 rounded-lg border border-[#d7dece] bg-[#f7f8f3] px-3 py-2 text-[12px] text-[#637053] shadow-inner">{status || "Aguardando login"}</div>
          </section>
        </div>
      ) : (
        <div className="flex min-h-screen">
          <aside className="hidden w-[280px] shrink-0 flex-col border-r border-[#d7dece] bg-[#f7f8f3] lg:flex">
            <div className="border-b border-[#d7dece] bg-white p-5 text-left shadow-[0_12px_28px_rgba(23,32,15,0.06)]">
              <div className="text-[14px] font-semibold text-[#6f8c1a]">CredTech</div>
              <div className="mt-1 text-[11px] uppercase tracking-[0.28em] text-[#6f7b61]">By LKFcred</div>
              <div className="mt-6 text-6xl font-semibold leading-none text-[#6f8c1a]">LKF</div>
              <div className="-mt-1 text-5xl leading-none text-[#8cab7f]">cred</div>
              <button
                className="mt-4 rounded-xl border border-[#cdd7c2] bg-[#f7f8f3] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6f8c1a] transition hover:bg-[#f0f4eb]"
                onClick={restartCRM}
                type="button"
              >
                Reiniciar CRM (F5)
              </button>
            </div>

            <div className="relative border-b border-[#d7dece] bg-[#f7f8f3] p-3">
              <button className="absolute right-4 top-4 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#6f8c1a]" onClick={() => void runSidebarSearch()} type="button">
                abrir
              </button>
              <input
                className="h-9 w-full rounded-lg border border-[#cdd7c2] bg-white px-3 text-[12px] text-[#17200f] outline-none placeholder:text-[#87917c] focus:border-[#a7d600] focus:ring-2 focus:ring-[#a7d600]/25"
                placeholder="buscar..."
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                onFocus={() => setQuickSearchOpen(true)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void runSidebarSearch();
                  }
                  if (e.key === "Escape") {
                    setQuickSearchOpen(false);
                  }
                }}
              />
              <div className="mt-1 text-[10px] uppercase tracking-[0.08em] text-[#758561]">filtro: {quickFilter}</div>
              {quickSearchOpen ? (
                <div className="absolute left-3 right-3 top-11 z-10 max-h-[370px] overflow-auto rounded-lg border border-[#d7dece] bg-white shadow-[0_18px_42px_rgba(23,32,15,0.12)]">
                  {SEARCH_OPTIONS.map((item) => (
                    <button
                      key={item}
                      className="flex w-full items-center gap-2 border-b border-[#e1e7da] px-3 py-2 text-left text-[13px] text-[#243018] last:border-b-0 hover:bg-[#f0f4eb]"
                      onClick={() => {
                        setQuickFilter(item);
                        setQuickSearchOpen(false);
                      }}
                      type="button"
                    >
                      <span className="text-[14px] text-[#6f8c1a]">◉</span>
                      {item}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <div className={sidebarSection}>Operação</div>
            <button className={sidebarButton} onClick={() => setView("pipeline")}>Pipeline</button>
            <button className={sidebarButton} onClick={() => setView("whatsappKanban")}>WhatsApp Kanban</button>
            <button className={sidebarButton} onClick={() => setView("clientes")}>Cliente</button>
            <button className={sidebarButton} onClick={() => setView("agenda")}>Agenda</button>
            <button className={sidebarButton} onClick={() => setView("dashboard")}>Dashboard</button>
            <button className={sidebarButton} onClick={() => setView("auditoria")}>Auditoria</button>
            <button className={sidebarButton} onClick={() => setView("consultaOffline")}>Consulta Offline</button>

            <div className={sidebarSection}>Administrativo</div>
            <button className={sidebarButton} onClick={() => setView("usuarios")}>Usuarios</button>

            <div className={sidebarSection}>Configurações</div>
            <button className={sidebarButton} onClick={() => setView("statusTelemarketing")}>Status Telemarketing</button>

            <div className={sidebarSection}>Carteiras</div>
            <div className={sidebarButton}>Comissoes</div>
            <div className={sidebarButton}>Vendas</div>
            <div className={sidebarButton}>Emprestimo</div>
            <button className={sidebarButton} onClick={() => setView("campanhas")}>Campanha</button>

            <div className="mt-auto border-t border-[#d7dece] bg-white p-4 text-center text-lg font-semibold uppercase tracking-[0.24em] text-[#637053]">Panorama</div>
          </aside>

          <div className="flex-1 px-4 py-4 text-[13px]">
            <header className="mb-3 flex items-center justify-between rounded-[18px] border border-[#d7dece] bg-white px-4 py-3 text-sm text-[#17200f] shadow-[0_14px_36px_rgba(23,32,15,0.08)]">
              <div>
                <div className="text-[11px] uppercase tracking-[0.24em] text-[#637053]">Dashboard</div>
                <div className="mt-1">Administrador (<strong>{me?.username}</strong>)</div>
              </div>
              <div className="flex items-center gap-2">
                <button className="rounded-lg border border-[#cdd7c2] bg-white px-3 py-1.5 text-xs font-semibold text-[#2a331f] hover:bg-[#f0f4eb]" onClick={() => setView("clientes")} type="button">
                  Cliente
                </button>
                <button className="rounded-lg border border-[#cdd7c2] bg-white px-3 py-1.5 text-xs font-semibold text-[#2a331f] hover:bg-[#f0f4eb]" onClick={() => setView("pipeline")} type="button">
                  Pipeline
                </button>
                <button className="rounded-lg border border-[#cdd7c2] bg-white px-3 py-1.5 text-xs font-semibold text-[#2a331f] hover:bg-[#f0f4eb]" onClick={() => setView("whatsappKanban")} type="button">
                  WhatsApp
                </button>
                <button className="rounded-lg border border-[#cdd7c2] bg-white px-3 py-1.5 text-xs font-semibold text-[#2a331f] hover:bg-[#f0f4eb]" onClick={() => setView("agenda")} type="button">
                  Agenda
                </button>
                <button className="rounded-lg border border-[#cdd7c2] bg-white px-3 py-1.5 text-xs font-semibold text-[#2a331f] hover:bg-[#f0f4eb]" onClick={() => setView("campanhas")} type="button">
                  Campanhas
                </button>
                <button className="rounded-lg border border-[#b6db49] bg-[#d8ff1f] px-3 py-1.5 text-xs font-semibold text-[#17200f] hover:brightness-105" onClick={() => setView("statusTelemarketing")} type="button">
                  Status Telemarketing
                </button>
              </div>
              <div className="flex items-center gap-3 text-lg text-[#6f8c1a]">
                <span>◉</span>
                <span>✆</span>
                <button
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#cdd7c2] bg-white px-3 text-[#6f8c1a] hover:bg-[#f0f4eb]"
                  onClick={() => setDashboardConnectionsOpen(true)}
                  title="Abrir atalhos das integrações"
                  type="button"
                >
                  <IconGridDots className="h-4 w-4" />
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#cfe78b]">Atalhos</span>
                </button>
                <button className="rounded-lg border border-[#cdd7c2] bg-white px-3 py-1.5 text-xs font-semibold text-[#2a331f]" onClick={logout}>
                  sair
                </button>
              </div>
            </header>

            {view === "consultaOffline" ? (
              <section className={`${shellPanel} p-4`}>
                <div className="mb-2 text-xl font-semibold text-[#17200f]">Consulta Offline</div>
                <div className="mb-5 max-w-2xl text-sm text-[#66715b]">
                  Consulte um CPF individualmente ou acompanhe um lote usando a conexão configurada. Esta área é separada das telas existentes do Hub.
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-2xl border border-[#d7dece] bg-white p-5">
                    <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6f8c1a]">Consulta individual</div>
                    <div className="mt-2 text-sm text-[#66715b]">Abra a conexão de consulta e consulte um CPF autorizado.</div>
                    <button className="mt-5 rounded-2xl border border-[#a7d600] bg-[#d8ff1f] px-4 py-2 text-[13px] font-semibold text-[#17200f]" onClick={() => openIntegrationPanel("consultaOffline")} type="button">Abrir consulta</button>
                  </div>
                  <div className="rounded-2xl border border-[#d7dece] bg-white p-5">
                    <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6f8c1a]">Consulta em lote</div>
                    <div className="mt-2 text-sm text-[#66715b]">Use um CSV de CPFs e acompanhe o processamento com checkpoint.</div>
                    <button className="mt-5 rounded-2xl border border-[#cdd7c2] bg-[#f7f8f3] px-4 py-2 text-[13px] font-semibold text-[#243018]" onClick={() => { openIntegrationPanel("consultaOffline"); setIntegrationActionMode("lote"); }} type="button">Abrir lote</button>
                  </div>
                </div>
              </section>
            ) : null}

            {view === "dashboard" ? (
              <section className={`${shellPanel} p-4`}>
                <div className="mb-2 text-xl font-semibold text-[#17200f]">Dashboard</div>
                <div className="mb-4 text-sm text-[#66715b]">Painel geral da operacao, com projetos e modulos liberados para o usuario.</div>

                <div className="mb-5">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6f8c1a]">Projetos e modulos</div>
                      <div className="text-[12px] text-[#66715b]">O administrador define quem pode acessar cada parte do CRM.</div>
                    </div>
                    <button className={slimBtn} onClick={() => setView("usuarios")} type="button">
                      Permissoes
                    </button>
                  </div>

                  <div className="grid gap-3 xl:grid-cols-4">
                    {allowedDashboardModules.map((module) => (
                      <button
                        key={`module-card-${module.key}`}
                        className="rounded-[24px] border border-[#d7dece] bg-white p-4 text-left shadow-[0_10px_26px_rgba(23,32,15,0.06)] transition hover:border-[#a7d600] hover:shadow-[0_14px_32px_rgba(23,32,15,0.1)]"
                        onClick={() => openDashboardModule(module)}
                        title={`Abrir modulo ${module.title}`}
                        type="button"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6f8c1a]">{module.category}</div>
                            <div className="mt-1 text-[18px] font-semibold text-[#17200f]">{module.title}</div>
                            <div className="mt-1 min-h-10 text-[12px] text-[#66715b]">{module.subtitle}</div>
                          </div>
                          <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[#b6db49] bg-[#eefbd1] text-[#6f8c1a] shadow-[0_10px_22px_rgba(23,32,15,0.06)]">
                            <IconGridDots className="h-4 w-4" />
                          </div>
                        </div>
                        <div className="mt-4 inline-flex rounded-full border border-[#d7dece] bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6f8c1a]">
                          {module.status}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#6f8c1a]">Atalhos de integracao</div>
                <div className="mb-4 grid gap-3 xl:grid-cols-4">
                  {INTEGRATION_CARDS.map((card) => (
                    <button
                      key={`dash-card-${card.key}`}
                      className="rounded-[24px] border border-[#d7dece] bg-white p-4 text-left shadow-[0_10px_26px_rgba(23,32,15,0.06)] transition hover:border-[#a7d600] hover:shadow-[0_14px_32px_rgba(23,32,15,0.1)]"
                      onClick={() => openIntegrationPanel(card.key as Exclude<IntegrationPanel, null>)}
                      title={`Abrir atalho de ${card.title}`}
                      type="button"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-[18px] font-semibold text-[#17200f]">{card.title}</div>
                          <div className="mt-1 text-[12px] text-[#66715b]">{card.subtitle}</div>
                        </div>
                        <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[#b6db49] bg-[#eefbd1] text-[#6f8c1a] shadow-[0_10px_22px_rgba(23,32,15,0.06)]">
                          <IconGridDots className="h-4 w-4" />
                        </div>
                      </div>
                      <div className="mt-5 grid gap-2">
                        <div className="rounded-2xl border border-[#d7dece] bg-white px-3 py-2">
                          <div className="text-[11px] uppercase tracking-[0.12em] text-[#66715b]">Consultas hoje</div>
                          <div className="mt-1 text-[34px] font-semibold text-[#17200f]">0</div>
                        </div>
                        <div className="text-[11px] italic text-[#6f8c1a]">{card.hint}</div>
                        <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6f8c1a]">Clique para configurar</div>
                      </div>
                    </button>
                  ))}
                </div>

                <div className={`${surfacePanel} p-3`}>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#6f8c1a]">Operação e vendedores online</div>
                  <div className="grid gap-2 lg:grid-cols-5">
                    {AGENTES.map((agente) => (
                      <div key={agente.ramal} className={`rounded-[20px] border-2 ${agente.borda} bg-[linear-gradient(180deg,#f7fbff_0%,#e8f2ff_100%)] p-3 text-xs shadow-[0_12px_24px_rgba(15,23,42,0.08)]`}>
                        <div className="font-semibold text-[#2c6bc0]">{agente.ramal} | {agente.status}</div>
                        <div className="font-bold text-[#16395f]">{agente.nome}</div>
                        <div className="mt-3 h-14 rounded-xl border border-[#c8d8ea] bg-[#f1f7ff] p-2 text-[#4f6480]">Ramal offline</div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            ) : null}

            {view === "pipeline" ? (
              <section className={`${shellPanel} p-4`}>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6f8c1a]">Pipeline comercial</div>
                    <div className="mt-1 text-2xl font-semibold text-[#17200f]">Funil de leads e contratações</div>
                    <div className="mt-1 text-sm text-[#66715b]">
                      Entradas da landing, redes sociais, SMS, URA, tráfego pago e campanhas em uma fila só.
                    </div>
                  </div>
                  <button className={loginButton} onClick={() => void loadPipeline()} type="button">Atualizar pipeline</button>
                </div>

                <div className="mb-4 grid gap-2 md:grid-cols-4">
                  <div className={`${surfacePanel} p-3`}>
                    <div className="text-[11px] uppercase tracking-[0.14em] text-[#6f8c1a]">Leads no funil</div>
                    <div className="mt-1 text-3xl font-semibold text-[#6f8c1a]">{pipelineTotal}</div>
                  </div>
                  <div className={`${surfacePanel} p-3`}>
                    <div className="text-[11px] uppercase tracking-[0.14em] text-[#6f8c1a]">Canais de entrada</div>
                    <div className="mt-1 text-sm font-semibold text-[#17200f]">Site, WhatsApp, SMS, URA, anúncios</div>
                  </div>
                  <div className={`${surfacePanel} p-3`}>
                    <div className="text-[11px] uppercase tracking-[0.14em] text-[#6f8c1a]">Próxima ação</div>
                    <div className="mt-1 text-sm font-semibold text-[#17200f]">Atender, consultar margem ou formalizar</div>
                  </div>
                  <div className={`${surfacePanel} p-3`}>
                    <div className="text-[11px] uppercase tracking-[0.14em] text-[#6f8c1a]">Regra</div>
                    <div className="mt-1 text-sm font-semibold text-[#17200f]">Nenhum lead fica escondido</div>
                  </div>
                </div>

                {pipelineStages.length === 0 ? (
                  <div className={`${surfacePanel} p-4 text-sm text-[#637053]`}>
                    Ainda não carreguei leads. Clique em atualizar pipeline.
                  </div>
                ) : (
                  <div className="grid gap-3 xl:grid-cols-6">
                    {pipelineStages.map((stage) => (
                      <div key={`pipeline-stage-${stage.key}`} className="min-h-[360px] rounded-[22px] border border-[#d7dece] bg-[#eef2e9] p-3">
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <div>
                            <div className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#6f8c1a]">{stage.title}</div>
                            <div className="text-[11px] text-[#66715b]">{stage.leads.length} lead(s)</div>
                          </div>
                          <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#b6db49] bg-[#eef2e9] text-sm font-semibold text-[#6f8c1a]">
                            {stage.leads.length}
                          </div>
                        </div>

                        <div className="space-y-2">
                          {stage.leads.slice(0, 12).map((lead) => {
                            const hasWhatsPhone = normalizeWhatsAppPhone(lead.telefone || "") !== "";
                            return (
                              <div key={`pipeline-lead-${stage.key}-${lead.id}`} className="rounded-2xl border border-[#d7dece] bg-white p-3 text-left shadow-[0_10px_22px_rgba(23,32,15,0.08)]">
                                <div className="mb-2 inline-flex rounded-full border border-[#b6db49] bg-[#eefbd1] px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#6f8c1a]">
                                  {lead.origem || "Origem não informada"}
                                </div>
                                <div className="text-sm font-semibold text-[#17200f]">{lead.nome || "Cliente sem nome"}</div>
                                <div className="mt-1 text-[11px] text-[#6f8c1a]">{lead.convenio || "Convênio não informado"} · {lead.telefone || "sem telefone"}</div>
                                <div className="mt-2 rounded-xl border border-[#d7dece] bg-[#fafbf8] px-2 py-1 text-[11px] text-[#637053]">
                                  {lead.parcela ? `Parcela R$ ${lead.parcela}` : "Sem parcela"} {lead.prazo ? `· ${lead.prazo}x` : ""}
                                </div>
                                <div className="mt-2 text-[11px] text-[#66715b]">Docs: {lead.total_documentos || 0}</div>
                                <div className="mt-3 flex gap-2">
                                  <button
                                    className="rounded-xl border border-[#b6db49] bg-[#eefbd1] px-2 py-1 text-[11px] font-semibold text-[#6f8c1a]"
                                    onClick={() => {
                                      setQuickQuery(lead.cpf || "");
                                      void runSidebarSearch(lead.cpf || "");
                                    }}
                                    type="button"
                                  >
                                    Abrir
                                  </button>
                                  {hasWhatsPhone ? (
                                    <button className="rounded-xl border border-[#b6db49] bg-[#eefbd1] px-2 py-1 text-[11px] font-semibold text-[#3d5c12]" onClick={() => void openWhatsappKanbanForClient(lead.telefone || "", lead.nome || "Cliente WhatsApp")} type="button">
                                      WhatsApp
                                    </button>
                                  ) : null}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            ) : null}

            {view === "whatsappKanban" ? (
              <section className="space-y-3">
                <div className="rounded-[18px] border border-[#d7dece] bg-[#f7f8f3] text-[#17200f] shadow-[0_24px_60px_rgba(23,32,15,0.08)]">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d9dfce] px-4 py-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate text-[18px] font-semibold text-[#17200f]">Atendimento WhatsApp</h2>
                        <span className="rounded-full border border-[#c9d3bb] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#637053]">Kanban / {WHATSAPP_STAGES.length}</span>
                        <span className="rounded-full border border-[#bedf5c] bg-[#eefbd1] px-2 py-0.5 text-[11px] font-semibold text-[#3d5c12]">Evolution ligada</span>
                      </div>
                      <div className="mt-1 text-[12px] text-[#66715b]">Escolha um cliente, assuma o atendimento e responda sem sair do CRM.</div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button className="rounded-lg border border-[#b6db49] bg-[#d8ff1f] px-3 py-2 text-[12px] font-semibold text-[#17200f] hover:brightness-105" onClick={() => void loadWhatsappConversations()} type="button">
                        Atualizar conversas
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 border-b border-[#dde4d4] px-4 py-3">
                        <div className="rounded-lg border border-[#d7dece] bg-white px-3 py-2">
                          <div className="text-[10px] font-semibold uppercase text-[#718060]">Conversas</div>
                          <div className="text-[18px] font-semibold text-[#17200f]">{whatsappTotal}</div>
                        </div>
                        <div className="rounded-lg border border-[#d7dece] bg-white px-3 py-2">
                          <div className="text-[10px] font-semibold uppercase text-[#718060]">Nao lidas</div>
                          <div className="text-[18px] font-semibold text-[#b3d600]">{whatsappUnread}</div>
                        </div>
                        <div className="rounded-lg border border-[#d7dece] bg-white px-3 py-2">
                          <div className="text-[10px] font-semibold uppercase text-[#718060]">Visao</div>
                          <div className="text-[13px] font-semibold text-[#17200f]">{canSeeAllWhatsapp ? "Equipe completa" : "Minha fila"}</div>
                        </div>
                        <input className="h-10 min-w-[240px] flex-1 rounded-lg border border-[#cdd7c2] bg-white px-3 text-[12px] text-[#17200f] outline-none placeholder:text-[#87917c] focus:border-[#a7d600]" onChange={(e) => setWhatsappSearch(e.target.value)} placeholder="Buscar cliente, telefone ou vendedor" value={whatsappSearch} />
                        {canSeeAllWhatsapp ? (
                          <select className="h-10 rounded-lg border border-[#cdd7c2] bg-white px-3 text-[12px] text-[#17200f] outline-none focus:border-[#a7d600]" onChange={(e) => setWhatsappSellerFilter(e.target.value)} value={whatsappSellerFilter}>
                            <option value="todos">Todos vendedores</option>
                            {whatsappSellerNames.map((seller) => (
                              <option key={`whatsapp-filter-seller-${seller}`} value={seller}>{seller}</option>
                            ))}
                          </select>
                        ) : null}
                        {whatsappHasActiveFilters ? (
                          <button
                            className="h-10 rounded-lg border border-[#b6db49] bg-[#eefbd1] px-3 text-[12px] font-semibold text-[#3d5c12] hover:bg-[#e4f7b5]"
                            onClick={() => {
                              setWhatsappSearch("");
                              setWhatsappSellerFilter("todos");
                            }}
                            type="button"
                          >
                            Limpar filtros
                          </button>
                        ) : null}
                      </div>

                      <details className="border-b border-[#dde4d4] bg-[#eef2e9] px-4 py-2">
                        <summary className="cursor-pointer text-[12px] font-semibold text-[#3d5c12]">+ Criar conversa manualmente</summary>
                      <form className="mt-2 grid gap-2 lg:grid-cols-[1.2fr_0.8fr_0.8fr_auto]" onSubmit={createWhatsappConversation}>
                        <input className="h-10 rounded-lg border border-[#cdd7c2] bg-white px-3 text-[12px] text-[#17200f] outline-none placeholder:text-[#87917c] focus:border-[#a7d600]" onChange={(e) => setWhatsappNewClient(e.target.value)} placeholder="Nome do cliente" value={whatsappNewClient} />
                        <input className="h-10 rounded-lg border border-[#cdd7c2] bg-white px-3 text-[12px] text-[#17200f] outline-none placeholder:text-[#87917c] focus:border-[#a7d600]" onChange={(e) => setWhatsappNewPhone(e.target.value)} placeholder="Telefone com DDD" value={whatsappNewPhone} />
                        <select className="h-10 rounded-lg border border-[#cdd7c2] bg-white px-3 text-[12px] text-[#17200f] outline-none focus:border-[#a7d600]" onChange={(e) => setWhatsappNewSeller(e.target.value)} value={whatsappNewSeller}>
                          <option value="">Responsavel: {me?.username || "eu"}</option>
                          {whatsappSellerNames.map((seller) => (
                            <option key={`whatsapp-new-seller-${seller}`} value={seller}>{seller}</option>
                          ))}
                        </select>
                        <button className="rounded-lg border border-[#b6db49] bg-[#d8ff1f] px-4 py-2 text-[12px] font-semibold text-[#17200f] hover:brightness-105" type="submit">Nova conversa</button>
                      </form>
                      </details>

                      <div className="grid gap-3 p-3 xl:grid-cols-[minmax(0,1.65fr)_minmax(480px,1fr)]">
                        <aside id="whatsapp-conversation-panel" className="rounded-lg border border-[#d7dece] bg-white p-3 xl:order-2 xl:sticky xl:top-3 xl:max-h-[calc(100vh-120px)] xl:overflow-y-auto">
                          {selectedWhatsappConversation ? (
                            <div className="flex h-full flex-col">
                              <div className="border-b border-[#e1e7da] pb-3">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6f8c1a]">Conversa no CRM</div>
                                    <h3 className="mt-1 truncate text-[20px] font-semibold text-[#17200f]">{selectedWhatsappConversation.cliente}</h3>
                                    <div className="mt-0.5 text-[13px] text-[#66715b]">{selectedWhatsappConversation.telefone}</div>
                                  </div>
                                  {selectedWhatsappConversation.naoLidas ? (
                                    <div className="rounded-full bg-[#d8ff1f] px-2.5 py-1 text-[12px] font-semibold text-[#17200f]">{selectedWhatsappConversation.naoLidas} nova(s)</div>
                                  ) : null}
                                </div>

                                <div className="mt-3 grid grid-cols-2 gap-2 text-[12px]">
                                  <div className="rounded-lg border border-[#edf1e8] bg-[#fafbf8] p-2">
                                    <div className="text-[10px] uppercase tracking-[0.12em] text-[#718060]">Etapa</div>
                                    <div className="mt-0.5 font-semibold text-[#17200f]">{WHATSAPP_STAGES.find((stage) => stage.key === selectedWhatsappConversation.stage)?.title || "Nova conversa"}</div>
                                  </div>
                                  <div className="rounded-lg border border-[#edf1e8] bg-[#fafbf8] p-2">
                                    <div className="text-[10px] uppercase tracking-[0.12em] text-[#718060]">Responsavel</div>
                                    <div className="mt-0.5 truncate font-semibold text-[#17200f]">{selectedWhatsappConversation.vendedor}</div>
                                  </div>
                                </div>

                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                  <span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${whatsappBotClass(selectedWhatsappConversation)}`}>
                                    {whatsappBotLabel(selectedWhatsappConversation)}
                                  </span>
                                  {selectedWhatsappConversation.bot?.etapa ? (
                                    <span className="rounded-full border border-[#edf1e8] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#637053]">
                                      Etapa: {selectedWhatsappConversation.bot.etapa}
                                    </span>
                                  ) : null}
                                  <button
                                    className="rounded-full border border-[#b6db49] bg-[#eefbd1] px-3 py-1 text-[11px] font-semibold text-[#3d5c12] hover:bg-[#e4f7b5]"
                                    onClick={() => void assumirWhatsappConversation(selectedWhatsappConversation)}
                                    type="button"
                                  >
                                    Assumir e pausar bot
                                  </button>
                                </div>

                                <div className="mt-3 grid gap-2 md:grid-cols-2">
                                  <select className="h-9 rounded-lg border border-[#cdd7c2] bg-white px-3 text-[12px] text-[#17200f] outline-none focus:border-[#a7d600]" onChange={(e) => moveWhatsappConversation(selectedWhatsappConversation.id, e.target.value as WhatsAppStageKey)} value={selectedWhatsappConversation.stage}>
                                    {WHATSAPP_STAGES.map((stage) => (
                                      <option key={`whatsapp-panel-stage-${stage.key}`} value={stage.key}>{stage.title}</option>
                                    ))}
                                  </select>
                                  {canSeeAllWhatsapp ? (
                                    <select className="h-9 rounded-lg border border-[#cdd7c2] bg-white px-3 text-[12px] text-[#17200f] outline-none focus:border-[#a7d600]" onChange={(e) => updateWhatsappConversation(selectedWhatsappConversation.id, { vendedor: e.target.value || "sem responsavel" })} value={selectedWhatsappConversation.vendedor}>
                                      <option value="sem responsavel">Sem responsavel</option>
                                      {whatsappSellerNames.map((seller) => (
                                        <option key={`whatsapp-panel-seller-${seller}`} value={seller}>{seller}</option>
                                      ))}
                                    </select>
                                  ) : null}
                                </div>
                              </div>

                              <div className="mt-3 min-h-[280px] max-h-[min(52vh,560px)] flex-1 space-y-2 overflow-y-auto rounded-lg border border-[#dfe6d8] bg-[#f5f7f1] p-3">
                                {selectedWhatsappMessages.map((message) => {
                                  const outgoing = message.direcao === "out";
                                  const internal = message.direcao === "internal";
                                  return (
                                    <div key={`whatsapp-panel-msg-${selectedWhatsappConversation.id}-${message.id}`} className={`flex ${outgoing ? "justify-end" : "justify-start"}`}>
                                      <div className={`max-w-[88%] rounded-lg border px-3 py-2 text-[12px] ${outgoing ? "border-[#b6db49] bg-[#e9f9bf] text-[#17200f]" : internal ? "border-[#f0c36d] bg-[#fff7df] text-[#3b2a0a]" : "border-[#d8dfd0] bg-white text-[#243018]"}`}>
                                        {internal ? <div className="mb-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#8a6100]">Nota do CRM</div> : null}
                                        <div className="whitespace-pre-wrap break-words">{message.texto || "[mensagem recebida sem texto]"}</div>
                                        {message.anexos?.length ? (
                                          <div className="mt-2 space-y-1 border-t border-[#dfe6d8] pt-2 text-[11px] text-[#637053]">
                                            {message.anexos.map((attachment, attachmentIndex) => (
                                              <div className="rounded-md border border-[#edf1e8] bg-white px-2 py-1" key={`whatsapp-panel-attachment-${message.id}-${attachmentIndex}`}>
                                                <div className="font-semibold text-[#17200f]">{attachment.tipo || "arquivo"}: {whatsappAttachmentName(attachment)}</div>
                                                <div className="mt-1 flex items-center justify-between gap-2">
                                                  <span>{attachment.arquivoGuardado ? "guardado no CRM" : "registrado na conversa"}</span>
                                                  {whatsappAttachmentHref(attachment) ? (
                                                    <a className="rounded border border-[#b6db49] bg-[#eefbd1] px-2 py-0.5 font-semibold text-[#3d5c12] hover:bg-[#e4f7b5]" href={whatsappAttachmentHref(attachment)} rel="noreferrer" target="_blank">
                                                      Abrir anexo
                                                    </a>
                                                  ) : (
                                                    <span className="text-[#87917c]">sem arquivo baixavel</span>
                                                  )}
                                                </div>
                                              </div>
                                            ))}
                                          </div>
                                        ) : null}
                                        <div className="mt-1 text-right text-[10px] text-[#75836b]">{formatShortDateTime(message.enviadaEm)}</div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>

                              <div className="mt-3 grid gap-2">
                                <textarea
                                  className="min-h-[92px] resize-none rounded-lg border border-[#cdd7c2] bg-[#f8faf5] px-3 py-2 text-[12px] text-[#17200f] outline-none placeholder:text-[#87917c] focus:border-[#a7d600]"
                                  onChange={(e) => setWhatsappReplyDrafts((current) => ({ ...current, [selectedWhatsappConversation.id]: e.target.value }))}
                                  placeholder="Responder ao cliente por aqui"
                                  value={whatsappReplyDrafts[selectedWhatsappConversation.id] || ""}
                                />
                                <button
                                  className="rounded-lg border border-[#b6db49] bg-[#d8ff1f] px-3 py-2 text-[13px] font-semibold text-[#17200f] hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
                                  disabled={whatsappSendingId === selectedWhatsappConversation.id || selectedWhatsappConversation.origem !== "Evolution"}
                                  onClick={() => sendWhatsappReply(selectedWhatsappConversation)}
                                  type="button"
                                >
                                  {whatsappSendingId === selectedWhatsappConversation.id ? "Enviando..." : "Enviar resposta no CRM"}
                                </button>
                              </div>

                              <div className="mt-3 rounded-lg border border-[#d7dece] bg-[#fafbf8] p-3">
                                <div className="mb-2 flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6f8c1a]">
                                  <span>Anexar no cadastro</span>
                                  <IconPaperclip className="h-3.5 w-3.5" />
                                </div>
                                <input
                                  className="block w-full rounded border border-[#cdd7c2] bg-white px-2 py-1 text-[11px] text-[#17200f]"
                                  onChange={(e) => setKanbanFiles((current) => ({ ...current, [selectedWhatsappConversation.id]: e.target.files?.[0] || null }))}
                                  type="file"
                                />
                                <button
                                  className="mt-2 inline-flex w-full items-center justify-center gap-1 rounded-lg border border-[#b6db49] bg-[#eefbd1] px-2.5 py-1.5 text-[11px] font-semibold text-[#3d5c12] hover:bg-[#e4f7b5] disabled:cursor-not-allowed disabled:opacity-60"
                                  disabled={kanbanUploadingId === selectedWhatsappConversation.id}
                                  onClick={() => void uploadKanbanDocument(selectedWhatsappConversation)}
                                  type="button"
                                >
                                  <IconPaperclip className="h-3 w-3" />
                                  {kanbanUploadingId === selectedWhatsappConversation.id ? "Guardando..." : "Guardar arquivo no cliente"}
                                </button>
                              </div>

                              <div className="mt-3 grid gap-2">
                                <div className="rounded-lg border border-[#d7dece] bg-[#fafbf8] p-3">
                                  <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6f8c1a]">Dossie da conversa</div>
                                  <div className="mt-2 grid grid-cols-3 gap-2 text-center text-[11px] text-[#66715b]">
                                    <div className="rounded-lg border border-[#edf1e8] bg-white p-2"><strong className="block text-[16px] text-[#17200f]">{selectedWhatsappMessages.length}</strong>mensagens</div>
                                    <div className="rounded-lg border border-[#edf1e8] bg-white p-2"><strong className="block text-[16px] text-[#17200f]">{selectedWhatsappAttachments.length}</strong>arquivos</div>
                                    <div className="rounded-lg border border-[#edf1e8] bg-white p-2"><strong className="block text-[16px] text-[#17200f]">{selectedWhatsappInternalNotes.length}</strong>notas</div>
                                  </div>
                                  {selectedWhatsappAttachments.length ? (
                                    <div className="mt-2 space-y-1 text-[11px] text-[#637053]">
                                      {selectedWhatsappAttachments.slice(-4).map((attachment, index) => (
                                        <div key={`whatsapp-panel-file-${attachment.messageId}-${index}`} className="rounded-md border border-[#edf1e8] bg-white px-2 py-1">
                                          <div className="font-semibold text-[#17200f]">{attachment.tipo || "arquivo"}: {whatsappAttachmentName(attachment)}</div>
                                          <div className="mt-1 flex items-center justify-between gap-2">
                                            <span>{attachment.arquivoGuardado ? "guardado no CRM" : "registrado na conversa"}</span>
                                            {whatsappAttachmentHref(attachment) ? (
                                              <a className="rounded border border-[#b6db49] bg-[#eefbd1] px-2 py-0.5 font-semibold text-[#3d5c12] hover:bg-[#e4f7b5]" href={whatsappAttachmentHref(attachment)} rel="noreferrer" target="_blank">
                                                Abrir
                                              </a>
                                            ) : (
                                              <span className="text-[#87917c]">sem link</span>
                                            )}
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  ) : null}
                                </div>

                                <div className="flex flex-wrap gap-2">
                                  <button className={slimBtn} onClick={() => moveWhatsappConversation(selectedWhatsappConversation.id, "em_atendimento")} type="button">Atender</button>
                                  <button className={slimBtn} onClick={() => moveWhatsappConversation(selectedWhatsappConversation.id, "aguardando_cliente")} type="button">Aguardar</button>
                                  <button className={slimBtn} onClick={() => moveWhatsappConversation(selectedWhatsappConversation.id, "proposta")} type="button">Proposta</button>
                                  <button className={slimBtn} onClick={() => moveWhatsappConversation(selectedWhatsappConversation.id, "fechado")} type="button">Fechar</button>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="flex h-full min-h-[260px] items-center justify-center rounded-lg border border-dashed border-[#cbd5c0] bg-[#fafbf8] p-5 text-center text-[13px] text-[#637053]">
                              <div><strong className="block text-[#17200f]">1. Escolha um cliente</strong><span className="mt-1 block">Clique em Abrir conversa no card.</span></div>
                            </div>
                          )}
                        </aside>

                        <div className="min-w-0 overflow-hidden xl:order-1">
                          <div className="mb-2 rounded-lg border border-[#d7dece] bg-white px-3 py-2 text-[12px] text-[#526044]"><strong className="text-[#17200f]">Como atender:</strong> 1. Abra o card &nbsp; 2. Assuma o atendimento &nbsp; 3. Responda no painel ao lado</div>
                          <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
                            {WHATSAPP_STAGES.map((column) => {
                              const cards = visibleWhatsappConversations.filter((item) => item.stage === column.key);
                              return (
                                <div key={`whatsapp-kanban-${column.key}`} className="min-w-0 min-h-[430px] rounded-lg border bg-[#eef2e9] p-1.5" style={{ borderColor: column.accent }}>
                                  <div className="mb-1.5 rounded-md px-2.5 py-2" style={{ backgroundColor: column.accent }}>
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                          <div className="break-words text-[11px] font-semibold uppercase leading-tight text-[#17200f]">{column.title}</div>
                                        <div className="text-[11px] text-[#273018]">{column.hint}</div>
                                      </div>
                                      <div className="rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-semibold text-[#17200f]">{cards.length}</div>
                                    </div>
                                  </div>

                                  <div className="space-y-2">
                                    {cards.length === 0 ? (
                                      <div className="rounded-lg border border-dashed border-[#cbd5c0] bg-white/70 p-3 text-[12px] text-[#738065]">
                                        Sem conversas nesta etapa.
                                      </div>
                                    ) : null}

                                    {cards.map((conversation) => {
                                      const selected = selectedWhatsappConversation?.id === conversation.id;
                                      const preview =
                                        [...(conversation.mensagens || [])].reverse().find((message) => message.direcao !== "internal")?.texto ||
                                        conversation.ultimaMensagem ||
                                        "[mensagem recebida sem texto]";
                                      return (
                                        <div
                                          id={`whatsapp-card-${conversation.id}`}
                                          key={`whatsapp-conversation-${conversation.id}`}
                                          className={`cursor-pointer rounded-lg border bg-white p-1.5 shadow-[0_4px_10px_rgba(23,32,15,0.06)] transition hover:border-[#b6db49] ${
                                            selected ? "border-[#d8ff1f] ring-2 ring-[#d8ff1f]/45" : "border-[#d6dfcd]"
                                          }`}
                                          onClick={() => selectWhatsappConversationForService(conversation.id)}
                                          onKeyDown={(event) => {
                                            if (event.key === "Enter" || event.key === " ") {
                                              selectWhatsappConversationForService(conversation.id);
                                            }
                                          }}
                                          role="button"
                                          tabIndex={0}
                                        >
                                          <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                              <div className="truncate text-[12px] font-semibold text-[#17200f]">{conversation.cliente}</div>
                                              <div className="truncate text-[10px] text-[#66715b]">{conversation.telefone}</div>
                                            </div>
                                            {conversation.naoLidas ? (
                                              <div className="rounded-full bg-[#d8ff1f] px-2 py-0.5 text-[11px] font-semibold text-[#17200f]">{conversation.naoLidas}</div>
                                            ) : null}
                                          </div>

                                          <div className="mt-1 line-clamp-1 rounded-md bg-[#f5f7f1] px-1.5 py-1 text-[10px] text-[#243018]">
                                            {preview}
                                          </div>

                                          <div className="mt-1 flex items-center justify-between gap-1">
                                            <span className={`truncate rounded-full border px-1.5 py-0.5 text-[9px] font-semibold ${whatsappBotClass(conversation)}`}>
                                              {whatsappBotLabel(conversation)}
                                            </span>
                                            <span className="shrink-0 text-[9px] text-[#75836b]">{formatShortDateTime(conversation.ultimaMensagemEm)}</span>
                                          </div>

                                          <div className="mt-1 truncate border-t border-[#edf1e8] pt-1 text-[9px] font-semibold text-[#526044]">
                                            {conversation.vendedor || "Sem responsável"}
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            ) : null}

            {view === "agenda" ? (
              <section className="space-y-2">
                <div className={sectionBar}>
                  Calendario
                </div>

                <div className={`${shellPanel} p-3`}>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <button className={slimBtn} onClick={() => changeAgendaPeriod(-1)} type="button">◀</button>
                      <button className={slimBtn} onClick={() => changeAgendaPeriod(1)} type="button">▶</button>
                      <button className={slimBtn} onClick={goTodayAgenda} type="button">Hoje</button>
                      <input
                        className="h-7 rounded border border-[#cdd7c2] bg-white px-2 text-xs text-[#17200f]"
                        onChange={(e) => setAgendaDate(e.target.value)}
                        type="date"
                        value={agendaDate}
                      />
                    </div>
                    <div className="text-base font-semibold text-[#17200f]">{agendaTitle}</div>
                    <div className="inline-flex rounded-xl border border-[#d7dece] bg-[#f7f8f3] p-0.5">
                      {[
                        { key: "month", label: "Mês" },
                        { key: "week", label: "Semana" },
                        { key: "day", label: "Dia" },
                        { key: "list", label: "Lista" },
                      ].map((opt) => (
                        <button
                          key={opt.key}
                          className={`rounded px-2 py-0.5 text-xs font-semibold ${
                            agendaView === opt.key ? "bg-[#eefbd1] text-[#6f8c1a]" : "text-[#66715b]"
                          }`}
                          onClick={() => setAgendaView(opt.key as AgendaView)}
                          type="button"
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-2 xl:grid-cols-[340px_1fr]">
                    <form className="space-y-1 rounded-[22px] border border-[#d7dece] bg-[#f7f8f3] p-3" onSubmit={createAppointment}>
                      <div className="text-sm font-semibold text-[#17200f]">Novo agendamento</div>
                      <input className={denseInput} onChange={(e) => setAgendaClientName(e.target.value)} placeholder="Nome do cliente" value={agendaClientName} />
                      <input className={denseInput} onChange={(e) => setAgendaClientCpf(e.target.value)} placeholder="CPF" value={agendaClientCpf} />
                      <input className={denseInput} onChange={(e) => setAgendaClientPhone(e.target.value)} placeholder="Telefone" value={agendaClientPhone} />
                      <input className={denseInput} onChange={(e) => setAgendaSubject(e.target.value)} placeholder="Assunto do contato" value={agendaSubject} />
                      <textarea
                        className="min-h-[68px] w-full rounded-lg border border-[#cdd7c2] bg-white px-3 py-2 text-[12px] text-[#17200f] outline-none placeholder:text-[#87917c] focus:border-[#a7d600]"
                        onChange={(e) => setAgendaNotes(e.target.value)}
                        placeholder="Observações do atendimento"
                        value={agendaNotes}
                      />
                      <div className="grid grid-cols-2 gap-1">
                        <input className="h-9 rounded-lg border border-[#cdd7c2] bg-white px-3 text-xs text-[#17200f] outline-none focus:border-[#a7d600]" onChange={(e) => setAgendaContactDate(e.target.value)} type="date" value={agendaContactDate} />
                        <input className="h-9 rounded-lg border border-[#cdd7c2] bg-white px-3 text-xs text-[#17200f] outline-none focus:border-[#a7d600]" onChange={(e) => setAgendaContactTime(e.target.value)} type="time" value={agendaContactTime} />
                      </div>
                      <button className={loginButton} type="submit">Agendar contato</button>
                    </form>

                    <div className="rounded-[22px] border border-[#d7dece] bg-[#f7f8f3] p-3">
                      <div className="mb-2 rounded-xl border border-[#cdd7c2] bg-[#eef2e9] px-3 py-2 text-[11px] text-[#6f8c1a]">
                        Dica: duplo clique no agendamento para dar baixa (concluir).
                      </div>
                      {agendaView === "list" ? (
                        <div className="space-y-1">
                          {agendaItems.length === 0 ? (
                            <div className="text-xs text-[#66715b]">Nenhum agendamento no período selecionado.</div>
                          ) : (
                            agendaItems.map((item) => (
                              <button
                                key={`agenda-list-${item.id}`}
                                className="w-full rounded-xl border border-[#d7dece] bg-white px-3 py-2 text-left text-xs text-[#17200f] hover:bg-[#f0f4eb]"
                                onClick={() => void openClientFromAppointment(item)}
                                onDoubleClick={() => void completeAppointment(item)}
                                type="button"
                              >
                                <div className="font-semibold text-[#17200f]">
                                  {new Date(item.scheduled_for).toLocaleString("pt-BR")} - {item.client_name}
                                </div>
                                <div className="text-[#66715b]">
                                  {item.subject} | {item.phone || "sem telefone"} | vendedor: {item.created_by}
                                </div>
                              </button>
                            ))
                          )}
                        </div>
                      ) : null}

                      {agendaView === "week" ? (
                        <div className="grid grid-cols-7 gap-1">
                          {agendaWeekDates.map((day) => {
                            const key = toDateInputValue(day);
                            const items = agendaByDay[key] || [];
                            return (
                              <div key={`agenda-week-${key}`} className="min-h-[220px] rounded-[18px] border border-[#d7dece] bg-white p-2">
                                <div className="mb-1 border-b border-[#d7dece] pb-1 text-center text-xs font-semibold">
                                  {day.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" })}
                                </div>
                                <div className="space-y-1">
                                  {items.map((item) => (
                                    <button
                                      key={`agenda-week-item-${item.id}`}
                                    className="w-full rounded-xl border border-[#cdd7c2] bg-[#eef2e9] px-2 py-1 text-left text-[10px] text-[#17200f] hover:bg-[#eef2e9]"
                                    onClick={() => void openClientFromAppointment(item)}
                                    onDoubleClick={() => void completeAppointment(item)}
                                    type="button"
                                  >
                                      <div className="font-semibold">{new Date(item.scheduled_for).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} - {item.client_name}</div>
                                      <div>{item.subject}</div>
                                      <div className="text-[#66715b]">vend: {item.created_by}</div>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : null}

                      {agendaView === "day" ? (
                        <div className="space-y-1">
                          {(agendaByDay[agendaDate] || []).length === 0 ? (
                            <div className="text-xs text-[#66715b]">Sem contatos agendados para este dia.</div>
                          ) : (
                            (agendaByDay[agendaDate] || []).map((item) => (
                              <button
                                key={`agenda-day-${item.id}`}
                                className="w-full rounded-xl border border-[#d7dece] bg-white px-3 py-2 text-left text-xs text-[#17200f] hover:bg-[#f0f4eb]"
                                onClick={() => void openClientFromAppointment(item)}
                                onDoubleClick={() => void completeAppointment(item)}
                                type="button"
                              >
                                <div className="font-semibold">{new Date(item.scheduled_for).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} - {item.client_name}</div>
                                <div>{item.subject}</div>
                                <div className="text-[#66715b]">{item.phone || "sem telefone"} | vendedor: {item.created_by}</div>
                              </button>
                            ))
                          )}
                        </div>
                      ) : null}

                      {agendaView === "month" ? (
                        <div
                          className="grid grid-cols-7 gap-1"
                        >
                          {(() => {
                            const first = new Date(safeAgendaRef.getFullYear(), safeAgendaRef.getMonth(), 1);
                            const start = new Date(first);
                            const fd = start.getDay();
                            const shift = fd === 0 ? -6 : 1 - fd;
                            start.setDate(start.getDate() + shift);
                            return Array.from({ length: 42 }, (_, idx) => {
                              const cell = new Date(start);
                              cell.setDate(start.getDate() + idx);
                              const key = toDateInputValue(cell);
                              const items = agendaByDay[key] || [];
                              const inMonth = cell.getMonth() === safeAgendaRef.getMonth();
                              return (
                                <div key={`agenda-month-${key}`} className={`min-h-[96px] rounded-[18px] border p-2 ${inMonth ? "border-[#d7dece] bg-white" : "border-[#d7dece] bg-[#edf1e8] text-[#55604d]"}`}>
                                  <div className="text-[10px] font-semibold">{cell.getDate()}</div>
                                  <div className="space-y-1">
                                    {items.slice(0, 3).map((item) => (
                                      <button
                                        key={`agenda-m-item-${item.id}`}
                                        className="w-full truncate rounded-xl border border-[#cdd7c2] bg-[#eef2e9] px-2 py-1 text-left text-[10px] text-[#17200f] hover:bg-[#eef2e9]"
                                        onClick={() => void openClientFromAppointment(item)}
                                        onDoubleClick={() => void completeAppointment(item)}
                                        title={`${item.client_name} - ${item.subject}`}
                                        type="button"
                                      >
                                        {new Date(item.scheduled_for).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} {item.client_name}
                                      </button>
                                    ))}
                                    {items.length > 3 ? <div className="text-[10px] text-[#66715b]">+{items.length - 3} itens</div> : null}
                                  </div>
                                </div>
                              );
                            });
                          })()}
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              </section>
            ) : null}

            {view === "campanhas" ? (
              <section className="space-y-2">
                <div className={sectionBar}>
                  Campanhas
                </div>

                <div className="grid gap-2 xl:grid-cols-[370px_1fr]">
                  <div className={`${shellPanel} space-y-2 p-3`}>
                    <form className="space-y-2" onSubmit={saveCampaign}>
                      <div className="text-sm font-semibold text-[#17200f]">Dados da campanha</div>
                      <div>
                        <label className="mb-0.5 block text-[12px]">Nome da campanha</label>
                        <input className={denseInput} onChange={(e) => setCampaignName(e.target.value)} value={campaignName} />
                      </div>
                      <div>
                        <label className="mb-0.5 block text-[12px]">Descrição</label>
                        <textarea
                          className="min-h-[60px] w-full rounded-lg border border-[#cdd7c2] bg-white px-3 py-2 text-[12px] text-[#17200f] outline-none focus:border-[#a7d600]"
                          onChange={(e) => setCampaignDesc(e.target.value)}
                          value={campaignDesc}
                        />
                      </div>
                      <div>
                        <label className="mb-0.5 block text-[12px]">Distribuição</label>
                        <select className={denseInput} onChange={(e) => setCampaignMode(e.target.value as "sequencial" | "round_robin")} value={campaignMode}>
                          <option value="sequencial">Sequencial</option>
                          <option value="round_robin">Round Robin</option>
                        </select>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button className={loginButton} type="submit">Salvar campanha</button>
                        <button
                          className={slimBtn}
                          onClick={() => {
                            setSelectedCampaignId(0);
                            setCampaignName("");
                            setCampaignDesc("");
                            setCampaignMode("sequencial");
                          }}
                          type="button"
                        >
                          Nova
                        </button>
                      </div>
                    </form>

                    <div className={`${surfacePanel} p-3`}>
                      <div className="mb-1 text-xs font-semibold text-[#17200f]">Ações operacionais</div>
                      <div className="flex flex-wrap gap-2">
                        <button className={slimBtn} onClick={() => void changeCampaignStatus("ativa")} type="button">Iniciar</button>
                        <button className={slimBtn} onClick={() => void changeCampaignStatus("pausada")} type="button">Pausar</button>
                        <button className={slimBtn} onClick={() => void changeCampaignStatus("encerrada")} type="button">Encerrar</button>
                        <button className={slimBtn} onClick={() => void runRoundRobinAssignment()} type="button">Distribuir carteira</button>
                        <button className={loginButton} onClick={() => void openNextLeadFromCampaign()} type="button">Próximo cliente</button>
                      </div>
                    </div>

                    <form className={`${surfacePanel} p-3`} onSubmit={addLeadToCampaign}>
                      <div className="mb-1 text-xs font-semibold text-[#17200f]">Adicionar lead na campanha</div>
                      <div className="grid gap-1">
                        <input className={denseInput} onChange={(e) => setNewLeadNome(e.target.value)} placeholder="Nome" value={newLeadNome} />
                        <input className={denseInput} onChange={(e) => setNewLeadCpf(e.target.value)} placeholder="CPF" value={newLeadCpf} />
                        <input className={denseInput} onChange={(e) => setNewLeadTelefone(e.target.value)} placeholder="Telefone" value={newLeadTelefone} />
                        <input className={denseInput} min={0} onChange={(e) => setNewLeadPriority(e.target.value)} placeholder="Prioridade" type="number" value={newLeadPriority} />
                      </div>
                      <div className="mt-2">
                        <button className={loginButton} type="submit">Incluir lead</button>
                      </div>
                    </form>
                  </div>

                  <div className={`${shellPanel} space-y-2 p-3`}>
                    <div className="text-sm font-semibold text-[#17200f]">Campanhas cadastradas</div>
                    {campaigns.length === 0 ? (
                      <div className="text-xs text-slate-500">Nenhuma campanha cadastrada ainda.</div>
                    ) : (
                      <div className="grid gap-2 md:grid-cols-2">
                        {campaigns.map((campaign) => (
                          <button
                            key={`campaign-card-${campaign.id}`}
                            className={`rounded border px-2 py-2 text-left text-xs ${
                              selectedCampaignId === campaign.id ? "border-[#b6db49] bg-[#eefbd1]" : "border-[#d7dece] bg-white hover:bg-[#f0f4eb]"
                            }`}
                            onClick={() => selectCampaign(campaign)}
                            type="button"
                          >
                            <div className="font-semibold text-[#17200f]">{campaign.nome}</div>
                            <div className="text-[#66715b]">{campaign.status} | {campaign.modo_distribuicao}</div>
                            <div className="text-[#66715b]">
                              leads: {campaign.total_leads || 0} | novos: {campaign.novos || 0} | retorno: {campaign.retorno_agendado || 0}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="mt-2 rounded-[22px] border border-[#d8e3ef] bg-[linear-gradient(180deg,#fcfeff_0%,#f3f8ff_100%)] p-3 shadow-[0_10px_28px_rgba(15,23,42,0.05)]">
                      <div className="mb-1 flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-[#17200f]">Carteira da campanha</span>
                        <input
                          className="h-9 rounded-xl border border-[#cdd7c2] bg-white px-3 text-[11px] text-[#17200f] outline-none focus:border-[#a7d600]"
                          onChange={(e) => setCampaignLeadFilter(e.target.value)}
                          placeholder="buscar por nome/cpf/telefone"
                          value={campaignLeadFilter}
                        />
                        <select className="h-9 rounded-xl border border-[#cdd7c2] bg-white px-3 text-[11px] text-[#17200f] outline-none focus:border-[#a7d600]" onChange={(e) => setCampaignLeadEstado(e.target.value)} value={campaignLeadEstado}>
                          <option value="">todos</option>
                          <option value="novo">novo</option>
                          <option value="em_atendimento">em atendimento</option>
                          <option value="retorno_agendado">retorno agendado</option>
                          <option value="concluido">concluido</option>
                          <option value="descartado">descartado</option>
                        </select>
                        {selectedCampaignId ? <button className={slimBtn} onClick={() => void loadCampaignLeads(selectedCampaignId)} type="button">Atualizar</button> : null}
                      </div>
                      <div className="max-h-[360px] overflow-auto rounded-[18px] border border-[#d7dece] bg-white">
                        {campaignLeads.length === 0 ? (
                          <div className="px-2 py-2 text-[11px] text-slate-500">Sem leads para mostrar.</div>
                        ) : (
                          campaignLeads.map((lead) => (
                            <button
                              key={`lead-row-${lead.id}`}
                              className="grid w-full grid-cols-[1fr_110px_130px_120px] gap-2 border-b border-[#d7dece] px-2 py-1 text-left text-[11px] last:border-b-0 hover:bg-slate-50"
                              onClick={async () => {
                                setActiveCampaignId(lead.campaign_id);
                                setActiveCampaignName(campaigns.find((c) => c.id === lead.campaign_id)?.nome || "");
                                setActiveCampaignLeadId(lead.id);
                                setTelemarketingCampaignName(campaigns.find((c) => c.id === lead.campaign_id)?.nome || "Campanha principal");
                                if ((lead.cpf || "").trim()) {
                                  await runSidebarSearch(String(lead.cpf));
                                } else if ((lead.nome || "").trim()) {
                                  await runSidebarSearch(String(lead.nome));
                                }
                                setView("clientes");
                                setStatus(`Lead aberto da campanha: ${lead.nome}`);
                              }}
                              type="button"
                            >
                              <span>{lead.nome}<br />{lead.cpf || "-"}</span>
                              <span>{lead.telefone || "-"}</span>
                              <span>{lead.estado}<br />{lead.assigned_username || "sem vendedor"}</span>
                              <span>{lead.next_contact_at ? new Date(lead.next_contact_at).toLocaleString("pt-BR") : "-"}</span>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            ) : null}

            {view === "usuarios" ? (
              <section className="space-y-2">
                <div className="rounded-lg border border-[#d7dece] bg-white px-4 py-3 text-lg font-semibold text-[#17200f] shadow-[0_10px_26px_rgba(23,32,15,0.06)]">
                  Administracao de Usuarios
                </div>
                {!isAdminUser ? (
                  <div className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                    Somente administrador pode criar usuarios.
                  </div>
                ) : (
                  <div className="grid gap-2 lg:grid-cols-[360px_1fr]">
                    <form className="space-y-2 rounded border border-[#d7dece] bg-[#f7f8f3] p-3" onSubmit={createUser}>
                      <div className="text-sm font-semibold text-slate-700">Novo usuario</div>
                      <div>
                        <label className="mb-0.5 block text-[12px]">Usuario</label>
                        <input className={denseInput} onChange={(e) => setNewUsername(e.target.value)} value={newUsername} />
                      </div>
                      <div>
                        <label className="mb-0.5 block text-[12px]">Senha</label>
                        <input className={denseInput} onChange={(e) => setNewPassword(e.target.value)} type="password" value={newPassword} />
                      </div>
                      <div>
                        <label className="mb-0.5 block text-[12px]">Perfil</label>
                        <select className={denseInput} onChange={(e) => setNewRole(e.target.value as "administrador" | "gerente" | "operador" | "vendedor")} value={newRole}>
                          <option value="administrador">administrador</option>
                          <option value="gerente">gerente</option>
                          <option value="operador">operador</option>
                          <option value="vendedor">vendedor</option>
                        </select>
                      </div>
                      <div className="flex gap-2">
                        <button className={loginButton} type="submit">Criar usuario</button>
                        <button className={slimBtn} onClick={() => void loadUsers()} type="button">Atualizar lista</button>
                      </div>
                    </form>
                    <div className="rounded border border-[#d7dece] bg-white p-3">
                      <div className="mb-2 text-sm font-semibold text-slate-700">Usuarios cadastrados</div>
                      {usersList.length === 0 ? (
                        <div className="text-xs text-slate-500">Nenhum usuario encontrado.</div>
                      ) : (
                        <div className="overflow-auto rounded border border-slate-200">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-[#eef4e9] text-slate-700">
                              <tr>
                                <th className="px-2 py-1">ID</th>
                                <th className="px-2 py-1">Usuario</th>
                                <th className="px-2 py-1">Perfil</th>
                                <th className="px-2 py-1">Criado em</th>
                                <th className="px-2 py-1">Acesso</th>
                              </tr>
                            </thead>
                            <tbody>
                              {usersList.map((u) => (
                                <tr key={`user-row-${u.id}`} className="border-t border-[#d7dece]">
                                  <td className="px-2 py-1">{u.id}</td>
                                  <td className="px-2 py-1">{u.username}</td>
                                  <td className="px-2 py-1">{u.role}</td>
                                  <td className="px-2 py-1">{new Date(u.created_at).toLocaleString("pt-BR")}</td>
                                  <td className="px-2 py-1">
                                    <button className={slimBtn} onClick={() => void loadPermissionsForUser(u)} type="button">
                                      Permissoes
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {selectedPermissionUser ? (
                        <div className="mt-3 rounded border border-slate-200 bg-[#f8faf6] p-3">
                          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <div className="text-sm font-semibold text-slate-700">Acessos de {selectedPermissionUser.username}</div>
                              <div className="text-xs text-slate-500">Marque os modulos que devem aparecer no dashboard deste usuario.</div>
                            </div>
                            <button className={loginButton} onClick={() => void saveSelectedUserPermissions()} type="button">
                              Salvar permissoes
                            </button>
                          </div>

                          {selectedUserPermissions.length === 0 ? (
                            <div className="text-xs text-slate-500">Carregando permissoes...</div>
                          ) : (
                            <div className="grid gap-2 md:grid-cols-2">
                              {selectedUserPermissions.map((permission) => (
                                <label
                                  key={`permission-${permission.key}`}
                                  className="flex items-start gap-2 rounded border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"
                                >
                                  <input
                                    checked={permission.can_view}
                                    className="mt-1"
                                    onChange={(e) => updateSelectedPermission(permission.key, "can_view", e.target.checked)}
                                    type="checkbox"
                                  />
                                  <span>
                                    <span className="block font-semibold">{permission.name}</span>
                                    <span className="block text-slate-500">{permission.description || "Modulo do CRM"}</span>
                                  </span>
                                </label>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : null}
                    </div>
                  </div>
                )}
              </section>
            ) : null}

            {view === "statusTelemarketing" ? (
              <section className="space-y-2">
                <div className="rounded-lg border border-[#d7dece] bg-white px-4 py-3 text-lg font-semibold text-[#17200f] shadow-[0_10px_26px_rgba(23,32,15,0.06)]">
                  Cadastro Status Telemarketing
                </div>

                <div className="grid gap-2 xl:grid-cols-[1fr_460px]">
                  <form className="rounded border border-[#d7dece] bg-[#f7f8f3] p-3" onSubmit={saveTelemarketingStatus}>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <div className="text-sm font-semibold text-slate-700">
                        {telemarketingEditingId ? `Editando status #${telemarketingEditingId}` : "Novo status"}
                      </div>
                      <div className="flex gap-2">
                        <button className={slimBtn} onClick={startNewTelemarketingStatus} type="button">Novo</button>
                        <button className={loginButton} type="submit">{telemarketingEditingId ? "Salvar alterações" : "Cadastrar novo status"}</button>
                      </div>
                    </div>

                    <div className="grid gap-2 md:grid-cols-3">
                      <div className="md:col-span-2">
                        <label className="mb-0.5 block text-[12px]">Descrição</label>
                        <input className={denseInput} onChange={(e) => updateTelemarketingField("descricao", e.target.value)} value={telemarketingForm.descricao} />
                      </div>
                      <div>
                        <label className="mb-0.5 block text-[12px]">Restrito ao Grupo</label>
                        <input className={denseInput} onChange={(e) => updateTelemarketingField("restrito_grupo", e.target.value)} value={telemarketingForm.restrito_grupo} />
                      </div>
                    </div>

                    <div className="mt-2 grid gap-2 md:grid-cols-3">
                      <div className="md:col-span-2">
                        <label className="mb-0.5 block text-[12px]">Orientação</label>
                        <input className={denseInput} onChange={(e) => updateTelemarketingField("orientacao", e.target.value)} value={telemarketingForm.orientacao} />
                      </div>
                      <div className="grid grid-cols-[1fr_auto] gap-2">
                        <div>
                          <label className="mb-0.5 block text-[12px]">Cor</label>
                          <input className={denseInput} onChange={(e) => updateTelemarketingField("cor", e.target.value)} value={telemarketingForm.cor} />
                        </div>
                        <div className="flex items-end">
                          <input className="h-7 w-10 rounded border border-slate-400 bg-white p-1" onChange={(e) => updateTelemarketingField("cor", e.target.value)} type="color" value={telemarketingForm.cor || "#d9eac3"} />
                        </div>
                      </div>
                    </div>

                    <div className="mt-2 grid gap-2 md:grid-cols-3">
                      <label className="inline-flex items-center gap-1 text-[12px]"><input checked={telemarketingForm.ativo} onChange={(e) => updateTelemarketingField("ativo", e.target.checked)} type="checkbox" />Ativo</label>
                      <label className="inline-flex items-center gap-1 text-[12px]"><input checked={telemarketingForm.destacar} onChange={(e) => updateTelemarketingField("destacar", e.target.checked)} type="checkbox" />Destacar</label>
                      <label className="inline-flex items-center gap-1 text-[12px]"><input checked={telemarketingForm.operacao_efetivada} onChange={(e) => updateTelemarketingField("operacao_efetivada", e.target.checked)} type="checkbox" />Operação Efetivada</label>
                      <label className="inline-flex items-center gap-1 text-[12px]"><input checked={telemarketingForm.trocar_usuario} onChange={(e) => updateTelemarketingField("trocar_usuario", e.target.checked)} type="checkbox" />Trocar Usuário</label>
                      <label className="inline-flex items-center gap-1 text-[12px]"><input checked={telemarketingForm.nao_contactar_novamente} onChange={(e) => updateTelemarketingField("nao_contactar_novamente", e.target.checked)} type="checkbox" />Não Contactar Novamente</label>
                      <label className="inline-flex items-center gap-1 text-[12px]"><input checked={telemarketingForm.status_controle} onChange={(e) => updateTelemarketingField("status_controle", e.target.checked)} type="checkbox" />Status de Controle</label>
                      <label className="inline-flex items-center gap-1 text-[12px]"><input checked={telemarketingForm.confirmar_selecao} onChange={(e) => updateTelemarketingField("confirmar_selecao", e.target.checked)} type="checkbox" />Confirmar Seleção</label>
                      <label className="inline-flex items-center gap-1 text-[12px]"><input checked={telemarketingForm.dispensar_observacao} onChange={(e) => updateTelemarketingField("dispensar_observacao", e.target.checked)} type="checkbox" />Dispensar Observação</label>
                      <label className="inline-flex items-center gap-1 text-[12px]"><input checked={telemarketingForm.manter_em_outras_campanhas} onChange={(e) => updateTelemarketingField("manter_em_outras_campanhas", e.target.checked)} type="checkbox" />Manter em outras Campanhas</label>
                      <label className="inline-flex items-center gap-1 text-[12px]"><input checked={telemarketingForm.manter_outros_retornos} onChange={(e) => updateTelemarketingField("manter_outros_retornos", e.target.checked)} type="checkbox" />Manter outros Retornos</label>
                      <label className="inline-flex items-center gap-1 text-[12px]"><input checked={telemarketingForm.ligar_proximo_numero} onChange={(e) => updateTelemarketingField("ligar_proximo_numero", e.target.checked)} type="checkbox" />Ligar Próximo Número</label>
                      <label className="inline-flex items-center gap-1 text-[12px]"><input checked={telemarketingForm.retornar_ligacao} onChange={(e) => updateTelemarketingField("retornar_ligacao", e.target.checked)} type="checkbox" />Retornar Ligação</label>
                    </div>

                    <div className="mt-2 grid gap-2 md:grid-cols-3">
                      <div>
                        <label className="mb-0.5 block text-[12px]">Auto remover (dias)</label>
                        <input className={denseInput} min={0} onChange={(e) => updateTelemarketingField("auto_remover_dias", e.target.value)} type="number" value={telemarketingForm.auto_remover_dias} />
                      </div>
                      <div>
                        <label className="mb-0.5 block text-[12px]">Qualificação de Telefones</label>
                        <select className={denseInput} onChange={(e) => updateTelemarketingField("qualificacao_telefone", e.target.value as TelemarketingPhoneQualification)} value={telemarketingForm.qualificacao_telefone}>
                          <option value="ocupado">Ocupado</option>
                          <option value="caixa_postal">Caixa Postal</option>
                          <option value="nao_atende">Não Atende</option>
                          <option value="errado">Errado</option>
                          <option value="numero_incorreto">Número Incorreto</option>
                          <option value="obtido_contato">Obtido Contato</option>
                          <option value="nada">Nada</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-0.5 block text-[12px]">Ação ao aplicar</label>
                        <select className={denseInput} onChange={(e) => updateTelemarketingField("acao_fluxo", e.target.value as TelemarketingFlowAction)} value={telemarketingForm.acao_fluxo}>
                          <option value="agendar_retorno">Abrir calendário e agendar retorno</option>
                          <option value="retornar_campanha">Voltar para campanha original</option>
                          <option value="somente_chama">Só chama (volta rodar campanha)</option>
                        </select>
                      </div>
                    </div>

                    <div className="mt-2">
                      <label className="mb-0.5 block text-[12px]">+ Executar ao Tabular</label>
                      <input className={denseInput} onChange={(e) => updateTelemarketingField("executar_ao_tabular", e.target.value)} value={telemarketingForm.executar_ao_tabular} />
                    </div>
                  </form>

                  <div className="rounded border border-[#d7dece] bg-white p-3">
                    <div className="mb-2 text-sm font-semibold text-slate-700">Status cadastrados</div>
                    <div className="max-h-[600px] overflow-auto rounded border border-slate-200">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#eef4e9] text-slate-700">
                          <tr>
                            <th className="px-2 py-1">ID</th>
                            <th className="px-2 py-1">Descrição</th>
                            <th className="px-2 py-1">Ação</th>
                            <th className="px-2 py-1">Ativo</th>
                            <th className="px-2 py-1">Editar</th>
                          </tr>
                        </thead>
                        <tbody>
                          {telemarketingStatuses.map((item) => (
                            <tr key={`tmk-row-${item.id}`} className="border-t border-[#d7dece]">
                              <td className="px-2 py-1">{item.id}</td>
                              <td className="px-2 py-1">
                                <span className="inline-flex items-center gap-1">
                                  <span className="inline-block h-3 w-3 rounded-sm border border-slate-300" style={{ backgroundColor: item.cor || "#d9eac3" }} />
                                  {item.descricao}
                                </span>
                              </td>
                              <td className="px-2 py-1">{item.acao_fluxo}</td>
                              <td className="px-2 py-1">{item.ativo ? "sim" : "não"}</td>
                              <td className="px-2 py-1">
                                <button className={slimBtn} onClick={() => editTelemarketingStatus(item)} type="button">editar</button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </section>
            ) : null}

            {view === "clientes" && !searchResult ? (
              <section className="rounded border border-[#d7dece] bg-[#f7f8f3] p-3 text-sm text-slate-700">
                Digite o CPF no campo de busca lateral para abrir o cadastro do cliente.
              </section>
            ) : null}

            {showMissingCpfRegister ? (
              <section className="mt-3 rounded border border-[#d7dece] bg-[#f7f8f3] p-3">
                <div className="mb-2 flex flex-wrap gap-2 text-xs font-semibold">
                  <span className="rounded border border-[#7c995f] bg-[#eef4e9] px-2 py-1">Dados Cadastrais</span>
                  <span className="rounded border border-slate-300 bg-white px-2 py-1">Informacoes</span>
                  <span className="rounded border border-slate-300 bg-white px-2 py-1">Simular</span>
                  <span className="rounded border border-slate-300 bg-white px-2 py-1">Monitores</span>
                </div>
                <div className="mb-2 rounded border border-amber-200 bg-amber-50 px-2 py-1 text-xs text-amber-900">
                  CPF nao encontrado. Complete os dados abaixo para cadastrar o cliente.
                </div>

                <form onSubmit={createClient} className="space-y-2">
                  <div className="grid gap-2 md:grid-cols-3">
                    <div className="md:col-span-2">
                      <label className="mb-0.5 block text-[12px]">Nome</label>
                      <input className={denseInput} value={name} onChange={(e) => setName(e.target.value)} />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="mb-0.5 block text-[12px]">Telefones</label>
                        <button className={slimBtn} type="button" onClick={addPhoneField}>+ telefone</button>
                      </div>
                      {phones.map((phone, idx) => {
                        const hasPhone = phone.replace(/\D/g, "").length > 0;
                        return (
                          <div key={`missing-cpf-phone-${idx}`} className="grid grid-cols-[1fr_auto_auto] gap-1">
                            <input
                              className={denseInput}
                              value={phone}
                              onChange={(e) => updatePhone(idx, e.target.value)}
                              placeholder={idx === 0 ? "(DDD) celular principal" : `telefone ${idx + 1}`}
                            />
                            <button
                              className={`inline-flex items-center justify-center rounded border px-2 ${
                                hasPhone
                                  ? "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                                  : "border-slate-300 bg-slate-100 text-slate-400"
                              }`}
                              disabled={!hasPhone}
                              onClick={() => void triggerCall(phone, "cadastro_sem_cpf")}
                              title="Ligar para este numero"
                              type="button"
                            >
                              <IconPhone className="h-3.5 w-3.5" />
                            </button>
                            {hasPhone ? (
                              <button
                                className="inline-flex items-center rounded border border-[#6aa84f] bg-[#eaf6e4] px-2 text-[11px] font-semibold text-[#1f6b1f] hover:bg-[#dff2d6]"
                                onClick={() => void openWhatsappKanbanForClient(phone, name || "Cliente WhatsApp")}
                                type="button"
                              >
                                WhatsApp
                              </button>
                            ) : (
                              <span className="inline-flex items-center rounded border border-slate-300 bg-slate-100 px-2 text-[11px] text-slate-400">
                                WhatsApp
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid gap-2 md:grid-cols-4">
                    <div>
                      <label className="mb-0.5 block text-[12px]">CPF</label>
                      <input className={denseInput} value={cpf} onChange={(e) => setCpf(e.target.value)} />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[12px]">Nascimento</label>
                      <input className={denseInput} />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[12px]">RG</label>
                      <input className={denseInput} />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[12px]">Naturalidade</label>
                      <input className={denseInput} />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button className={loginButton} type="submit">Registrar</button>
                    <button className={slimBtn} type="button" onClick={runSearchDirect}>Buscar</button>
                    {clientId ? <span className="self-center text-xs">ID: {clientId}</span> : null}
                  </div>
                </form>
              </section>
            ) : null}

            {view === "auditoria" ? (
              <section className="rounded border border-slate-300 bg-white p-3">
                <div className="mb-2 flex gap-2">
                  <button className={loginButton} onClick={loadAudit}>Carregar Auditoria</button>
                </div>
                <pre className="max-h-[480px] overflow-auto rounded border border-slate-200 bg-slate-50 p-2 text-[11px]">
                  {audit.length ? JSON.stringify(audit.slice(0, 80), null, 2) : "Sem dados ainda"}
                </pre>
              </section>
            ) : null}

            {searchResult && hasClientResult ? (
              <section className="mt-3 rounded border border-[#d7dece] bg-[#f7f8f3] p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="text-center text-[27px] font-semibold text-[#1f2a13]">
                    Cadastro Cliente{" "}
                    <span className="text-xs font-normal">
                      codigo {selectedClient?.id || "-"} cpf: {selectedClient?.cpf || searchResult.query}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button className={slimBtn} onClick={() => setShowClientScheduler((v) => !v)} type="button">
                      {showClientScheduler ? "Fechar agenda" : "Agendar"}
                    </button>
                    <button className={slimBtn} onClick={() => setIsEditingClient(true)} type="button">Editar</button>
                    <button className={loginButton} onClick={() => void saveClientData()} type="button">Salvar</button>
                  </div>
                </div>
                {activeCampaignId ? (
                  <div className="mb-2 rounded border border-[#cde0b9] bg-[#f5fbec] px-2 py-1 text-xs text-[#3d5d2a]">
                    Em campanha: <strong>{activeCampaignName || "Campanha"}</strong> | lead #{activeCampaignLeadId || "-"}
                  </div>
                ) : null}

                <div className="mb-2 rounded border border-[#d7dece] bg-[#fafbf8] p-2">
                  <div className="mb-1 text-xs font-semibold text-slate-700">Status de Telemarketing (campanha)</div>
                  <div className="grid gap-2 md:grid-cols-[1fr_1fr_1fr_auto]">
                    <select
                      className={denseInput}
                      onChange={(e) => setSelectedTelemarketingStatusId(Number(e.target.value || 0))}
                      value={selectedTelemarketingStatusId || 0}
                    >
                      <option value={0}>Selecione um status</option>
                      {telemarketingStatuses.filter((s) => s.ativo).map((item) => (
                        <option key={`tmk-opt-${item.id}`} value={item.id}>
                          {item.descricao} ({item.acao_fluxo})
                        </option>
                      ))}
                    </select>
                    <input className={denseInput} onChange={(e) => setTelemarketingCampaignName(e.target.value)} placeholder="Campanha atual" value={telemarketingCampaignName} />
                    <input className={denseInput} onChange={(e) => setTelemarketingObs(e.target.value)} placeholder="Observação do retorno" value={telemarketingObs} />
                    <button className={loginButton} onClick={() => void applyTelemarketingStatusToClient()} type="button">Aplicar status</button>
                  </div>
                  {telemarketingStatuses.find((s) => s.id === selectedTelemarketingStatusId)?.acao_fluxo === "agendar_retorno" ? (
                    <div className="mt-2 grid gap-2 md:grid-cols-2">
                      <input className={denseInput} onChange={(e) => setTelemarketingScheduleDate(e.target.value)} type="date" value={telemarketingScheduleDate} />
                      <input className={denseInput} onChange={(e) => setTelemarketingScheduleTime(e.target.value)} type="time" value={telemarketingScheduleTime} />
                    </div>
                  ) : null}
                </div>

                {showClientScheduler ? (
                  <form className="mb-2 rounded border border-[#d7dece] bg-[#fafbf8] p-2" onSubmit={scheduleFromClient}>
                    <div className="mb-1 text-xs font-semibold text-slate-700">Agendar próximo contato deste cliente</div>
                    <div className="grid gap-2 md:grid-cols-4">
                      <div>
                        <label className="mb-0.5 block text-[12px]">Data</label>
                        <input className={denseInput} onChange={(e) => setClientScheduleDate(e.target.value)} type="date" value={clientScheduleDate} />
                      </div>
                      <div>
                        <label className="mb-0.5 block text-[12px]">Hora</label>
                        <input className={denseInput} onChange={(e) => setClientScheduleTime(e.target.value)} type="time" value={clientScheduleTime} />
                      </div>
                      <div className="md:col-span-2">
                        <label className="mb-0.5 block text-[12px]">Assunto</label>
                        <input className={denseInput} onChange={(e) => setClientScheduleSubject(e.target.value)} value={clientScheduleSubject} />
                      </div>
                    </div>
                    <div className="mt-1">
                      <label className="mb-0.5 block text-[12px]">Observação</label>
                      <textarea
                        className="min-h-[56px] w-full rounded border border-slate-400 bg-white px-2 py-1 text-[11px] text-slate-900 outline-none focus:border-[#6b8d4f]"
                        onChange={(e) => setClientScheduleNotes(e.target.value)}
                        value={clientScheduleNotes}
                      />
                    </div>
                    <div className="mt-2 flex gap-2">
                      <button className={loginButton} type="submit">Salvar agendamento</button>
                      <button className={slimBtn} onClick={() => setView("agenda")} type="button">Ir para Agenda</button>
                    </div>
                  </form>
                ) : null}

                <div className="mb-2 rounded border border-slate-300 bg-white p-2">
                  <div className="mb-1 text-[12px] font-semibold text-slate-800">Registro de retornos da agenda</div>
                  {clientReturnHistory.length === 0 ? (
                    <div className="text-[11px] text-slate-500">Nenhum retorno registrado para este cliente.</div>
                  ) : (
                    <div className="max-h-28 overflow-auto rounded border border-slate-200">
                      {clientReturnHistory.slice(0, 12).map((item) => (
                        <button
                          key={`ret-h-${item.id}`}
                          className="grid w-full grid-cols-[130px_1fr_130px] gap-2 border-b border-[#d7dece] px-2 py-1 text-left text-[11px] last:border-b-0 hover:bg-slate-50"
                          onClick={() => void openClientFromAppointment(item)}
                          type="button"
                        >
                          <span>{new Date(item.scheduled_for).toLocaleString("pt-BR")}</span>
                          <span>{item.subject}{item.telemarketing_status_descricao ? ` | ${item.telemarketing_status_descricao}` : ""}</span>
                          <span className="font-semibold">{item.status}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid gap-2 xl:grid-cols-[1fr_230px]">
                  <div className="space-y-2 rounded border border-slate-300 bg-white p-2">
                    <div className="grid grid-cols-[70px_1fr] items-center gap-1 text-[12px]">
                      <span className="text-right">Nome</span>
                      <input className={denseInput} disabled={!isEditingClient} onChange={(e) => setName(e.target.value)} value={name} />
                    </div>
                    <div className="grid grid-cols-[70px_1fr] items-center gap-1 text-[12px]">
                      <span className="text-right">e-mail</span>
                      <input className={denseInput} disabled={!isEditingClient} onChange={(e) => setClientEmail(e.target.value)} value={clientEmail} />
                    </div>
                    <div className="rounded border border-slate-200 bg-slate-50 p-2">
                      <div className="mb-1 flex items-center justify-between text-[12px]">
                        <span className="font-semibold">Telefones</span>
                        <button className={slimBtn} onClick={addPhoneField} type="button">+ telefone</button>
                      </div>
                      <div className="space-y-1">
                        {phones.map((phone, idx) => {
                          const hasPhone = phone.replace(/\D/g, "").length > 0;
                          return (
                            <div key={`top-phone-${idx}`} className="grid grid-cols-[1fr_auto_auto] gap-1">
                              <input
                                className={denseInput}
                                onFocus={() => setIsEditingClient(true)}
                                onChange={(e) => updatePhone(idx, e.target.value)}
                                placeholder={idx === 0 ? "(DDD) celular principal" : `telefone ${idx + 1}`}
                                value={phone}
                              />
                              <button
                                className={`inline-flex items-center justify-center rounded border px-2 ${
                                  hasPhone
                                    ? "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                                    : "border-slate-300 bg-slate-100 text-slate-400"
                                }`}
                                disabled={!hasPhone}
                                onClick={() => void triggerCall(phone, "cadastro_topo")}
                                title="Ligar para este numero"
                                type="button"
                              >
                                <IconPhone />
                              </button>
                              {hasPhone ? (
                                <button
                                  className="inline-flex items-center justify-center rounded border border-[#6aa84f] bg-[#eaf6e4] px-2 text-[11px] font-semibold text-[#1f6b1f] hover:bg-[#dff2d6]"
                                  onClick={() => void openWhatsappKanbanForClient(phone, name || selectedClient?.name || "Cliente WhatsApp")}
                                  title="Abrir conversa no Kanban do CRM"
                                  type="button"
                                >
                                  <IconWhatsApp className="h-3.5 w-3.5" />
                                </button>
                              ) : (
                                <span className="inline-flex items-center justify-center rounded border border-slate-300 bg-slate-100 px-2 text-[11px] text-slate-400">
                                  <IconWhatsApp className="h-3.5 w-3.5" />
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    <div className="rounded border border-[#c9d6bf] bg-[#f7f8f3] p-2">
                      <div className="mb-1 text-[12px] font-semibold text-[#17200f]">Resumo cadastral</div>
                      <div className="grid gap-1 md:grid-cols-6">
                        {[
                          ["CPF", cpf || selectedClient?.cpf || "-"],
                          ["Nasc.", profile.nascimento || "-"],
                          ["RG", profile.rg || "-"],
                          ["Org. Emissor", profile.orgao_emissor || "-"],
                          ["Identificacao", profile.n_identificacao || "-"],
                          ["UF-Nasc", profile.uf_nasc || "-"],
                        ].map(([label, value]) => (
                          <div className="rounded border border-[#d7dece] bg-white px-2 py-1" key={`client-summary-id-${label}`}>
                            <div className="text-[10px] uppercase tracking-[0.08em] text-[#718060]">{label}</div>
                            <div className="truncate text-[12px] font-semibold text-[#17200f]">{value}</div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded border border-[#c9d6bf] bg-[#f7f8f3] p-2">
                      <div className="mb-1 text-[12px] font-semibold text-[#17200f]">Endereco e recados</div>
                      <div className="grid gap-1 md:grid-cols-[1.4fr_0.9fr_0.8fr_0.5fr_0.9fr_1fr]">
                        {[
                          ["Rua", profile.rua || "-"],
                          ["Bairro", profile.bairro || "-"],
                          ["Cidade", profile.cidade || "-"],
                          ["UF", profile.uf || "-"],
                          ["Fone recados", profile.fone_recados || "-"],
                          ["Nome recados", profile.nome_recados || "-"],
                        ].map(([label, value]) => (
                          <div className="rounded border border-[#d7dece] bg-white px-2 py-1" key={`client-summary-address-${label}`}>
                            <div className="text-[10px] uppercase tracking-[0.08em] text-[#718060]">{label}</div>
                            <div className="truncate text-[12px] font-semibold text-[#17200f]">{value}</div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded border border-[#c9d6bf] bg-[#f7f8f3] p-2">
                      <div className="mb-1 text-[12px] font-semibold text-[#17200f]">Beneficios e produtos</div>
                      <div className="grid gap-1 md:grid-cols-3">
                        {[
                          ["Beneficio 1", profile.beneficio1_numero, profile.beneficio1_esp, profile.beneficio1_produto, profile.beneficio1_upag],
                          ["Beneficio 2", profile.beneficio2_numero, profile.beneficio2_esp, profile.beneficio2_produto, profile.beneficio2_upag],
                          ["Beneficio 3", profile.beneficio3_numero, profile.beneficio3_esp, profile.beneficio3_produto, profile.beneficio3_upag],
                        ].map(([label, numero, esp, produto, upag]) => (
                          <div className="rounded border border-[#d7dece] bg-white px-2 py-1 text-[11px]" key={`client-summary-benefit-${label}`}>
                            <div className="font-semibold text-[#17200f]">{label}</div>
                            <div className="mt-0.5 grid grid-cols-2 gap-x-2 gap-y-0.5 text-[#526148]">
                              <span>N: <strong className="text-[#17200f]">{numero || "-"}</strong></span>
                              <span>Esp: <strong className="text-[#17200f]">{esp || "-"}</strong></span>
                              <span>Produto: <strong className="text-[#17200f]">{produto || "-"}</strong></span>
                              <span>UPAG: <strong className="text-[#17200f]">{upag || "-"}</strong></span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2" id="telephony-config">
                    <div className="rounded border-2 border-[#6b8d4f] bg-white p-2 text-center text-[11px] text-[#3d5f29]">
                      <div className="mx-auto mb-1 h-16 w-16 rounded-full border border-[#a6b893] bg-[#f0f4eb]" />
                      incluir foto
                    </div>

                    <button className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-left text-[12px] hover:bg-slate-50" onClick={loadAudit}>
                      Registro de Acesso
                    </button>

                      <div className="space-y-2 text-[12px]">
                      <div className="rounded-2xl border border-[#d7dece] bg-[#f7f8f3] px-3 py-2 shadow-[0_10px_22px_rgba(23,32,15,0.06)]">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1 font-semibold text-[#17200f]">
                              <span className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-[#b6db49] text-[10px] text-[#6f8c1a]">◌</span>
                              Lemitt
                            </div>
                            <div className="text-[11px] italic text-[#6f8c1a]">consulta comercial e esteira de operação</div>
                          </div>
                          <button
                            className="rounded-xl border border-[#cdd7c2] bg-white px-2 py-1 text-[#6f8c1a] hover:bg-[#f0f4eb]"
                            onClick={() => openIntegrationPanel("lemitt")}
                            title="Editar acesso da integracao"
                            type="button"
                          >
                            <IconEllipsis className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-[#d7dece] bg-[#f7f8f3] px-3 py-2 shadow-[0_10px_22px_rgba(23,32,15,0.06)]">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1 font-semibold text-[#17200f]">
                              <IconGridDots className="h-3.5 w-3.5 text-[#6f8c1a]" />
                              Consulta Offline
                            </div>
                            <div className="text-[11px] italic text-[#6f8c1a]">dados cadastrais e enriquecimento</div>
                          </div>
                          <button
                            className="rounded-xl border border-[#cdd7c2] bg-white px-2 py-1 text-[#6f8c1a] hover:bg-[#f0f4eb]"
                            onClick={() => openIntegrationPanel("consultaOffline")}
                            title="Editar acesso da integracao"
                            type="button"
                          >
                            <IconEllipsis className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-[#d7dece] bg-[#f7f8f3] px-3 py-2 shadow-[0_10px_22px_rgba(23,32,15,0.06)]">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1 font-semibold text-[#17200f]">
                              <IconDialer className="h-3.5 w-3.5 text-[#6f8c1a]" />
                              BRB360
                            </div>
                            <div className="text-[11px] italic text-[#6f8c1a]">consulta bancária com regra própria</div>
                          </div>
                          <button
                            className="rounded-xl border border-[#cdd7c2] bg-white px-2 py-1 text-[#6f8c1a] hover:bg-[#f0f4eb]"
                            onClick={() => openIntegrationPanel("brb360")}
                            title="Editar acesso da integracao"
                            type="button"
                          >
                            <IconEllipsis className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-[#d7dece] bg-[#f7f8f3] px-3 py-2 shadow-[0_10px_22px_rgba(23,32,15,0.06)]">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1 font-semibold text-[#17200f]">
                              <IconWhatsApp className="h-3.5 w-3.5 text-[#6f8c1a]" />
                              Portal do Consignado
                            </div>
                            <div className="text-[11px] italic text-[#6f8c1a]">margem, convênio e consulta por CPF</div>
                          </div>
                          <button
                            className="rounded-xl border border-[#cdd7c2] bg-white px-2 py-1 text-[#6f8c1a] hover:bg-[#f0f4eb]"
                            onClick={() => openIntegrationPanel("portalConsignado")}
                            title="Editar acesso da integracao"
                            type="button"
                          >
                            <IconEllipsis className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-[#d7dece] bg-[#eef2e9] px-3 py-2 shadow-[0_10px_22px_rgba(23,32,15,0.06)]">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1 font-semibold text-[#17200f]">
                              <IconDialer className="h-3.5 w-3.5 text-[#6f8c1a]" />
                              Discador
                            </div>
                            <div className="text-[11px] italic text-[#6f8c1a]">{discadorAtivo ? "integrado Voros + MicroSIP" : "ativar discagem no CRM"}</div>
                          </div>
                          <button
                            className="rounded-xl border border-[#cdd7c2] bg-white px-2 py-1 text-[#6f8c1a] hover:bg-[#f0f4eb]"
                            onClick={() => openIntegrationPanel("discador")}
                            title="Editar acesso da integracao"
                            type="button"
                          >
                            <IconEllipsis className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        {integrationPanel === "discador" ? (
                          <form className="mt-2 space-y-1 border-t border-[#d7dece] pt-2" onSubmit={saveTelephonySettings}>
                            <input className={denseInput} onChange={(e) => setSipUser(e.target.value)} placeholder="usuario SIP" value={sipUser} />
                            <input className={denseInput} onChange={(e) => setSipProxy(e.target.value)} placeholder="proxy SIP" value={sipProxy} />
                            <input className={denseInput} onChange={(e) => setSipPassword(e.target.value)} placeholder={sipHasPassword ? "senha SIP (opcional)" : "senha SIP"} type="password" value={sipPassword} />
                            <select className={denseInput} onChange={(e) => setSipTransport(e.target.value as "UDP" | "TCP" | "TLS")} value={sipTransport}>
                              <option value="UDP">UDP</option>
                              <option value="TCP">TCP</option>
                              <option value="TLS">TLS</option>
                            </select>
                            <button className={slimBtn} type="submit">Salvar acesso</button>
                          </form>
                        ) : null}
                      </div>

                      <div className="space-y-1 text-right">
                        <div className="inline-block rounded-xl border border-[#2d3818] bg-[#13180d] px-3 py-1 text-[11px] italic text-[#6f8c1a]">cada integração terá seu fluxo particular</div>
                        <div className="inline-block rounded-xl border border-[#2d3818] bg-[#13180d] px-3 py-1 text-[11px] italic text-[#6f8c1a]">próximo passo: conectar o passo a passo real</div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold">
                  {CLIENT_TABS.map((tab) => (
                    <button
                      className={`rounded border px-2 py-1 ${
                        activeClientTab === tab.key
                          ? "border-[#7c995f] bg-[#eef4e9] text-[#1f2a13]"
                          : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                      key={`client-tab-${tab.key}`}
                      onClick={() => setActiveClientTab(tab.key)}
                      type="button"
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {activeClientTab === "informacoes" ? (
                  <>
                  <ClientDossier
                    clientId={Number(selectedClient?.id || clientId || 0)}
                    clientName={name || selectedClient?.name || "Cliente"}
                    phone={phones[0] || selectedClient?.phones_json?.[0] || ""}
                    responsible={me?.username || ""}
                    stage={pipelineStages.flatMap((stage) => stage.leads.map((lead) => ({ stage: stage.title, lead }))).find((item) => Number(item.lead.legacy_client_id || 0) === Number(selectedClient?.id || 0))?.stage || ""}
                    token={token}
                  />
                  {false && <div className="mt-2 grid gap-2 xl:grid-cols-[1fr_280px]">
                    <div className="rounded border border-slate-300 bg-white">
                      <div className="flex items-center justify-between gap-2 border-b border-slate-300 bg-[#6ea04a] px-2 py-1 text-[12px] font-semibold text-white">
                        <span>Dossiê / WhatsApp</span>
                        <button
                          className="rounded border border-white/70 bg-white/20 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-white/30"
                          onClick={() => {
                            void loadWhatsappConversations();
                            setStatus("Atualizando Dossiê / WhatsApp...");
                          }}
                          type="button"
                        >
                          Atualizar informacoes
                        </button>
                      </div>
                      <div className="grid gap-2 p-2 md:grid-cols-4">
                        <div className="rounded border border-[#d7dece] bg-[#f7f8f3] p-2">
                          <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#718060]">Conversas</div>
                          <div className="mt-1 text-[22px] font-semibold text-[#17200f]">{clientWhatsappConversations.length}</div>
                        </div>
                        <div className="rounded border border-[#d7dece] bg-[#f7f8f3] p-2">
                          <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#718060]">Mensagens</div>
                          <div className="mt-1 text-[22px] font-semibold text-[#17200f]">{clientWhatsappMessages.length}</div>
                        </div>
                        <div className="rounded border border-[#d7dece] bg-[#f7f8f3] p-2">
                          <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#718060]">Arquivos</div>
                          <div className="mt-1 text-[22px] font-semibold text-[#17200f]">{clientDossierFilesTotal}</div>
                        </div>
                        <div className="rounded border border-[#d7dece] bg-[#f7f8f3] p-2">
                          <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#718060]">Ligacoes</div>
                          <div className="mt-1 text-[22px] font-semibold text-[#17200f]">{callLogs.length}</div>
                        </div>
                      </div>

                      <div className="grid gap-2 p-2 lg:grid-cols-2">
                        <div className="rounded border border-slate-200">
                          <div className="border-b border-slate-200 bg-[#f7f8f3] px-2 py-1 text-[12px] font-semibold text-slate-800">
                            Conversas de WhatsApp
                          </div>
                          {clientWhatsappConversations.length === 0 ? (
                            <div className="p-3 text-[12px] text-slate-500">Nenhuma conversa vinculada aos telefones deste cadastro ainda.</div>
                          ) : (
                            <div className="max-h-[340px] overflow-auto">
                              {clientWhatsappConversations.map((conversation) => (
                                <button
                                  className="grid w-full grid-cols-[1fr_auto] gap-2 border-b border-slate-100 px-2 py-2 text-left text-[12px] hover:bg-[#f7f8f3]"
                                  key={`client-dossier-conversation-${conversation.id}`}
                                  onClick={() => {
                                    setView("whatsappKanban");
                                    selectWhatsappConversationForService(conversation.id);
                                  }}
                                  type="button"
                                >
                                  <span className="min-w-0">
                                    <strong className="block truncate text-[#17200f]">{conversation.cliente}</strong>
                                    <span className="block truncate text-slate-600">{conversation.ultimaMensagem || "[sem texto]"}</span>
                                    <span className="text-[11px] text-slate-500">{conversation.telefone}</span>
                                  </span>
                                  <span className="text-right text-[11px] text-slate-500">
                                    {WHATSAPP_STAGES.find((stage) => stage.key === conversation.stage)?.title || "Nova conversa"}
                                    <br />
                                    {formatShortDateTime(conversation.ultimaMensagemEm)}
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="rounded border border-slate-200">
                          <div className="border-b border-slate-200 bg-[#f7f8f3] px-2 py-1 text-[12px] font-semibold text-slate-800">
                            Histórico completo
                          </div>
                          {clientWhatsappMessages.length === 0 ? (
                            <div className="p-3 text-[12px] text-slate-500">Sem mensagens registradas para este cliente.</div>
                          ) : (
                            <div className="max-h-[340px] overflow-auto p-2">
                              {[...clientWhatsappMessages].sort((a, b) => Date.parse(b.enviadaEm || "") - Date.parse(a.enviadaEm || "")).map((message) => (
                                <div
                                  className={`mb-2 rounded border px-2 py-1.5 text-[12px] ${
                                    message.direcao === "out"
                                      ? "border-[#b6db49] bg-[#eefbd1]"
                                      : message.direcao === "internal"
                                        ? "border-[#f0c36d] bg-[#fff7df]"
                                        : "border-slate-200 bg-white"
                                  }`}
                                  key={`client-dossier-message-${message.conversationId}-${message.id}`}
                                >
                                  <div className="mb-1 flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.08em] text-slate-500">
                                    <span>{whatsappMessageOrigin(message)} · {message.evento || "mensagem"}</span>
                                    <span>{formatShortDateTime(message.enviadaEm)}</span>
                                  </div>
                                  <div className="whitespace-pre-wrap break-words text-[#17200f]">{message.texto || "[mensagem recebida sem texto]"}</div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="rounded border border-slate-300 bg-white">
                        <div className="border-b border-slate-300 bg-[#6ea04a] px-2 py-1 text-[12px] font-semibold text-white">
                          Arquivos e provas
                        </div>
                        <form className="border-b border-slate-200 p-2" onSubmit={uploadDocument}>
                          <label className="mb-1 block text-[11px] font-semibold text-slate-700">Anexar ao cliente aberto</label>
                          <input
                            className="block w-full rounded border border-slate-300 bg-white px-2 py-1 text-[11px] text-slate-700"
                            onChange={(e) => setFile(e.target.files?.[0] || null)}
                            type="file"
                          />
                          <button
                            className="mt-2 w-full rounded border border-[#7c995f] bg-[#eef4e9] px-2 py-1 text-[11px] font-semibold text-[#1f2a13] hover:bg-[#e3f0dc]"
                            type="submit"
                          >
                            Guardar documento
                          </button>
                          <div className="mt-1 text-[10px] text-slate-500">Use para print, contrato, RG, comprovante, audio baixado ou documento de contestacao.</div>
                        </form>

                        <div className="max-h-72 overflow-auto p-2">
                          <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Documentos do cadastro</div>
                          {clientStoredDocuments.length === 0 ? (
                            <div className="mb-2 rounded border border-dashed border-slate-200 p-2 text-[11px] text-slate-500">Nenhum documento manual anexado ainda.</div>
                          ) : (
                            clientStoredDocuments.map((document) => (
                              <div className="mb-1 rounded border border-slate-200 bg-[#f7f8f3] px-2 py-1 text-[11px]" key={`client-dossier-document-${document.id}`}>
                                <strong>{document.filename || `Documento ${document.id}`}</strong>
                                <div className="text-slate-500">
                                  {document.mime_type || "arquivo"} | {Math.max(1, Math.round(Number(document.size_bytes || 0) / 1024))} KB | {new Date(document.created_at).toLocaleString("pt-BR")}
                                </div>
                              </div>
                            ))
                          )}

                          <div className="mb-1 mt-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Anexos do WhatsApp</div>
                          {clientWhatsappAttachments.length === 0 ? (
                            <div className="rounded border border-dashed border-slate-200 p-2 text-[11px] text-slate-500">Quando chegarem prints, audios, imagens ou documentos pelo WhatsApp, eles aparecem aqui.</div>
                          ) : (
                            clientWhatsappAttachments.map((attachment, index) => (
                              <div className="mb-1 rounded border border-slate-200 bg-[#f7f8f3] px-2 py-1 text-[11px]" key={`client-dossier-attachment-${attachment.messageId}-${index}`}>
                                <div className="flex items-start justify-between gap-2">
                                  <span className="min-w-0">
                                    <strong>{attachment.tipo || "arquivo"}</strong> {whatsappAttachmentName(attachment)}
                                    <div className="text-slate-500">
                                      {whatsappMessageOrigin({ direcao: attachment.direcao, evento: attachment.evento })} · {formatShortDateTime(attachment.enviadaEm)}
                                    </div>
                                    <div className="text-slate-500">
                                      {attachment.arquivoGuardado ? "guardado no CRM" : attachment.precisaDecodificar ? "abertura segura pelo CRM" : "registrado na conversa"}
                                    </div>
                                  </span>
                                  {whatsappAttachmentHref(attachment) ? (
                                    <a className="shrink-0 rounded border border-[#7c995f] bg-[#eef4e9] px-2 py-0.5 text-[10px] font-semibold text-[#1f2a13] hover:bg-[#e3f0dc]" href={whatsappAttachmentHref(attachment)} rel="noreferrer" target="_blank">
                                      abrir
                                    </a>
                                  ) : null}
                                </div>
                              </div>
                            ))
                          )}
                          </div>
                      </div>

                      <div className="rounded border border-slate-300 bg-white">
                        <div className="border-b border-slate-300 bg-[#6ea04a] px-2 py-1 text-[12px] font-semibold text-white">
                          Gravacoes
                        </div>
                        {callLogs.length === 0 ? (
                          <div className="p-3 text-[12px] text-slate-500">Nenhuma gravacao ligada a este cliente ainda.</div>
                        ) : (
                          <div className="max-h-48 overflow-auto p-2">
                            {callLogs.map((call) => (
                              <div className="mb-1 rounded border border-slate-200 bg-[#f7f8f3] px-2 py-1 text-[11px]" key={`client-dossier-call-${call.id}`}>
                                <strong>{call.phone || "-"}</strong>
                                <div>{new Date(call.created_at).toLocaleString("pt-BR")} | {call.status || "-"}</div>
                                {call.recording_url ? (
                                  <a className="text-blue-700 underline" href={call.recording_url} rel="noreferrer" target="_blank">ouvir gravacao</a>
                                ) : (
                                  <span className="text-slate-500">sem gravacao</span>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="rounded border border-[#d7dece] bg-[#f7f8f3] p-2 text-[12px] text-slate-700">
                        Total em informacoes: <strong>{clientDossierItemsTotal}</strong> registro(s). Documentos, WhatsApp, audios e provas ficam centralizados aqui.
                      </div>
                    </div>
                  </div>}
                  </>
                ) : (
                  <>
                <div className="mt-2 grid gap-2 lg:grid-cols-2">
                  <div className="rounded border border-slate-300 bg-white">
                    <div className="grid grid-cols-[1fr_36px_36px_36px_36px_36px_36px_36px_36px] border-b border-slate-300 bg-[#6ea04a] px-2 py-1 text-[11px] font-semibold text-white">
                      <span className="flex items-center justify-between">
                        <span>Telefone</span>
                        <button
                          className="ml-1 inline-flex h-4 w-4 items-center justify-center rounded border border-white/70 text-[11px] leading-none hover:bg-white/20"
                          onClick={addGridPhone}
                          title="Adicionar telefone"
                          type="button"
                        >
                          +
                        </button>
                      </span>
                      <span className="text-center">SMS</span>
                      <span className="text-center">W</span>
                      <span className="text-center">M</span>
                      <span className="text-center">L</span>
                      <span className="text-center">C</span>
                      <span className="text-center">CP</span>
                      <span className="text-center">D</span>
                      <span className="text-center">U</span>
                    </div>
                    {gridPhones.map((tel, idx) => (
                      <div key={`${tel}-${idx}`} className="grid grid-cols-[1fr_36px_36px_36px_36px_36px_36px_36px_36px] border-b border-slate-200 px-2 py-1 text-[12px] last:border-b-0">
                        <input
                          className="h-6 w-full rounded border border-slate-300 px-1 text-[12px] outline-none focus:border-[#6b8d4f]"
                          onChange={(e) => updateGridPhone(idx, e.target.value)}
                          value={tel}
                        />
                        <button className="inline-flex items-center justify-center text-[#086f7f] hover:text-[#05535f]" title="SMS (atalho visual)" type="button">
                          <IconSms className="h-3.5 w-3.5" />
                        </button>
                        <button className="inline-flex items-center justify-center text-[#1f9d3a] hover:text-[#17772c] disabled:text-slate-300" disabled={!normalizeWhatsAppPhone(tel)} onClick={() => void openWhatsappKanbanForClient(tel, name || selectedClient?.name || "Cliente WhatsApp")} title="Abrir conversa no Kanban do CRM" type="button">
                          <IconWhatsApp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          className="inline-flex items-center justify-center text-[#484848] hover:text-black"
                          onClick={() => markPhoneAsCellPhone(tel)}
                          title="Definir como celular"
                          type="button"
                        >
                          <IconMobile className="h-3.5 w-3.5" />
                        </button>
                        <button
                          className="inline-flex items-center justify-center text-[#32336a] hover:text-[#1d1d47]"
                          onClick={() => markPhoneAsCommercial(tel)}
                          title="Definir como comercial"
                          type="button"
                        >
                          <IconOfficePhone className="h-3.5 w-3.5" />
                        </button>
                        <button
                          className="inline-flex items-center justify-center text-slate-700 hover:text-slate-900"
                          onClick={() => {
                            markPhoneAsDefault(tel);
                            void triggerCall(tel, "grade_telefones");
                          }}
                          title="Ligar (telefone padrao)"
                          type="button"
                        >
                          <IconPhone className="h-3.5 w-3.5" />
                        </button>
                        <button
                          className="inline-flex items-center justify-center text-[#6182aa] hover:text-[#3b5f90]"
                          onClick={() => void copyPhone(tel)}
                          title="Copiar numero"
                          type="button"
                        >
                          <IconCopy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          className="inline-flex items-center justify-center text-red-600 hover:text-red-800"
                          onClick={() => removeGridPhone(idx)}
                          title="Remover telefone"
                          type="button"
                        >
                          <IconTrash className="h-3.5 w-3.5" />
                        </button>
                        <button
                          className="inline-flex items-center justify-center text-[#8c803f] hover:text-[#6a6030]"
                          onClick={() => togglePhoneRestriction(tel)}
                          title="Marcar restricao deste telefone"
                          type="button"
                        >
                          <IconUserLock className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="rounded border border-slate-300 bg-white">
                    <div className="grid grid-cols-[1fr_130px_130px_90px] border-b border-slate-300 bg-[#6ea04a] px-2 py-1 text-[11px] font-semibold text-white">
                      <span>Rua</span>
                      <span>Compl.</span>
                      <span>Bairro</span>
                      <span>CEP.</span>
                    </div>
                    {[
                      ["ELIAS BICHIR HABER, 1221", "", "", ""],
                      ["FRANCA, SP", "CITY PETROPOLIS", "", "14409-589"],
                      ["R ELIAS BICHIR HABER, 122", "res.", "", ""],
                      ["FRANCA, SP", "CITY PETROPOLIS", "", "14409-589"],
                      ["R JERONIMO FRANCISCO DE MELO, 1", "res.", "", "14409-351"],
                    ].map((row, idx) => (
                      <div key={`rua-${idx}`} className="grid grid-cols-[1fr_130px_130px_90px] border-b border-slate-200 px-2 py-1 text-[12px] last:border-b-0">
                        <span>{row[0]}</span>
                        <span>{row[1]}</span>
                        <span>{row[2]}</span>
                        <span>{row[3]}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-2 grid gap-1">
                  <div className="grid gap-2 md:grid-cols-6">
                    <div>
                      <label className="mb-0.5 block text-[12px]">Fone Comercial</label>
                      <input className={denseInput} onChange={(e) => updateProfileField("fone_comercial", e.target.value)} value={profile.fone_comercial} />
                    </div>
                    <div className="md:col-span-2">
                      <label className="mb-0.5 block text-[12px]">N Identificacao</label>
                      <input className={denseInput} onChange={(e) => updateProfileField("n_identificacao", e.target.value)} value={profile.n_identificacao} />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[12px]">Fone Recados</label>
                      <input className={denseInput} onChange={(e) => updateProfileField("fone_recados", e.target.value)} value={profile.fone_recados} />
                    </div>
                    <div className="md:col-span-2">
                      <label className="mb-0.5 block text-[12px]">Nome Recados</label>
                      <input className={denseInput} onChange={(e) => updateProfileField("nome_recados", e.target.value)} value={profile.nome_recados} />
                    </div>
                  </div>

                  <div className="grid gap-2 md:grid-cols-[1fr_320px_120px_80px]">
                    <div>
                      <label className="mb-0.5 block text-[12px]">Rua</label>
                      <input className={denseInput} onChange={(e) => updateProfileField("rua", e.target.value)} value={profile.rua} />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[12px]">Bairro</label>
                      <input className={denseInput} onChange={(e) => updateProfileField("bairro", e.target.value)} value={profile.bairro} />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[12px]">Cidade</label>
                      <input className={denseInput} onChange={(e) => updateProfileField("cidade", e.target.value)} value={profile.cidade} />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[12px]">UF</label>
                      <input className={denseInput} onChange={(e) => updateProfileField("uf", e.target.value)} value={profile.uf} />
                    </div>
                  </div>

                  <div className="grid gap-2 md:grid-cols-6">
                    <div>
                      <label className="mb-0.5 block text-[12px]">RG</label>
                      <input className={denseInput} onChange={(e) => updateProfileField("rg", e.target.value)} value={profile.rg} />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[12px]">Orgao Emissor</label>
                      <input className={denseInput} onChange={(e) => updateProfileField("orgao_emissor", e.target.value)} value={profile.orgao_emissor} />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[12px]">Data Expedicao</label>
                      <input className={denseInput} onChange={(e) => updateProfileField("data_expedicao", e.target.value)} value={profile.data_expedicao} />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[12px]">CPF</label>
                      <input className={denseInput} onChange={(e) => setCpf(e.target.value)} value={cpf} />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[12px]">Nasc.</label>
                      <input className={denseInput} onChange={(e) => updateProfileField("nascimento", e.target.value)} value={profile.nascimento} />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[12px]">UF-Nasc</label>
                      <input className={denseInput} onChange={(e) => updateProfileField("uf_nasc", e.target.value)} value={profile.uf_nasc} />
                    </div>
                  </div>

                  <div className="grid gap-2 md:grid-cols-4">
                    <div>
                      <label className="mb-0.5 block text-[12px]">Mae</label>
                      <input className={denseInput} onChange={(e) => updateProfileField("mae", e.target.value)} value={profile.mae} />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[12px]">Pai</label>
                      <input className={denseInput} onChange={(e) => updateProfileField("pai", e.target.value)} value={profile.pai} />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[12px]">Estado Civil</label>
                      <input className={denseInput} onChange={(e) => updateProfileField("estado_civil", e.target.value)} value={profile.estado_civil} />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[12px]">Escolaridade</label>
                      <input className={denseInput} onChange={(e) => updateProfileField("escolaridade", e.target.value)} value={profile.escolaridade} />
                    </div>
                  </div>

                  <div className="grid gap-2 md:grid-cols-3">
                    {[
                      { label: "Beneficio 1", numero: "beneficio1_numero", esp: "beneficio1_esp", produto: "beneficio1_produto", upag: "beneficio1_upag" },
                      { label: "Beneficio 2", numero: "beneficio2_numero", esp: "beneficio2_esp", produto: "beneficio2_produto", upag: "beneficio2_upag" },
                      { label: "Beneficio 3", numero: "beneficio3_numero", esp: "beneficio3_esp", produto: "beneficio3_produto", upag: "beneficio3_upag" },
                    ].map((item) => (
                      <div key={item.label} className="rounded border border-slate-300 bg-white p-2">
                        <div className="mb-1 text-[12px] font-semibold">{item.label}</div>
                        <div className="grid grid-cols-2 gap-1">
                          <input
                            className={denseInput}
                            onChange={(e) => updateProfileField(item.numero as keyof ClientProfile, e.target.value)}
                            placeholder="Numero"
                            value={profile[item.numero as keyof ClientProfile]}
                          />
                          <input
                            className={denseInput}
                            onChange={(e) => updateProfileField(item.esp as keyof ClientProfile, e.target.value)}
                            placeholder="Esp."
                            value={profile[item.esp as keyof ClientProfile]}
                          />
                          <input
                            className={denseInput}
                            onChange={(e) => updateProfileField(item.produto as keyof ClientProfile, e.target.value)}
                            placeholder="Produto"
                            value={profile[item.produto as keyof ClientProfile]}
                          />
                          <input
                            className={denseInput}
                            onChange={(e) => updateProfileField(item.upag as keyof ClientProfile, e.target.value)}
                            placeholder="UPAG"
                            value={profile[item.upag as keyof ClientProfile]}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-3 rounded border border-slate-300 bg-white p-2">
                  <div className="mb-2 flex items-center justify-between">
                    <h4 className="text-[12px] font-semibold text-slate-800">Ligacoes e Gravacoes</h4>
                    {dialingPhone ? <span className="text-[11px] text-[#8c4f0b]">Discando: {dialingPhone}</span> : null}
                  </div>
                  {callLogs.length === 0 ? (
                    <div className="text-[11px] text-slate-500">Nenhuma ligacao registrada para este cliente.</div>
                  ) : (
                    <div className="max-h-44 overflow-auto rounded border border-slate-200">
                      {callLogs.map((call) => (
                        <div key={call.id} className="grid grid-cols-[115px_1fr_130px_140px] gap-2 border-b border-[#d7dece] px-2 py-1 text-[11px] last:border-b-0">
                          <span>{new Date(call.created_at).toLocaleString("pt-BR")}</span>
                          <span>{call.phone || "-"}</span>
                          <span>{call.status || "-"}</span>
                          {call.recording_url ? (
                            <a className="text-blue-700 underline" href={call.recording_url} rel="noreferrer" target="_blank">
                              ouvir gravacao
                            </a>
                          ) : (
                            <span className="text-slate-400">sem gravacao</span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap justify-end gap-2 text-xs">
                  <button className={slimBtn} onClick={() => void runSearchDirect()} type="button">consultar</button>
                  <button className={slimBtn} onClick={() => setIsEditingClient(true)} type="button">editar</button>
                  <button className={slimBtn} onClick={() => void removeCurrentClient()} type="button">excluir</button>
                  <button className={slimBtn} onClick={() => void runSidebarSearch(cpf || query)} type="button">exibir</button>
                  <button className={slimBtn} onClick={startNewClient} type="button">novo</button>
                </div>
                  </>
                )}

                <div className="mt-2 rounded border border-slate-300 bg-white p-2 text-[11px] text-slate-700">
                  Clientes encontrados: {searchResult.clients.length} | Documentos vinculados: {searchResult.documents.length}
                </div>
              </section>
            ) : null}

            {integrationPanel && integrationPanel !== "discador" ? (
              <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 px-4 py-4">
                <div className="max-h-[92vh] w-full max-w-[760px] overflow-y-auto rounded-[18px] border border-[#d7dece] bg-white p-6 shadow-[0_24px_70px_rgba(23,32,15,0.18)]">
                  <div className="mb-5 flex items-center justify-between">
                    <div>
                      <div className="text-2xl font-semibold text-[#17200f]">Nova Conexão</div>
                      <div className="mt-1 text-[12px] uppercase tracking-[0.16em] text-[#728061]">
                        {INTEGRATION_LABELS[integrationPanel]} {CONSULTATION_PANELS.includes(integrationPanel) ? "com consulta individual, lote e progresso" : "como canal de entrada da pipeline"}
                      </div>
                    </div>
                    <button
                      className="rounded-xl border border-[#2f391c] bg-[#f7f8f3] px-3 py-1 text-lg text-[#8d9a78] hover:text-[#17200f]"
                      onClick={() => setIntegrationPanel(null)}
                      type="button"
                    >
                      ×
                    </button>
                  </div>

                  {CONSULTATION_PANELS.includes(integrationPanel) ? (
                  <div className="mb-4 flex flex-wrap gap-2">
                    {[
                      { key: "conexao", label: "Conexão" },
                      { key: "individual", label: "Consulta Individual" },
                      { key: "lote", label: "Consulta em Lote" },
                      { key: "progresso", label: "Progresso" },
                    ].map((item) => (
                      <button
                        key={item.key}
                        className={`rounded-2xl border px-4 py-2 text-[13px] font-semibold transition ${
                          integrationActionMode === item.key
                            ? "border-[#a7d600] bg-[#d8ff1f] text-[#17200f]"
                            : "border-[#2a3318] bg-[#eef2e9] text-[#243018] hover:bg-[#f0f4eb]"
                        }`}
                        onClick={() => setIntegrationActionMode(item.key as IntegrationActionMode)}
                        type="button"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                  ) : null}

                  {integrationActionMode === "conexao" ? (
                    <>
                      <div className="space-y-4">
                        <div className="rounded-2xl border border-[#d7dece] bg-white p-4">
                          <div className="mb-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-[#83906f]">Contas salvas</div>
                          <div className="grid gap-3 md:grid-cols-[1fr_auto]">
                            <select
                              className={denseInput}
                              onChange={(e) => selectIntegrationConnection(integrationPanel, e.target.value ? Number(e.target.value) : null)}
                              value={selectedIntegrationConnectionId ? String(selectedIntegrationConnectionId) : ""}
                            >
                              <option value="">Nova conexão</option>
                              {integrationConnectionsList.map((connection) => (
                                <option key={`saved-connection-${connection.id}`} value={String(connection.id || "")}>
                                  {connection.connection_name} {connection.login_value ? `- ${connection.login_value}` : ""}
                                </option>
                              ))}
                            </select>
                            <button
                              className="rounded-2xl border border-[#cdd7c2] bg-white px-4 py-2 text-[13px] text-[#243018] hover:bg-[#f0f4eb]"
                              onClick={() => {
                                setCreatingNewIntegrationConnection(true);
                                setSelectedIntegrationConnectionId(null);
                                applySavedIntegrationConnection(integrationPanel, null);
                                setStatus("Nova conexão pronta. Agora preencha outro login e senha do portal.");
                              }}
                              type="button"
                            >
                              Nova conexão
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="mb-2 block text-[12px] font-semibold uppercase tracking-[0.14em] text-[#83906f]">Nome da conexão</label>
                          <input
                            className={denseInput}
                            onChange={(e) => setIntegrationConnectionName(e.target.value)}
                            placeholder="Ex: INSS Principal"
                            value={integrationConnectionName}
                          />
                        </div>

                        <div>
                          <label className="mb-2 block text-[12px] font-semibold uppercase tracking-[0.14em] text-[#83906f]">Portal</label>
                          <select
                            className={denseInput}
                            onChange={(e) => {
                              setIntegrationPanel(e.target.value as Exclude<IntegrationPanel, null>);
                              setIntegrationActionMode("conexao");
                            }}
                            value={integrationPanel}
                          >
                            <option value="lemitt">Lemitt</option>
                            <option value="consultaOffline">Consulta Offline</option>
                            <option value="brb360">BRB360</option>
                            <option value="portalConsignado">Portal do Consignado</option>
                            <option value="whatsapp">WhatsApp / Evolution</option>
                            <option value="instagram">Instagram</option>
                            <option value="facebook">Facebook</option>
                            <option value="tiktok">TikTok</option>
                            <option value="googleAds">Google Ads</option>
                            <option value="sms">SMS</option>
                            <option value="ura">URA</option>
                          </select>
                        </div>

                        <div className="grid gap-3 md:grid-cols-2">
                          <div>
                            <label className="mb-2 block text-[12px] font-semibold uppercase tracking-[0.14em] text-[#83906f]">Login</label>
                            <input
                              className={denseInput}
                              onChange={(e) => updateIntegrationCredential(getIntegrationLoginField(integrationPanel), e.target.value)}
                              placeholder={CONSULTATION_PANELS.includes(integrationPanel) ? "Login" : "Usuário, número, instância ou token"}
                              value={integrationCredentials[getIntegrationLoginField(integrationPanel)]}
                            />
                          </div>
                          <div>
                            <label className="mb-2 block text-[12px] font-semibold uppercase tracking-[0.14em] text-[#83906f]">
                              {CONSULTATION_PANELS.includes(integrationPanel) ? "Senha" : "Senha ou token"}
                            </label>
                            <input
                              className={denseInput}
                              onChange={(e) => {
                                const passwordField = getIntegrationPasswordField(integrationPanel);
                                if (passwordField) updateIntegrationCredential(passwordField, e.target.value);
                              }}
                              placeholder={
                                integrationSavedPasswords[integrationPanel]
                                  ? "Acesso salvo (preencha so se quiser trocar)"
                                  : CONSULTATION_PANELS.includes(integrationPanel)
                                    ? "Senha"
                                    : "Token, senha ou chave de API"
                              }
                              type="password"
                              value={(() => {
                                const passwordField = getIntegrationPasswordField(integrationPanel);
                                return passwordField ? integrationCredentials[passwordField] : "";
                              })()}
                            />
                            {integrationSavedPasswords[integrationPanel] ? (
                              <div className="mt-1 text-[11px] text-[#6f8c1a]">Senha ja protegida no CRM.</div>
                            ) : null}
                          </div>
                        </div>

                        <label className="flex items-center gap-3 rounded-2xl border border-[#d7dece] bg-white px-4 py-3 text-[14px] text-[#243018]">
                          <input checked={integrationLimitEnabled} onChange={(e) => setIntegrationLimitEnabled(e.target.checked)} type="checkbox" />
                          Estabelecer limite de consultas
                        </label>

                        <label className="flex items-center gap-3 rounded-2xl border border-[#cdd7c2] bg-[#eef2e9] px-4 py-3 text-[14px] text-[#243018]">
                          <input checked={integrationActiveEnabled} onChange={(e) => setIntegrationActiveEnabled(e.target.checked)} type="checkbox" />
                          Conexão ativa
                        </label>

                        {integrationPanel === "portalConsignado" ? (
                          <div className="rounded-2xl border border-[#d7dece] bg-white p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <div className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#a7d600]">Sessão assistida do portal</div>
                                <div className="mt-1 text-[12px] text-[#66715b]">
                                  Use esta área para marcar quando o acesso do portal foi iniciado, quando o captcha foi resolvido e quando a sessão expirou.
                                </div>
                              </div>
                              <div className="rounded-full border border-[#d7dece] bg-[#f7f8f3] px-3 py-1 text-[12px] text-[#6f8c1a]">
                                {integrationSession?.status === "aguardando_captcha"
                                  ? "aguardando captcha"
                                  : integrationSession?.status === "pronta"
                                    ? "sessão pronta"
                                    : integrationSession?.status === "expirada"
                                      ? "sessão expirada"
                                      : integrationSession?.status === "erro"
                                        ? "sessão com erro"
                                        : "sem sessão"}
                              </div>
                            </div>

                            <div className="mt-3 grid gap-2 md:grid-cols-3">
                              <div className="rounded-2xl border border-[#d7dece] bg-[#fafbf8] px-3 py-2 text-[12px] text-[#243018]">
                                Início: {integrationSession?.session_started_at ? new Date(integrationSession.session_started_at).toLocaleString("pt-BR") : "-"}
                              </div>
                              <div className="rounded-2xl border border-[#d7dece] bg-[#fafbf8] px-3 py-2 text-[12px] text-[#243018]">
                                Pronta em: {integrationSession?.session_ready_at ? new Date(integrationSession.session_ready_at).toLocaleString("pt-BR") : "-"}
                              </div>
                              <div className="rounded-2xl border border-[#d7dece] bg-[#fafbf8] px-3 py-2 text-[12px] text-[#243018]">
                                Expira em: {integrationSession?.expires_at ? new Date(integrationSession.expires_at).toLocaleString("pt-BR") : "-"}
                              </div>
                            </div>

                            <textarea
                              className="mt-3 min-h-[100px] w-full rounded-2xl border border-[#d7dece] bg-[#f7f8f3] px-4 py-3 text-[13px] text-[#17200f] outline-none placeholder:text-[#647058] focus:border-[#a7d600]"
                              onChange={(e) => setIntegrationSessionNotes(e.target.value)}
                              placeholder="Ex: Login administrativo aberto, perfil Daycoval selecionado, aguardando captcha."
                              value={integrationSessionNotes}
                            />

                            <div className="mt-3 flex flex-wrap gap-2">
                              <button
                                className="rounded-2xl border border-[#cdd7c2] bg-white px-4 py-2 text-[13px] text-[#243018] hover:bg-[#f0f4eb]"
                                onClick={() => updateIntegrationSession("portalConsignado", "aguardando_captcha")}
                                type="button"
                              >
                                Iniciar sessão
                              </button>
                              <button
                                className="rounded-2xl border border-[#a7d600] bg-[#d8ff1f] px-4 py-2 text-[13px] font-semibold text-[#17200f] shadow-[0_10px_22px_rgba(23,32,15,0.08)] hover:brightness-105"
                                onClick={() => updateIntegrationSession("portalConsignado", "pronta", { expiresInMinutes: 30 })}
                                type="button"
                              >
                                Marcar sessão pronta
                              </button>
                              <button
                                className="rounded-2xl border border-[#cdd7c2] bg-white px-4 py-2 text-[13px] text-[#243018] hover:bg-[#f0f4eb]"
                                onClick={() => updateIntegrationSession("portalConsignado", "expirada")}
                                type="button"
                              >
                                Marcar expirada
                              </button>
                            </div>
                          </div>
                        ) : null}
                      </div>

                      <div className="mt-6 flex items-center justify-end gap-3">
                        <button className="rounded-2xl border border-[#cdd7c2] bg-white px-5 py-2 text-[15px] text-[#243018] hover:bg-[#f0f4eb]" onClick={() => setIntegrationPanel(null)} type="button">
                          Cancelar
                        </button>
                        <button className="rounded-2xl border border-[#a7d600] bg-[#d8ff1f] px-5 py-2 text-[15px] font-semibold text-[#17200f] shadow-[0_10px_22px_rgba(23,32,15,0.08)] hover:brightness-105" onClick={() => saveIntegrationAccess(integrationPanel)} type="button">
                          Salvar
                        </button>
                      </div>
                    </>
                  ) : null}

                  {integrationActionMode === "individual" ? (
                    <div className="space-y-4">
                      <div className="rounded-2xl border border-[#d7dece] bg-white p-4">
                        <div className="mb-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-[#83906f]">Consulta Individual</div>
                        <div className="text-[13px] text-[#243018]">Digite um CPF para consultar direto na integração {INTEGRATION_LABELS[integrationPanel]}.</div>
                        <div className="mt-3 grid gap-3 md:grid-cols-[1fr_auto]">
                          <input
                            className={denseInput}
                            onChange={(e) => setIntegrationSingleCpf(e.target.value)}
                            placeholder="Digite o CPF"
                            value={integrationSingleCpf}
                          />
                          <button
                            className="rounded-2xl border border-[#a7d600] bg-[#d8ff1f] px-5 py-2 text-[15px] font-semibold text-[#17200f] shadow-[0_10px_22px_rgba(23,32,15,0.08)] hover:brightness-105"
                            onClick={() => runIntegrationSingleQuery(integrationPanel)}
                            type="button"
                          >
                            Consultar agora
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {integrationActionMode === "lote" ? (
                    <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
                      <div className="space-y-4">
                        <div className="rounded-2xl border border-[#d7dece] bg-white p-4">
                          <div className="text-[28px] font-semibold text-[#17200f]">Consulta em lote</div>
                          <div className="mt-1 text-[13px] text-[#8f9a84]">Escolha a conexão, importe a listagem e dispare a consulta com o mínimo de cliques.</div>
                        </div>

                        <div className="rounded-2xl border border-[#d7dece] bg-white p-4">
                          <div className="text-[14px] font-semibold text-[#17200f]">1 · Conexão</div>
                          <div className="mt-1 text-[12px] text-[#8f9a84]">Escolha qual usuário do portal vai operar esta consulta.</div>
                          <select
                            className={`${denseInput} mt-4`}
                            onChange={(e) => selectIntegrationConnection(integrationPanel, e.target.value ? Number(e.target.value) : null)}
                            value={selectedIntegrationConnectionId ? String(selectedIntegrationConnectionId) : ""}
                          >
                            <option value="">-- selecione --</option>
                            {integrationConnectionsList.map((connection) => (
                              <option key={`batch-connection-${connection.id}`} value={String(connection.id || "")}>
                                {connection.connection_name} {connection.login_value ? `- ${connection.login_value}` : ""}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="rounded-2xl border border-[#d7dece] bg-white p-4">
                          <div className="text-[14px] font-semibold text-[#17200f]">2 · Arquivo CSV</div>
                          <div className="mt-1 text-[12px] text-[#8f9a84]">Uma coluna de CPFs, com ou sem formatação.</div>
                          <label className="mt-4 flex min-h-[170px] cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[#cdd7c2] bg-[#f7f8f3] px-6 py-6 text-center hover:border-[#a7d600]">
                            <div className="text-[16px] text-[#243018]">{integrationBatchFileName || "Clique ou arraste o CSV"}</div>
                            <div className="mt-2 text-[12px] text-[#6f7a64]">.csv ou .txt · máximo operacional recomendado: 450 CPFs</div>
                            <input
                              accept=".csv,.txt"
                              className="hidden"
                              onChange={(e) => {
                                const uploaded = e.target.files?.[0];
                                if (uploaded) {
                                  void importIntegrationBatchFile(uploaded);
                                }
                              }}
                              type="file"
                            />
                          </label>
                          <textarea
                            className="mt-4 min-h-[160px] w-full rounded-2xl border border-[#d7dece] bg-[#f7f8f3] px-4 py-3 text-[14px] text-[#17200f] outline-none placeholder:text-[#647058] focus:border-[#a7d600]"
                            onChange={(e) => setIntegrationBatchCpfList(e.target.value)}
                            placeholder={"12345678900\n98765432100\n11122233344"}
                            value={integrationBatchCpfList}
                          />
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div className="rounded-2xl border border-[#d7dece] bg-white p-4">
                          <div className="text-[14px] font-semibold text-[#17200f]">3 · Retorno</div>
                          <div className="mt-1 text-[12px] text-[#8f9a84]">Como receber os resultados</div>
                          <div className={`${denseInput} mt-4 flex items-center text-[#17200f]`}>Apenas Portal</div>
                        </div>

                        <div className="rounded-2xl border border-[#cdd7c2] bg-white p-4">
                          <div className="text-[14px] font-semibold uppercase tracking-[0.08em] text-[#cfff1a]">Resumo</div>
                          <div className="mt-4 space-y-3 text-[14px] text-[#243018]">
                            <div className="flex items-center justify-between gap-3 border-b border-[#1c210f] pb-2">
                              <span className="text-[#8f9a84]">Conexão</span>
                              <span className="text-right">{integrationConnectionsList.find((item) => Number(item.id || 0) === Number(selectedIntegrationConnectionId || 0))?.connection_name || "—"}</span>
                            </div>
                            <div className="flex items-center justify-between gap-3 border-b border-[#1c210f] pb-2">
                              <span className="text-[#8f9a84]">CPFs</span>
                              <span className="font-semibold text-[#cfff1a]">{parseCpfBatch(integrationBatchCpfList).length}</span>
                            </div>
                            <div className="flex items-center justify-between gap-3 border-b border-[#1c210f] pb-2">
                              <span className="text-[#8f9a84]">Sessão do portal</span>
                              <span>{integrationSession?.status === "pronta" ? "Pronta" : "Pendente"}</span>
                            </div>
                            <div className="flex items-center justify-between gap-3 pb-2">
                              <span className="text-[#8f9a84]">Retorno</span>
                              <span>Portal</span>
                            </div>
                          </div>
                          <div className="mt-5 space-y-2">
                            <button
                              className="w-full rounded-2xl border border-[#a7d600] bg-[#6f840d] px-5 py-4 text-[17px] font-semibold text-[#101507] shadow-[0_0_30px_rgba(170,255,0,0.18)] hover:brightness-110"
                              onClick={() => createIntegrationBatch(integrationPanel)}
                              type="button"
                            >
                              Consultar margem em lote
                            </button>
                            <div className="text-center text-[12px] text-[#8f9a84]">
                              {selectedIntegrationConnectionId ? "Conexão selecionada" : "Selecione uma conexão"}
                            </div>
                          </div>
                          <div className="mt-4 flex flex-wrap gap-2">
                            <button className="rounded-2xl border border-[#cdd7c2] bg-white px-4 py-2 text-[13px] text-[#243018] hover:bg-[#f0f4eb]" onClick={() => downloadIntegrationTemplate(integrationPanel)} type="button">
                              Baixar modelo
                            </button>
                            <button
                              className="rounded-2xl border border-[#cdd7c2] bg-white px-4 py-2 text-[13px] text-[#243018] hover:bg-[#f0f4eb]"
                              onClick={() => setIntegrationActionMode("progresso")}
                              type="button"
                            >
                              Acompanhar progresso
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {integrationActionMode === "progresso" ? (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#d7dece] bg-white px-4 py-3">
                        <div className="text-[12px] text-[#66715b]">
                          Mostrando primeiro os lotes ativos. Os concluídos podem ficar ocultos para a operação do dia ficar mais limpa.
                        </div>
                        <button
                          className="rounded-2xl border border-[#cdd7c2] bg-white px-4 py-2 text-[12px] text-[#243018] hover:bg-[#f0f4eb]"
                          onClick={() => setIntegrationShowCompleted((current) => !current)}
                          type="button"
                        >
                          {integrationShowCompleted ? "Ocultar concluídos" : "Mostrar concluídos"}
                        </button>
                      </div>
                      {getVisibleIntegrationJobs(integrationPanel).length ? (
                        getVisibleIntegrationJobs(integrationPanel).map((job) => (
                            <div key={`job-${job.id}`} className="rounded-2xl border border-[#d7dece] bg-white p-4">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <div className="text-[15px] font-semibold text-[#17200f]">{INTEGRATION_LABELS[job.panel]} | lote #{job.id}</div>
                                  <div className="mt-1 text-[12px] text-[#6f8c1a]">Criado em {new Date(job.created_at).toLocaleString("pt-BR")}</div>
                                  {job.connection_name ? <div className="mt-1 text-[11px] text-[#728061]">Conexão: {job.connection_name}</div> : null}
                                </div>
                                <div className="rounded-full border border-[#d7dece] bg-[#f7f8f3] px-3 py-1 text-[12px] text-[#6f8c1a]">
                                  {job.status === "aguardando_conexao"
                                    ? "aguardando conexão"
                                    : job.status === "fila_criada"
                                      ? "fila criada"
                                      : job.status === "processado_parcial"
                                        ? "processado parcial"
                                        : job.status === "concluido"
                                          ? "concluido"
                                          : job.status === "erro"
                                            ? "erro"
                                            : "em preparo"}
                                </div>
                              </div>
                              <div className="mt-3 grid gap-2 md:grid-cols-4">
                                <div className="rounded-2xl border border-[#d7dece] bg-[#fafbf8] px-3 py-2 text-[12px] text-[#243018]">CPFs no lote: {job.total}</div>
                                <div className="rounded-2xl border border-[#d7dece] bg-[#fafbf8] px-3 py-2 text-[12px] text-[#243018]">Processados: {job.processed}</div>
                                <div className="rounded-2xl border border-[#d7dece] bg-[#fafbf8] px-3 py-2 text-[12px] text-[#243018]">Clientes no CRM: {job.synced_clients || 0}</div>
                                <div className="rounded-2xl border border-[#d7dece] bg-[#fafbf8] px-3 py-2 text-[12px] text-[#243018]">Origem: {job.source}</div>
                              </div>
                              {job.notes ? (
                                <div className="mt-3 rounded-2xl border border-[#d7dece] bg-[#fafbf8] px-3 py-2 text-[12px] text-[#66715b]">
                                  {job.notes}
                                </div>
                              ) : null}
                              {job.panel === "portalConsignado" && (job.status === "em_preparo" || job.status === "processado_parcial") ? (
                                <div className="mt-4 rounded-2xl border border-[#d7dece] bg-[#fafbf8] p-4">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                      <div className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[#a7d600]">
                                        Execução assistida real
                                      </div>
                                      <div className="mt-1 text-[12px] text-[#66715b]">
                                        Carregue o próximo CPF pendente, consulte no portal e depois aplique o retorno real neste mesmo lote.
                                      </div>
                                    </div>
                                    <div className="rounded-full border border-[#d7dece] bg-[#f7f8f3] px-3 py-1 text-[12px] text-[#6f8c1a]">
                                      Pendentes: {integrationGuidedRemaining[job.id] ?? Math.max(job.total - job.processed, 0)}
                                    </div>
                                  </div>

                                  {integrationGuidedItems[job.id]?.cpf ? (
                                    <div className="mt-3 rounded-2xl border border-[#d7dece] bg-[#eef2e9] p-3">
                                      <div className="text-[12px] text-[#6f8c1a]">Próximo CPF</div>
                                      <div className="mt-1 text-[22px] font-semibold tracking-[0.08em] text-[#17200f]">
                                        {integrationGuidedItems[job.id]?.cpf}
                                      </div>
                                      {integrationGuidedItems[job.id]?.nome ? (
                                        <div className="mt-1 text-[12px] text-[#66715b]">{integrationGuidedItems[job.id]?.nome}</div>
                                      ) : null}
                                    </div>
                                  ) : null}

                                  <div className="mt-3 flex flex-wrap gap-2">
                                    <button
                                      className="rounded-2xl border border-[#a7d600] bg-[#d8ff1f] px-4 py-2 text-[13px] font-semibold text-[#17200f] shadow-[0_10px_22px_rgba(23,32,15,0.08)] hover:brightness-105"
                                      onClick={() => loadNextPendingIntegrationItem(job.id, job.panel)}
                                      type="button"
                                    >
                                      Carregar próximo CPF
                                    </button>
                                    <button
                                      className="rounded-2xl border border-[#cdd7c2] bg-white px-4 py-2 text-[13px] text-[#243018] hover:bg-[#f0f4eb]"
                                      onClick={() => copyGuidedCpf(job.id)}
                                      type="button"
                                    >
                                      Copiar CPF
                                    </button>
                                    <button
                                      className="rounded-2xl border border-[#cdd7c2] bg-white px-4 py-2 text-[13px] text-[#243018] hover:bg-[#f0f4eb]"
                                      onClick={() => prepareGuidedPortalReturn(job.id, "blank")}
                                      type="button"
                                    >
                                      Montar modelo base
                                    </button>
                                    <button
                                      className="rounded-2xl border border-[#cdd7c2] bg-white px-4 py-2 text-[13px] text-[#243018] hover:bg-[#f0f4eb]"
                                      onClick={() => prepareGuidedPortalReturn(job.id, "blocked")}
                                      type="button"
                                    >
                                      Marcar não permitido
                                    </button>
                                  </div>
                                </div>
                              ) : null}
                              <div className="mt-3 flex flex-wrap gap-2">
                                {job.panel === "portalConsignado" && job.status === "fila_criada" ? (
                                  <button
                                    className="rounded-2xl border border-[#a7d600] bg-[#d8ff1f] px-4 py-2 text-[13px] font-semibold text-[#17200f] shadow-[0_10px_22px_rgba(23,32,15,0.08)] hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
                                    disabled={integrationSession?.status !== "pronta"}
                                    onClick={() => activateIntegrationBatchSession(job.id, job.panel)}
                                    type="button"
                                  >
                                    {integrationSession?.status === "pronta" ? "Ligar sessão a este lote" : "Sessão do portal não pronta"}
                                  </button>
                                ) : null}
                                {job.panel === "portalConsignado" && (job.status === "em_preparo" || job.status === "processado_parcial") ? (
                                  <div className="rounded-2xl border border-[#cdd7c2] bg-[#eef2e9] px-4 py-2 text-[13px] font-semibold text-[#6f8c1a]">
                                    Sessão já ligada a este lote
                                  </div>
                                ) : null}
                                <button
                                  className="rounded-2xl border border-[#cdd7c2] bg-white px-4 py-2 text-[13px] text-[#243018] hover:bg-[#f0f4eb]"
                                  onClick={() => downloadIntegrationBatchExcel(job.id)}
                                  type="button"
                                >
                                  Baixar Excel
                                </button>
                              </div>
                              {job.panel === "portalConsignado" ? (
                                <div className="mt-4 rounded-2xl border border-[#d7dece] bg-[#fafbf8] p-4">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                      <div className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[#a7d600]">
                                        Retorno real do portal
                                      </div>
                                      <div className="mt-1 text-[12px] text-[#66715b]">
                                        Cole aqui o JSON no modelo do Portal do Consignado para atualizar este lote automaticamente.
                                      </div>
                                    </div>
                                    <button
                                      className="rounded-2xl border border-[#cdd7c2] bg-white px-4 py-2 text-[12px] text-[#243018] hover:bg-[#f0f4eb]"
                                      onClick={() => buildPortalReturnExample(job.id)}
                                      type="button"
                                    >
                                      Usar exemplo
                                    </button>
                                  </div>
                                  <textarea
                                    className="mt-3 min-h-[220px] w-full rounded-2xl border border-[#d7dece] bg-[#f7f8f3] px-4 py-3 text-[13px] text-[#17200f] outline-none placeholder:text-[#647058] focus:border-[#a7d600]"
                                    onChange={(e) => updateIntegrationReturnDraft(job.id, e.target.value)}
                                    placeholder='[{"cpf":"15170283881","status_consulta":"consultado","nome":"CLIENTE","provimentos":[]}]'
                                    value={integrationReturnDrafts[job.id] || ""}
                                  />
                                  <div className="mt-3 flex flex-wrap gap-2">
                                    <button
                                      className="rounded-2xl border border-[#a7d600] bg-[#d8ff1f] px-5 py-2 text-[14px] font-semibold text-[#17200f] shadow-[0_10px_22px_rgba(23,32,15,0.08)] hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
                                      disabled={integrationImportingBatchId === job.id}
                                      onClick={() => applyIntegrationReturnModel(job.id, job.panel)}
                                      type="button"
                                    >
                                      {integrationImportingBatchId === job.id ? "Aplicando..." : "Aplicar retorno no lote"}
                                    </button>
                                  </div>
                                </div>
                              ) : null}
                            </div>
                          ))
                      ) : (
                        <div className="rounded-2xl border border-dashed border-[#2a3318] bg-white px-4 py-6 text-center text-[13px] text-[#6f8c1a]">
                          {integrationShowCompleted
                            ? `Nenhum lote criado ainda para ${INTEGRATION_LABELS[integrationPanel]}.`
                            : `Nenhum lote ativo agora para ${INTEGRATION_LABELS[integrationPanel]}. Se quiser, clique em Mostrar concluídos.`}
                        </div>
                      )}
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}

            {dashboardConnectionsOpen ? (
              <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 px-4">
                <div className="w-full max-w-[860px] rounded-[18px] border border-[#d7dece] bg-white p-6 shadow-[0_24px_70px_rgba(23,32,15,0.18)]">
                  <div className="mb-5 flex items-center justify-between">
                    <div>
                      <div className="text-2xl font-semibold text-[#17200f]">Conexões do Dashboard</div>
                      <div className="mt-1 text-[12px] uppercase tracking-[0.16em] text-[#728061]">Acesso rápido para configurar suas integrações</div>
                    </div>
                    <button
                      className="rounded-xl border border-[#2f391c] bg-[#f7f8f3] px-3 py-1 text-lg text-[#8d9a78] hover:text-[#17200f]"
                      onClick={() => setDashboardConnectionsOpen(false)}
                      type="button"
                    >
                      ×
                    </button>
                  </div>

                  <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                    {INTEGRATION_CARDS.map((card) => (
                      <div key={`dashboard-access-${card.key}`} className="rounded-[24px] border border-[#d7dece] bg-white p-4 shadow-[0_10px_26px_rgba(23,32,15,0.06)]">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-[18px] font-semibold text-[#17200f]">{card.title}</div>
                            <div className="mt-1 text-[12px] text-[#66715b]">{card.subtitle}</div>
                          </div>
                          <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[#b6db49] bg-[#eefbd1] text-[#6f8c1a] shadow-[0_10px_22px_rgba(23,32,15,0.06)]">
                            <IconGridDots className="h-4 w-4" />
                          </div>
                        </div>
                        <div className="mt-5 text-[11px] italic text-[#6f8c1a]">{card.hint}</div>
                        <div className="mt-4 flex gap-2">
                          <button
                            className={slimBtn}
                            onClick={() => {
                              setDashboardConnectionsOpen(false);
                              openIntegrationPanel(card.key as Exclude<IntegrationPanel, null>);
                            }}
                            type="button"
                          >
                            Configurar acesso
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}

            <div className="mt-3 rounded border border-[#d7dece] bg-[#f7f8f3] px-3 py-2 text-xs text-slate-700">{status || "Aguardando acao"}</div>
          </div>
        </div>
      )}
    </main>
  );
}
