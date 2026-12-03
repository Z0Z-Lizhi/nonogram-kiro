// Experiment (rejected): golf.js with the exact HMM BP replaced by a sampled BP. F gets a mode h: h=1 runs the
// forward pass in log-sum-exp and draws a pattern by stochastic backtracking; each sweep samples every line,
// keeps a running posterior p (rate LR) and turns it into extrinsic log-odds w (stored +.5) for the other side.
// Result: 916 B packed, practice 9/10, fresh-1..24 0/24 (58/80 puzzles on fresh-1..8, about pure DnC's level),
// for LR .1/.03/.01 with 300/600/1500 sweeps. The sampler itself matches exact line marginals.
let f=require('fs'),e=process.env,I=e.MAKEFUN_INPUT_DIR||'/input',O=e.MAKEFUN_OUTPUT_DIR||'/output',U=0,Z=1,T=+e.NG_WORK||2e8,
G=new Float64Array(5e3),Q=new Float64Array(99),
R=_=>(Z=Z*48271%2147483647)/2**31,
F=(c,ix,y,a,o,h=0)=>{let n=ix.length,s=n+1,j=0,e=-1,i,l,v,u;for(l of c)s-=l+1;
 ix.map((c,i)=>Q[i+1]=Q[i]+y[c+o]-.5);
 for(;j<c.length;j++)for(l=c[j],e+=l+1,G[j*99+99+e]=v=-1e9,i=e;i<=e+s;i++)u=G[j*99+i-l]+Q[i]-Q[i-l],G[j*99+100+i]=v=(u>v?u:v)+(h&&Math.log1p(Math.exp(-Math.abs(u-v))));
 for(i=n;j--;i--){for(;h?R()<Math.exp(G[j*99+99+i]-G[j*99+100+i]):G[j*99+100+i]==G[j*99+99+i];)i--;for(l=c[j];l--;)a[ix[--i]+o]=1}},
P=f.readdirSync(I).sort();
P.map((d,j)=>{let[[W,H],...C]=(f.readFileSync(I+`/${d}/puzzle.txt`)+'').trim().split('\n').map(l=>l.split(' ').map(Number).filter(x=>x)),
 S=W*H,N=2*S,Y=U+(T-U)/(P.length-j),r=1,t=+e.BS||300,p=Array(N).fill(.5),w=Array(N).fill(.5),a,o,y,L=+e.LR||.1,
 X=C.map((_,k)=>[...Array(k<H?W:H)].map((_,i)=>k<H?k*W+i:i*W+k-H)),
 g=v=>.3*v+.7*R();
 for(;t--;U+=3*S)a=Array(N).fill(0),X.map((ix,k)=>F(C[k],ix,w,a,k<H?0:S,1)),p=p.map((v,i)=>v+(a[i]-v)*L),w=w.map((v,i)=>Math.log(p[o=(i+S)%N]/(1-p[o]))-w[o]+1);
 for(;r&&U<Y;)for(y=p.map(g),t=800;r&&t--&&U<Y;U+=S)
  a=Array(N).fill(0),X.map((ix,k)=>F(C[k],ix,y,a,k<H?0:S)),r=0,y=y.map((v,i)=>(r|=a[i]^a[o=(i+S)%N],v+(a[o]-(v+y[o])/2)/2));
 f.mkdirSync(O+'/'+d,{recursive:!0});
 f.writeFileSync(O+`/${d}/solution.txt`,a.slice(0,S).map((v,i)=>'.#'[v]+(i%W>W-2?'\n':'')).join(''))})
