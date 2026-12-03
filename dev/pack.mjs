// usage: node dev/pack.mjs [src=dev/solver.js] [out=main.ts]
// Minifies src with terser (installed in /projects/sandbox/work/node_modules, never in the repo), compresses it and
// writes a self-extracting main.ts. Two container formats are tried and the smaller one is kept:
//   b64: eval(''+require('zlib').brotliDecompressSync(Buffer.from('<base64>','base64')))
//   raw: a loader that reads its own file (__filename) and decompresses the bytes inside a trailing /*...*/ comment.
// The raw payload must not contain "*/" (it would end the comment); such candidates are skipped.
import {createRequire} from 'module';import fs from 'fs';import zlib from 'zlib';
const req=createRequire('/projects/sandbox/work/');const {minify}=req('terser');
const [src='dev/solver.js',out='main.ts']=process.argv.slice(2);
// the NG_WORK budget knob is for experiments only: the packed build always uses the default budget
const code=fs.readFileSync(src,'utf8').replace(/\+e\.NG_WORK\|\|/g,'');
const C=zlib.constants;
const br=m=>zlib.brotliCompressSync(Buffer.from(m),{params:{[C.BROTLI_PARAM_QUALITY]:11,[C.BROTLI_PARAM_LGWIN]:24,[C.BROTLI_PARAM_MODE]:C.BROTLI_MODE_TEXT,[C.BROTLI_PARAM_SIZE_HINT]:m.length}});
const df=m=>zlib.deflateRawSync(Buffer.from(m),{level:9,memLevel:9});
let best=null;
for(const passes of [1,2,3])for(const unsafe of [false,true]){
 const r=await minify(code,{toplevel:true,mangle:{toplevel:true},format:{comments:false},
  compress:{passes,unsafe,unsafe_math:unsafe,unsafe_arrows:unsafe,pure_getters:true,toplevel:true,ecma:2020}});
 const m=r.code.replace(/;$/,'');
 const cands=[];
 const z=br(m);
 if(0)cands.push({kind:'b64',buf:Buffer.from("eval(''+require('zlib').brotliDecompressSync(Buffer.from('"+z.toString('base64').replace(/=+$/,'')+"','base64')))")});
 for(const [fn,zz] of [['brotliDecompressSync',z],['inflateRawSync',df(m)]]){
  if(zz.includes('*/'))continue;
  // the offset N is the byte length of the loader itself; iterate because N's digit count changes the length
  let n=0,pre;
  for(;;){pre=`eval(''+require('zlib').${fn}((f=require('fs')).readFileSync(__filename).slice(${n})))/*`;if(n==Buffer.byteLength(pre))break;n=Buffer.byteLength(pre)}
  cands.push({kind:'raw-'+fn,buf:Buffer.concat([Buffer.from(pre),zz,Buffer.from('*/')])});
 }
 for(const c of cands){
  console.error(`passes=${passes} unsafe=${unsafe} min=${m.length} ${c.kind} file=${c.buf.length}`);
  if(!best||c.buf.length<best.buf.length)best={...c,m};
 }
}
if(process.env.RENAME){const {search}=await import('./rename.mjs');const r=search(best.m,+process.env.RENAME,+(process.env.SEED||1));console.error('rename',r.size);const z=br(r.code);let n=0,pre;for(;;){pre=`eval(''+require('zlib').brotliDecompressSync((f=require('fs')).readFileSync(__filename).slice(${n})))/*`;if(n==Buffer.byteLength(pre))break;n=Buffer.byteLength(pre)}
 const buf=Buffer.concat([Buffer.from(pre),z,Buffer.from('*/')]);if(!z.includes('*/')&&buf.length<best.buf.length){best={buf,m:r.code}}}
fs.writeFileSync(out,best.buf);fs.writeFileSync('/projects/sandbox/work/min_last.js',best.m);
console.error('chosen',best.kind,'main.ts bytes',best.buf.length);
