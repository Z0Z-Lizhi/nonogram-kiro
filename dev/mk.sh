#!/bin/bash
# usage: dev/mk.sh SRC OUT : strips the +(e.KNOB||default) knobs (and the e=process.env binding), then packs SRC to OUT
D=$(cd "$(dirname "$0")" && pwd); t=/projects/sandbox/work/mk_$$.js
grep -v '^//' $1 | sed -E 's/\+\(e\.[A-Z]+\|\|([^)]*)\)/\1/g; s/e=process\.env,//' > $t
RENAME=${RENAME:-3000} SEED=${SEED:-4} node $D/pack.mjs $t $2 2>&1 | tail -1; rm -f $t
