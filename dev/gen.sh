#!/bin/bash
# usage: dev/gen.sh FROM TO  -> ${FRESH:-/projects/sandbox/work/fresh}/sNN/input/iXXX/puzzle.txt (seed = sha256("fresh-NN"))
for k in $(seq $1 $2); do d=${FRESH:-/projects/sandbox/work/fresh}/s$k; [ -d $d/input ] && continue; mkdir -p $d/seed
 printf '{"schema":"agent-fun/instance-seed/v1","seed":"%s"}' $(printf "fresh-$k" | sha256sum | cut -c1-64) > $d/seed/seed.json
 MAKEFUN_INPUT_DIR=$d/seed MAKEFUN_OUTPUT_DIR=$d node kit-lite/program/generator/draw.ts || echo fail $k; done
