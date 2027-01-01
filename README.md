# Apollo

Aplicativo web para criar treinos de academia, registrar cargas e acompanhar a evolução do corpo. O site fica no GitHub Pages. Os dados ficam em uma planilha do Google, protegida por um servidor em Google Apps Script.

## Telas

- **Hoje:** próximo treino, treinos da semana e últimas medidas.
- **Treinos:** plano atual, como fazer cada exercício e gerador de treino com IA em 3 passos.
- **Treino em andamento:** carga e repetições por série, tempo de descanso e recordes. Só as séries marcadas entram no histórico.
- **Nutrição:** líquidos, calorias e nutrientes sugeridos por dia e estimativa dos nutrientes de uma refeição por foto. A foto exige o servidor.
- **Evolução:** carga máxima por exercício e histórico de check-ins.
- **Conta:** senha, aparelhos conectados, cópia dos dados, exclusão dos dados e aparência.
- **Administração:** pessoas, registro de segurança, modelo de IA e conexão. Só para administradores.

## Dois modos de uso

| | Com servidor | Sem servidor |
|---|---|---|
| Quando | `VITE_APPS_SCRIPT_URL` definida | Variável vazia |
| Login | Usuário e senha | Não há |
| Onde ficam os dados | Planilha do Google | Só no navegador |
| Chave do Gemini | No Apps Script | No navegador, opcional |

Para configurar o servidor, siga [`apps-script/README.md`](./apps-script/README.md). Nunca coloque a chave do Gemini ou senhas no código ou em variáveis `VITE_`, porque tudo que entra no site é público.

## Desenvolvimento

```bash
npm install
npm run dev
npm test       # testes do servidor, com a planilha simulada
npm run lint
npm run build
```

## Publicação

Cada push na branch `main` publica o site pelo workflow `.github/workflows/deploy.yml`. No repositório, mantenha **Settings > Pages > Source: GitHub Actions**.

O site e o `Code.gs` mudam juntos. Ao publicar uma versão que altera o `Code.gs`, atualize também a implantação do Apps Script.

## Animações dos exercícios

Cada exercício do catálogo tem um vídeo em `public/videos/<id>.mp4`. Para alterar ou criar um, veja [tools/animacoes](tools/animacoes/README.md).

## Créditos

Corpo do boneco: [MakeHuman](https://github.com/makehumancommunity/makehuman), modelo em domínio público (CC0 1.0).
