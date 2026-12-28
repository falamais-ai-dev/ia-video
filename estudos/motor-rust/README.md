# pera-motor: motor de animação 3D próprio em Rust (conceito da versão 2.0)

Conceito de 10 s pedido pelo Sebastião em 28/12/2026 ("motor, animação, polimento, tudo: uma versão 2.0").
Renderiza na CPU, sem navegador, sem GPU e sem nenhum serviço pago. Só duas bibliotecas MIT/Apache (`glam`, `rayon`).

## Rodar
```
cargo build --release
./target/release/pera-motor                              # 10 s -> saida/conceito-10s.mp4 (sem som)
./target/release/pera-motor --quadro 7.2 --png q.png     # um quadro só, para conferir
./target/release/pera-motor --de 4 --ate 6               # um trecho
PERF=1 ./target/release/pera-motor --quadro 3 --png q.png  # tempo de cada etapa
```
Opções: `--ss 2` (antisserrilhado: 2 = 4 amostras por pixel), `--sombra 2048`, `--sem-ao`, `--w/--h`.
Precisa de `ffmpeg` no PATH (recebe os quadros crus e grava H.264).

## Velocidade (container da nuvem, 4 CPUs, sem placa de vídeo)
| | Remotion + Three.js (`nivel: nuvem`) | Remotion (`nuvem+`) | **pera-motor** |
|---|---|---|---|
| Resolução do 3D | 67% | 85% | **100% com 4 amostras por pixel** |
| Sombra macia / oclusão de ambiente | não / não | sim / sim | **sim / sim** |
| Tempo por quadro | ~0,55 s | ~2 s | **~0,25 s** |
| 10 s de vídeo | ~2 min 45 s | ~10 min | **~76 s** |

Etapas de um quadro típico: sombra 25 ms, visibilidade 70 ms, oclusão 37 ms, luz e cor 100 ms.

## Como funciona
- `mesh.rs`: geradores em código (caixa arredondada, esfera, cilindro, toro, torno para a pera).
- `raster.rs`: rasterizador paralelo por faixas. Mapa de sombra ortográfico com filtro 4x4 (sombra macia),
  buffer de visibilidade com superamostragem 2x2, oclusão de ambiente em meia resolução, luz de três pontos
  (sol quente, céu/chão, recorte frio), brilho de plástico (Blinn-Phong normalizado + Fresnel), tom fílmico ACES,
  saturação, aquecimento e vinheta. Pixel inteiro dentro de um triângulo é sombreado uma vez só.
- `anim.rs`: curva de ação (antecipação + passa do ponto + assenta), sobreposição por junta (olhos, corpo,
  cabeça, braço, antebraço), mola, ruído suave para pose viva e câmera na mão, piscada nas trocas.
- `cena.rs`: Ele (Sebastião criança: olhos azuis, cabelo castanho-escuro curto, camiseta cinza lisa) e a Perita,
  portados do `personagens-roblox.jsx` aprovado (mesmas medidas, cores e poses), sala, poeira, confete e o roteiro.

## O roteiro dos 10 s (5 ângulos)
1. 0 a 2,6 s: contra-plongée 3/4 com empurrão lento; Ele acena (braço sobe, antebraço atrasa e balança em arco).
2. 2,6 a 4,7 s: chicote para a direita; a Perita entra em 3 pulos em arco (agacha, estica, encolhe no pouso, poeira).
3. 4,7 a 6,6 s: soco de zoom no rosto de Ele, câmera inclinada; surpresa com pulinho.
4. 6,6 a 8,4 s: câmera no chão olhando para cima; a Perita encara o espectador com a lupa (olho gigante), Ele pensa ao fundo.
5. 8,4 a 10 s: grua abre e sobe; os dois comemoram com confete.

Som: efeitos CC0 de "100-cc0-sfx" e "100-cc0-sfx-2" por rubberduck (OpenGameArt.org), mixados à parte com ffmpeg.

## Personagens 2.0 (28/12/2026, em aprovação)
Pedido do Sebastião: sem braços soltos e com mais detalhe. O corpo agora é uma superfície implícita (`sdf.rs`), refeita
em cada quadro já na pose: ombro, cotovelo, punho e joelho dobram sem abrir. Continua estilizado, sem fotorrealismo.
- `pessoa.rs`: Ele e Ela. Mãos com cinco dedos e unhas, braços e pernas por cinemática inversa, pálpebras, lábios, dentes,
  língua, cabelo em mechas, camiseta oca com mangas e dobras, jeans com barra e costura, tênis com cadarço.
- `perita.rs`: pera com casca, cabo e folha com nervuras, luvas com dedos e lupa com vidro.
- `folha.rs` (folhas de modelo: `sh folhas.sh`) e `teste.rs` (movimento de 8 s: `pera-motor --teste --saida x.mp4 --sombra 1024`).
- Materiais novos em `raster.rs`: pele, malha, jeans, cabelo, olho, casca da pera e vidro.

O conceito de 10 s (`cena.rs`) ainda usa os bonecos de peças.

## Traço anime (28/12/2026, guardado: o canal escolheu o three-vrm para os personagens anime)
Pedido do Sebastião, a partir de uma imagem de referência; o rosto aprovado é o da "prévia 01", sem barba.
- `anime.rs`: rosto desenhado por pixel (olhos, boca, sobrancelha), cabelo em mechas chapadas com vento, proporções (`Porte`) e o clipe de 8 s.
- `toon.rs`: sombra em dois tons, traço colorido, fundo pintado em código, pétalas e luz estourada.
- Uso: `pera-motor --anime --saida x.mp4` (`--de`/`--ate` em segundos, `--quadro T` para uma imagem, `--barba`); `sh anime.sh saida.jpg t1 t2 ...`.
- Tempo medido no container de 4 núcleos: ~0,5 a 0,7 s por quadro em 1080x1920, com pose nova em todo quadro.

## Limites conhecidos (próximos passos da 2.0)
- Vidro simples, sem refração, só nos personagens 2.0; sem desfoque de movimento.
- Legenda e textos ainda não são desenhados pelo motor (hoje entrariam por cima, como no pipeline atual).
- O roteiro está em código; para virar ferramenta diária falta ler planos e poses de um arquivo (JSON) gerado a partir do roteiro.md.
