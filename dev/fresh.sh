#!/bin/bash
# usage: dev/fresh.sh <main> FROM TO  -> per-set results + summary
M=$1; F=${FRESH:-/projects/sandbox/work/fresh}; O=${OUTS:-/projects/sandbox/work/outs}
seq $2 $3 | xargs -P${PAR:-8} -I{} sh -c "echo s{} \$($(dirname $0)/${RUN:-run.sh} $M $F/s{}/input $O/s{})" | sort -V > $O.txt
cat $O.txt | awk '{print $1, $2, $3, $4}' | tr '\n' ';'; echo
echo "sets fully solved: $(grep -c ' 10/10' $O.txt)/$(wc -l < $O.txt)"
