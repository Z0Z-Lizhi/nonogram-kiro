#!/bin/bash
# usage: dev/run.sh <main> <inputdir> <outdir>  -> "solved/10 bad-ids seconds"
M=$1; IN=$2; OUT=$3; rm -rf $OUT; mkdir -p $OUT; s=$(date +%s%N)
MAKEFUN_INPUT_DIR=$IN MAKEFUN_OUTPUT_DIR=$OUT node $M; rc=$?
e=$(( ($(date +%s%N)-s)/1000000 ))
echo "$(node $(dirname $0)/check.mjs $IN $OUT) rc=$rc ${e}ms"
