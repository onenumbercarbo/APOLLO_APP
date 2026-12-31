# Apollo — Treino Inteligente com IA

Aplicativo web moderno e responsivo para criação e acompanhamento de treinos de academia com inteligência artificial (API Gemini), evolução de cargas, check-in corporal periódico opcional, instruções em vídeo curto e suporte a **tema escuro e claro**.

## Funcionalidades

- **Painel de Evolução (Dashboard):** KPIs de peso, `% gordura`, `% músculo` e volume recente com gráfico interativo.
- **Gerador de Treino IA:** Monta divisões semanais personalizadas a partir de sexo, idade, altura, peso, `% gordura`, `% músculo`, objetivo, dias/semana e nível. Funciona com a **API Gemini real** ou em **Modo Demo Local** caso nenhuma chave seja informada.
- **Execução do Treino:** Timer da sessão, tabela editável de cargas e repetições, selo automático de evolução comparado ao treino anterior, mini-gráfico de progressão por exercício e **vídeo curto em loop** com instruções passo a passo (+ link para YouTube Shorts).
- **Check-in Periódico Opcional:** Lembrete configurável (7, 14 ou 30 dias) sem bloquear o uso, com opção de recalibrar o treino.
- **Admin & Configurações:**
  - Seletor de modelo Gemini (`gemini-helium` padrão recomendado, `gemini-4-neon`, `gemini-3.5-flash-lite`)
  - Campo seguro para chave da API Gemini (salva apenas localmente no `localStorage`)
  - Alternância entre **Tema Escuro** e **Tema Claro**
  - Backup e restauração de dados em JSON

## Segurança da Chave API

Como o app é hospedado via GitHub Pages (front-end estático), **nunca coloque sua chave da API Gemini no código-fonte**. Informe-a na aba **Admin** do aplicativo; ela ficará salva exclusivamente no navegador (`localStorage`) do dispositivo.

## Desenvolvimento Local

```bash
npm install
npm run dev
```

## Publicação no GitHub Pages

O workflow em `.github/workflows/deploy.yml` faz o build e publica automaticamente a cada push na branch `main`.
No repositório, ative **Settings → Pages → Source: GitHub Actions**.
