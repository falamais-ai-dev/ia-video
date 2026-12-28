# Personagens anime no three-vrm

- `Ele.vrm` e `Ela.vrm`: gerados por `monta.py` a partir de dois modelos do VRoid em CC0 (HairSample_Male e Sendagaya Shino). Roupa, cores, olhos, queixo e sorriso são refeitos pelo script. As fontes entram em `www/HM.vrm` e `www/SH.vrm`.
- Perita: `perita.js`. Não é arquivo VRM; é modelo próprio em three.js, com a mesma sombra MToon.
- Boca: `vozes.js`. `falas({ele:[alignment], ela:[...], per:[...]})` recebe o `alignment` do ElevenLabs (characters, character_start_times_seconds, character_end_times_seconds), com tempos já contados a partir do início do vídeo. Sem áudio, `ensaio()` simula o ritmo. As marcas entre colchetes são ignoradas. Testado com vozes candidatas: `python3 vozreal.py PASTA_DAS_AMOSTRAS` gera `voz.wav` e `voz-real.json`; depois `ROTEIRO=voz-real.json node clipe.js clip saida.mp4 3`. `confere.mjs` (rodar da pasta acima) compara a abertura da boca com o volume da voz.
- Cenários: `pera-motor --fundos PASTA` (motor em Rust) pinta `praca1..3.png`.
- Movimentos: `www/ual.glb` (Quaternius, CC0).

```
npm i
npx esbuild main.js --bundle --outfile=../www/b.js
node clipe.js still 0.9,4.2 saida      # quadros soltos
node clipe.js clip saida.mp4 3         # clipe, 3 processos
```

Medido em 28/12/2026: 312 quadros 1080x1920 em 56 a 64 s (0,18 a 0,20 s por quadro, 3 processos, sem placa de vídeo).

Os modelos (.vrm, .glb, .png) ficam em testes/personagens-anime/modelos-vrm/www, nos arquivos do projeto.
