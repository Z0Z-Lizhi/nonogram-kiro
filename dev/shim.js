// node -r dev/shim.js main.ts : maps /input and /output to $SHIM_IN and $SHIM_OUT so a main.ts with fixed paths can be tested here
const fs=require('fs'),i=process.env.SHIM_IN,o=process.env.SHIM_OUT,m=p=>typeof p=='string'?p.replace(/^\/input/,i).replace(/^\/output/,o):p;
for(const k of ['readFileSync','readdirSync','mkdirSync','writeFileSync']){const g=fs[k];fs[k]=(p,...r)=>g(m(p),...r)}
