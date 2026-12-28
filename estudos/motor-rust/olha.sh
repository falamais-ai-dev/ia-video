#!/bin/sh
# uso: olha.sh saida.jpg largura nome:giro ...
o=$1; l=$2; shift 2; i=0; a=""; g=""
for n in "$@"; do ./target/release/pera-motor --folha "$n" --png saida/_$i.png --sombra 1024; a="$a -i saida/_$i.png"; i=$((i+1)); done
ffmpeg -v error -y $a -filter_complex "$( [ $i -gt 1 ] && echo hstack=$i, )scale=$l:-1" $o
