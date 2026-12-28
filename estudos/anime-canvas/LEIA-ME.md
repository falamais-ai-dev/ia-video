# Anime em canvas (traço limpo, cor chapada)
Cena de 20 s "o ar no 18", 1080x1920, 30 fps, toda desenhada em código. Sem imagem pronta e sem cota.

- `npm i && node render.js` gera `cena-20s.mp4` (precisa de ffmpeg). `NUCLEOS=8` limita os processos.
- `node render.js foto 1.2 3.4` gera quadros parados em `fotos/`.
- `gente.js`: Ele, Ela e Perita, um desenho só de cada um, com paletas de tarde e de noite.
- `cenario.js` e `nuvem.js`: quarto, ar, cortinas, céu, pétalas e vento. `cenas.js`: planos, gestos e boca pela fala.
- O tempo vem do número do quadro e a semente é fixa: mudar um detalhe não muda o resto.
- `som.py` refaz `som.m4a`; as falas e a música ficam na pasta do projeto. Música: The Fridge Is Hungry, MrRar (CC0). Voz: ElevenLabs. Fonte: Montserrat (OFL).
