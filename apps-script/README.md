# Configuração Segura do Back-end Apollo (Google Apps Script)

Com esta versão, **qualquer usuário abre o link normal do Apollo (`https://onenumbercarbo.github.io/APOLLO_APP/`) em qualquer celular** e digita apenas o próprio usuário e senha — sem configurar nada no aparelho e sem expor nenhuma chave!

## Como funciona a segurança
- **Senhas protegidas com Salt + SHA-256** na aba `Usuarios` (nunca trafegam de volta para o navegador).
- **Sessão individual de 2 horas** (token aleatório gravado como hash na aba `SessoesAuth`).
- **Isolamento total:** cada usuário comum recebe apenas os **próprios** treinos, cargas e check-ins.
- **Rotas de Admin bloqueadas no servidor:** somente contas com `role = admin` conseguem criar/editar/excluir usuários ou mudar o modelo Gemini.
- **`GEMINI_API_KEY` oculta no servidor** (nunca aparece no GitHub nem no navegador).

## Passo a passo

1. No Google Sheets vinculado ao Apollo, clique em **Extensões → Apps Script**.
2. Substitua todo o conteúdo de `Code.gs` pelo arquivo [`apps-script/Code.gs`](./Code.gs) e salve.
3. Em **Configurações do projeto → Propriedades do script**, configure:
   - `GEMINI_API_KEY` *(obrigatória para gerar treinos via IA)* → sua chave do Google AI Studio.
   - `ADMIN_USERNAME` *(opcional, padrão `admin`)*
   - `ADMIN_PASSWORD` *(recomendado!)* → senha inicial do administrador caso a aba `Usuarios` ainda esteja vazia.
   - *(O antigo `APP_TOKEN` não é mais necessário nesta arquitetura — a proteção agora é por login/senha individual).*
4. Clique em **Implantar → Gerenciar implantações → Editar (lápis) → Nova versão → Implantar**:
   - Executar como: **Eu**
   - Quem pode acessar: **Qualquer pessoa**
   *(Na primeira vez, clique em Nova implantação → App da Web e copie a URL terminada em `/exec`).*
5. No repositório GitHub (`APOLLO_APP`), acesse **Settings → Secrets and variables → Actions → Variables → New repository variable**:
   - Name: `VITE_APPS_SCRIPT_URL`
   - Value: sua URL terminada em `/exec`
6. Re-execute o workflow **Deploy Apollo to GitHub Pages** (ou faça qualquer push na `main`).

Pronto! A partir daí todos os usuários entram direto pelo link principal com os próprios dados sincronizados em qualquer dispositivo.
