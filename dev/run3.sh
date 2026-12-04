#!/bin/bash
# usage: dev/run3.sh <unpacked src> <inputdir> <outdir>
D=$(cd "$(dirname "$0")" && pwd); M=$1; IN=$2; OUT=$3; rm -rf $OUT; mkdir -p $OUT; s=$(date +%s%N)
SHIM_IN=$IN SHIM_OUT=$OUT node -r $D/shim.js $D/runsrc.js $M; rc=$?
e=$(( ($(date +%s%N)-s)/1000000 ))
echo "$(node $D/check.mjs $IN $OUT) rc=$rc ${e}ms"
