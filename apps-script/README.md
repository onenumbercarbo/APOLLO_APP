# Servidor do Apollo (Google Apps Script)

## Instalar ou atualizar

Faça uma cópia da planilha antes de atualizar (**Arquivo > Fazer uma cópia**).

1. Na planilha do Apollo, abra **Extensões > Apps Script**.
2. Substitua todo o conteúdo de `Code.gs` pelo arquivo [`Code.gs`](./Code.gs) e salve.
3. Em **Configurações do projeto > Propriedades do script**, confira `GEMINI_API_KEY`.
4. Se você ainda não tem um administrador, ou se ele usa a antiga senha padrão, escolha a função `redefinirSenhaAdmin` no editor e clique em **Executar**. A senha temporária aparece em **Registro de execução**.
5. Em **Implantar > Gerenciar implantações**, edite a implantação, escolha **Nova versão** e clique em **Implantar**. Use *Executar como: Eu* e *Quem pode acessar: Qualquer pessoa*. Na primeira vez, use **Nova implantação > App da Web**.
6. No GitHub, em **Settings > Secrets and variables > Actions > Variables**, defina `VITE_APPS_SCRIPT_URL` com o endereço terminado em `/exec`.
7. Publique o site. Entre como administrador e crie sua senha definitiva.

## Propriedades do script

| Propriedade | Uso |
|---|---|
| `GEMINI_API_KEY` | Chave da IA. Necessária para gerar treinos e analisar fotos de refeição |
| `ADMIN_USERNAME` | Opcional. Usuário do primeiro administrador (padrão: `admin`) |
| `ADMIN_PASSWORD` | Opcional. Senha temporária do primeiro administrador, com 10 caracteres ou mais. Apague depois do primeiro acesso |
| `SPREADSHEET_ID` | Opcional. Só para script fora da planilha |
| `AI_DAILY_LIMIT_USER` | Opcional. Treinos com IA por pessoa por dia (padrão: 10) |
| `AI_DAILY_LIMIT_MEALS` | Opcional. Fotos de refeição por pessoa por dia (padrão: 6) |
| `AI_DAILY_LIMIT_TOTAL` | Opcional. Treinos e fotos por dia, somando todos (padrão: 100) |
| `PASSWORD_PEPPER` | Criada pelo servidor. **Não apague nem altere:** sem ela nenhuma senha funciona |

## Depois de atualizar

- Execute `limparDadosOrfaos` uma vez para apagar treinos e medidas de pessoas que já tinham sido excluídas.
- Se existir a aba antiga `Estado`, confira se todos conseguem entrar e depois apague a aba. Ela guarda senhas em texto puro. Apague também as cópias antigas da planilha que a contenham.
- Compartilhe a planilha somente com quem administra o app. Quem abre a planilha vê os dados de todos.

## O que muda para quem já usa

- As senhas atuais continuam valendo e são reforçadas no próximo login.
- Quem tem senha com menos de 10 caracteres cria uma nova ao entrar.
- A antiga senha padrão do administrador deixa de funcionar.
- Contas sem senha não entram até o administrador usar **Gerenciar > Redefinir senha**.

## Regras de segurança

- 5 senhas erradas bloqueiam o usuário por 15 minutos.
- Senhas são guardadas com PBKDF2-SHA256, sal individual e um segredo fora da planilha.
- A sessão termina após 2 horas sem uso. Trocar ou redefinir a senha desconecta os outros aparelhos.
- Cada pessoa recebe só os próprios dados. As rotas de administração são conferidas no servidor.
- O servidor valida os dados e os grava como texto, para que nada vire fórmula na planilha.
- Excluir uma conta apaga também treinos, medidas e sessões.
- As fotos de refeição são enviadas ao Gemini e não são gravadas na planilha. Na cota gratuita do Gemini, o Google pode usar o conteúdo enviado para melhorar seus produtos. Com faturamento ativo, os termos são outros.
- O registro de segurança guarda os últimos 1.000 eventos e mostra os de 30 dias.

## Recuperar o acesso do administrador

Execute `redefinirSenhaAdmin` no editor do Apps Script e use a senha temporária mostrada no registro de execução.
