// FEAT-003 size floor probe: input parse, line index lists, output only (no solving)
f.readdirSync('/input').map(d=>{let[[W,H],...C]=(f.readFileSync(`/input/${d}/puzzle.txt`)+'').trim().split('\n').map(l=>l.split(' ').map(Number).filter(Number)),S=W*H,a=Array(2*S).fill(0),
 X=C.map((_,k)=>[...Array(k<H?W:H)].map((_,i)=>k<H?k*W+i:i*W+k-H+S));
 f.mkdirSync(d='/output/'+d,{recursive:!0});
 f.writeFileSync(d+'/solution.txt',a.slice(0,S).map((v,i)=>'.#'[v]+(i%W>W-2?'\n':'')).join(''))})
