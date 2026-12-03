// hill-climb over bijective renamings of single-letter identifiers (f, the loader's fs variable, stays) to minimize Brotli size
import zlib from 'zlib';
const C=zlib.constants;
export const br=m=>zlib.brotliCompressSync(Buffer.from(m),{params:{[C.BROTLI_PARAM_QUALITY]:11,[C.BROTLI_PARAM_LGWIN]:24,[C.BROTLI_PARAM_MODE]:C.BROTLI_MODE_TEXT,[C.BROTLI_PARAM_SIZE_HINT]:m.length}});
const TOK=/\.\.\.|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`|\.[A-Za-z_$][\w$]*|[A-Za-z_$][\w$]*|\d[\w.]*|[^]/g;
const pool=[...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_$'].filter(c=>c!='f');
export function parts(code){
 const out=[];
 for(const t of code.match(TOK)){
  if(t[0]=='`'){ // template: rename inside ${...}
   const seg=t.split(/(\$\{[^}]*\})/);
   for(const s of seg){if(s.startsWith('${')){out.push('${');out.push(...parts(s.slice(2,-1)));out.push('}')}else out.push(s)}
   out.push({tmpl:1}); // marker not needed
  } else out.push(t);
 }
 return out.filter(x=>typeof x=='string');
}
export function search(code,iters=3000,seed=1){
 // template literal pieces are kept verbatim except the inner identifiers, so the join below restores them
 const toks=parts(code);
 const isId=t=>/^[A-Za-z_$]$/.test(t)&&t!='f';
 const used=[...new Set(toks.filter(isId))];
 let map=Object.fromEntries(used.map(u=>[u,u]));
 const build=m=>toks.map(t=>isId(t)?m[t]:t).join('');
 let rnd=seed;const R=n=>{rnd=rnd*48271%2147483647;return rnd%n};
 let best=br(build(map)).length,cur=best;
 for(let i=0;i<iters;i++){
  const m={...map};const a=used[R(used.length)];let b;
  const inv=Object.fromEntries(Object.entries(m).map(([k,v])=>[v,k]));
  const nb=pool[R(pool.length)];
  const other=inv[nb];
  if(other!==undefined&&other!==a){const t=m[a];m[a]=nb;m[other]=t}else m[a]=nb;
  if(new Set(Object.values(m)).size<used.length)continue;
  const s=br(build(m)).length;
  if(s<=cur){cur=s;map=m}
 }
 return {code:build(map),size:cur};
}
