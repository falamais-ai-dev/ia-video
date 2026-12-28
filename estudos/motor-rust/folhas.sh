#!/bin/sh
# gera a folha de modelo (frente, 3/4, perfil) e a de rostos e gestos
g() { o=$1; shift; i=0; a=""; for n in "$@"; do ./target/release/pera-motor --folha "$n" --png saida/f_$i.png --sombra 1024 --w 720 --h 1280 2>/dev/null; a="$a -i saida/f_$i.png"; i=$((i+1)); done
ffmpeg -v error -y $a -filter_complex "[0][1][2]hstack=3[a];[3][4][5]hstack=3[b];[6][7][8]hstack=3[c];[a][b][c]vstack=3" -q:v 2 $o; }
g saida/folha-corpo.jpg ele-corpo:0 ele-corpo:35 ele-corpo:90 ela-corpo:0 ela-corpo:35 ela-corpo:90 pera-corpo:0 pera-corpo:35 pera-corpo:90
g saida/folha-rostos.jpg ele-rosto:-25 ela-rosto:-20 pera-rosto:-20 ele-acena-acao:0 ele-pensa-acao:15 ele-surpreso-acao:0 ela-acena-acao:0 ela-comemora-acao:15 ela-rosto:60
