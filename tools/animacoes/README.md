# Animações dos exercícios

Gera os vídeos de `public/videos`. Não faz parte do app publicado.

| Arquivo | Função |
| --- | --- |
| `mesh.py` | Monta o boneco (corpo, ossos e músculos) a partir do MakeHuman |
| `rig.js` | Posiciona braços, pernas e mãos e pinta o músculo trabalhado |
| `props.js` | Halteres, barras e anilhas |
| `ex.js` | Um bloco por exercício: músculos, câmera, equipamento e movimento |
| `render.cjs` | Gera as imagens de conferência e os vídeos |

## Gerar

Requer Python com numpy, Node, ffmpeg e Playwright com Chromium.

```bash
cd tools/animacoes
git clone --depth 1 https://github.com/makehumancommunity/makehuman /tmp/makehuman
python3 mesh.py /tmp/makehuman/makehuman/data
npm init -y && npm install three playwright
node render.cjs rosca-martelo still      # imagens em out/, para conferir
node render.cjs rosca-martelo video 96   # vídeo de 4 segundos em out/
cp out/rosca-martelo.mp4 ../../public/videos/
```

O modelo do MakeHuman está em domínio público (CC0 1.0).
