#!/bin/bash
# usage: env KNOBS dev/sw.sh SRC A B -> total solved puzzles over sets A..B
D=$(cd "$(dirname "$0")" && pwd)
OUTS=/projects/sandbox/work/outs_sw$$ RUN=run3.sh $D/fresh.sh $1 $2 $3 >/dev/null
awk '{split($2,a,"/");s+=a[1];n+=10;if(a[1]==10)f++}END{print s"/"n" sets "f+0}' /projects/sandbox/work/outs_sw$$.txt
