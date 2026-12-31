# Configuração do Back-end Apollo no Google Apps Script

Este script permite manter o **Apollo** abrindo no GitHub Pages (`https://onenumbercarbo.github.io/APOLLO_APP/`) enquanto:
- **Protege sua `GEMINI_API_KEY`** no servidor do Google (sem expor no navegador ou no GitHub).
- **Salva seus dados na nuvem** em uma planilha do Google Sheets (abas `Estado`, `CheckIns` e `Sessoes`).

## Passo a passo (3 minutos)

1. Crie uma nova planilha no Google Sheets (ex.: **Apollo — Dados**).
2. No menu da planilha, clique em **Extensões → Apps Script**.
3. Apague o código inicial e cole todo o conteúdo do arquivo [`Code.gs`](./Code.gs). Salve (`Ctrl+S`).
4. Clique em **Configurações do projeto** (ícone de engrenagem à esquerda) → **Propriedades do script** → **Adicionar propriedade**:
   - `GEMINI_API_KEY` → sua chave da API Gemini (do Google AI Studio).
   - `APP_TOKEN` *(opcional, recomendado)* → uma senha curta para proteger seu Web App.
5. Clique em **Implantar → Nova implantação**:
   - Tipo: **App da Web**
   - Executar como: **Eu**
   - Quem pode acessar: **Qualquer pessoa**
   - Clique em **Implantar** e autorize as permissões.
6. Copie a **URL do app da Web** (terminada em `/exec`).
7. No **Apollo** (GitHub Pages), abra a aba **Admin**, cole a URL (e o `APP_TOKEN`, se definiu) e clique em **Testar conexão**.

Pronto! Agora você pode usar **Enviar para nuvem**, **Baixar da nuvem** e gerar treinos com IA usando a chave protegida no Apps Script.
