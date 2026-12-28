#!/bin/sh
# uso: quadros.sh saida.jpg t1 t2 ... (quadros do teste de movimento lado a lado)
o=$1; shift; a=""; n=$#
for t in "$@"; do ./target/release/pera-motor --teste --quadro $t --saida saida/t$t.png; a="$a -i saida/t$t.png"; done
ffmpeg -v error -y $a -filter_complex "hstack=$n,scale=2000:-1" $o
