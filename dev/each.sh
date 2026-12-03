#!/bin/bash
# usage: dev/each.sh <main> <inputdir> [timeout]
WK=${WK:-/projects/sandbox/work}; M=$1; IN=$2; T=${3:-20}
for d in $IN/i*; do id=$(basename $d); rm -rf $WK/e; mkdir -p $WK/e/$id; cp $d/puzzle.txt $WK/e/$id/
 s=$(date +%s.%N); MAKEFUN_INPUT_DIR=$WK/e MAKEFUN_OUTPUT_DIR=$WK/eo timeout $T node $M; rc=$?; e=$(date +%s.%N)
 echo "$id $(head -1 $d/puzzle.txt) rc=$rc $(echo "$e-$s"|bc)"; done
