#!/bin/sh
# uso: anime.sh saida.jpg t1 t2 ... (quadros do teste anime lado a lado)
o=$1; shift; a=""; n=$#
for t in "$@"; do ./target/release/pera-motor --anime --quadro $t --saida saida/a$t.png; a="$a -i saida/a$t.png"; done
ffmpeg -v error -y $a -filter_complex "hstack=$n,scale=2000:-1" $o
