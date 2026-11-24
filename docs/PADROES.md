# Padroes Operacionais

## WhatsApp, anexos e cadastro do cliente

Sintoma: anexos recebidos pelo WhatsApp apareciam no Kanban apenas como texto, sem acao para abrir, e o atendente nao tinha um caminho rapido para anexar um documento direto no atendimento.

Causa-raiz: o CRM ja recebia metadados de anexos, mas a interface nao transformava isso em acao de abrir/baixar; documentos manuais existiam apenas no cadastro, fora do fluxo do Kanban.

Padrao decidido: todo anexo do WhatsApp deve aparecer como item acionavel, com botao para abrir quando houver URL ou arquivo guardado. Todo documento enviado manualmente durante o atendimento deve ser guardado no cadastro do cliente, usando o telefone da conversa para localizar o cliente.

Destino operacional: a aba Dossie / WhatsApp do cadastro e a area oficial para o historico completo, documentos, conversas de WhatsApp, audios, imagens, prints e provas da negociacao. O Kanban mantem cards compactos e abre o atendimento completo no painel lateral do CRM.

## Anexos WhatsApp criptografados

Sintoma: ao clicar em um documento recebido pelo WhatsApp, o Windows/Adobe tentava abrir `file (1).enc` e falhava.
Causa-raiz: links `mmg.whatsapp.net/...enc` sao midia criptografada do WhatsApp; nao sao PDF, imagem ou audio prontos para abertura.
Solucao: nunca abrir `.enc` direto na interface. Quando nao houver arquivo ja salvo no webhook, usar a Evolution em `/chat/getBase64FromMediaMessage/{instance}` com o ID da mensagem e servir o retorno como arquivo real (`application/pdf`, imagem, audio, planilha etc.).
Prova: rota publica do CRM `/api/whatsapp/conversations?action=media...` devolveu `Content-Type: application/pdf` e tamanho real do arquivo, em vez de `.enc`.

## Bot de triagem do WhatsApp

Atualizacao: um erro de comunicacao com a Evolution nao pode derrubar o POST da landing. O lead deve ser salvo no Kanban, a falha deve ficar registrada como `TRIAGE_SEND_FAILED` e o webhook deve continuar respondendo 200 para permitir nova tentativa/atendimento humano. A protecao contra duplicidade vale apenas por uma janela curta; um novo lead do mesmo telefone reativa o bot.

Sintoma: o lead aparecia na planilha e no Kanban, mas o bot nao respondia no WhatsApp.
Causa-raiz: algumas conversas eram criadas pelo fluxo antigo/cacheado do CRM sem `bot.status=active`; quando a resposta chegava no webhook, o log retornava `bot_not_active`.
Solucao: o webhook passou a ligar a triagem automaticamente para conversa em `nova`, sem vendedor responsavel e com bot habilitado. Na criacao do lead, a primeira pergunta tambem e enviada e gravada no card.
Prova: sintaxe do webhook validada e endpoints `/evolution-webhook/health.php` e `/evolution-webhook/` responderam 200 apos a publicacao.

Complemento: quando o mesmo telefone ja tinha historico antigo com `TRIAGE_SENT`, o bot nao reenviava a primeira pergunta em novo teste/lead. A regra correta e bloquear duplicidade apenas por uma janela curta, nao pelo historico completo do cliente.

Regra de triagem documental: depois de produto, vinculo, situacao e margem, o bot deve pedir o documento certo para simulacao. Para Governo/Prefeitura, pedir o ultimo holerite em foto, PDF ou print legivel. Para INSS, pedir senha Meu INSS apenas com autorizacao e sempre oferecer alternativa de extrato/print do Meu INSS. Nunca pedir senha bancaria, cartao ou aplicativo bancario.

## Bot por texto numerado

Decisao atual: a triagem deve usar texto numerado simples como padrao de producao. Esse formato foi o comportamento mais estavel porque nao depende do suporte do WhatsApp/Evolution a listas clicaveis e continua funcionando quando o cliente digita numero ou texto.

Regra: nao voltar para `sendList` ou `sendButtons` sem teste completo em numero real, confirmando entrega no WhatsApp, resposta capturada pelo webhook, card atualizado no Kanban e conversa salva no dossie do cliente.

## Deploy Hostinger Web Apps

