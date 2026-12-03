#!/bin/bash
# usage: dev/run2.sh <main with fixed /input,/output paths> <inputdir> <outdir>  (uses dev/shim.js)
M=$1; IN=$2; OUT=$3; rm -rf $OUT; mkdir -p $OUT; s=$(date +%s%N)
SHIM_IN=$IN SHIM_OUT=$OUT node -r $(dirname $0)/shim.js $M; rc=$?
e=$(( ($(date +%s%N)-s)/1000000 ))
echo "$(node $(dirname $0)/check.mjs $IN $OUT) rc=$rc ${e}ms"
