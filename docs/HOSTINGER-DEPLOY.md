# Publicacao na Hostinger

Este pacote contem o CRM Next.js pronto para instalar e compilar na hospedagem Node.

## Antes de publicar

1. Preserve o `.env` que ja existe no servidor. O ZIP nao inclui nenhum `.env`.
2. Confirme que `CRM_DATA_DIR` aponta para uma pasta persistente e gravavel.
3. Confirme a instancia Governo nas variaveis padrao da Evolution.
4. Confirme a instancia INSS em `EVOLUTION_INSTANCE_NAME_INSS` ou `INSS_EVOLUTION_INSTANCE_NAME`.
5. Nao use a instancia Governo como fallback do fluxo INSS.

## Instalacao

```bash
npm ci
npm run build
npm run start
```

## Validacao obrigatoria depois da publicacao

- Abrir o CRM e o Kanban.
- Abrir um cadastro e a aba `Dossie / WhatsApp`.
- Confirmar que anexos abrem como PDF, imagem ou audio, nunca como `.enc`.
- Assumir um atendimento de teste e confirmar que o bot fica pausado apenas nesse cliente.
- Confirmar Governo no WhatsApp `(16) 99135-4918` e INSS no `(16) 97405-0474`.

Este documento nao autoriza publicacao nem envio de mensagens. A publicacao deve ser feita somente apos confirmacao explicita.