Sintoma: a implantacao pelo hPanel falhava no build com `EACCES: permission denied, scandir` em pastas dentro de `src/app/api`.

Causa-raiz: pacotes `.zip` gerados no Windows podem chegar na Hostinger com permissao de diretorio inadequada para o builder Linux. O Next/Turbopack precisa conseguir listar as pastas de rota durante o build.

Solucao: para deploy manual de Web App Node.js na Hostinger, preferir pacote `.tar.gz` gerado com permissoes Linux: diretorios `755` e arquivos `644`. Nao incluir `.next`, `node_modules`, pastas temporarias ou a rota catch-all `src/app/api/[...path]` quando ela nao for necessaria para a mudanca.

Prova: build local do pacote sem a rota catch-all passou mantendo rotas explicitas `/api/auth/login`, `/api/landing/leads` e `/api/whatsapp/conversations`.

## Separacao de WhatsApp por convenio

Sintoma: lead da pagina INSS pode cair no fluxo certo, mas sair pela instancia WhatsApp do Governo quando o sistema usa apenas `EVOLUTION_INSTANCE_NAME`.

Causa-raiz: numero de aviso interno e instancia de envio da Evolution sao coisas diferentes. Para o bot sair pelo WhatsApp INSS, a Evolution precisa ter uma instancia desse numero e o CRM precisa selecionar essa instancia no fluxo INSS.

Regra: Governo continua usando a configuracao padrao da Evolution. INSS deve usar uma instancia dedicada configurada em `EVOLUTION_INSTANCE_NAME_INSS` ou `INSS_EVOLUTION_INSTANCE_NAME`. Se essa variavel nao existir, o CRM deve falhar em modo seguro e nao enviar bot/aviso INSS pelo numero do Governo. Webhooks recebidos devem responder pela propria instancia informada no evento da Evolution.

## Login preso no Chrome

Sintoma: o CRM fica na tela de login com "Aguardando login" ou nao avanca depois de clicar em Entrar, mesmo com usuario e senha corretos.

Causa-raiz: o frontend nao deve chamar a API externa direto pelo navegador, porque cache, CORS ou indisponibilidade do host externo podem prender o login antes de cair no proxy seguro. A tela principal tambem nao pode ficar com cache longo no CDN quando ha deploy frequente.

Regra: o frontend do CRM deve usar sempre `/api` como base interna. A rota principal `/` deve ter cache desativado, junto com as landings criticas, para o Chrome receber a versao atual apos publicacao.

## Primeira mensagem do bot da landing

Sintoma: o aviso interno do lead chega no WhatsApp da equipe, mas o cliente nao recebe a primeira mensagem da triagem.

Causa-raiz: a Evolution pode aceitar a chamada de lista interativa (`sendList`) e ainda assim o WhatsApp nao entregar a mensagem para alguns contatos. Como o fluxo comprovadamente funcionava com texto numerado, a primeira mensagem nao deve depender de lista interativa.

Regra: a primeira triagem enviada apos a landing deve ser texto simples numerado. As respostas seguintes continuam pelo webhook e pelo estado do bot no CRM.

## Lead nao aparece no Kanban nem no WhatsApp

Sintoma: a landing valida os campos, mas depois do envio o lead nao aparece no Kanban e nenhum WhatsApp recebe mensagem.

Causa-raiz provavel: a criacao do card do Kanban salva em arquivo local. Em hospedagem Node, a pasta do projeto pode estar sem permissao de escrita apos uma reimplantacao, fazendo a rota parar antes de enviar bot, aviso interno ou planilha.

Regra: o armazenamento do Kanban deve tentar `CRM_DATA_DIR`, depois `./data` e, se falhar, uma pasta reserva gravavel do sistema. A captacao nao pode morrer antes de avisar a equipe.

## Build local e renovacao de cache no Windows

Sintoma: o Next concluia compilacao e TypeScript, mas o passo `cache-bust-next-assets` falhava com `ENOENT` ao ler um chunk que havia desaparecido.

Causa-raiz: a lista de artefatos era obtida antes da leitura; no Windows, arquivos temporarios do Next podem ser limpos entre essas duas operacoes.

Solucao: confirmar que cada artefato ainda existe imediatamente antes de le-lo. Arquivo temporario removido nao pertence ao pacote final e pode ser ignorado com seguranca.
