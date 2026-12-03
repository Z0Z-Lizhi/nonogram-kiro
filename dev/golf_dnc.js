// Experiment: golfed pure DnC (RRR) from uniform random starts, no BP. 809 B packed, but fresh-1..50 2/50 with the
// 800-iteration restart cap (4/24 on fresh-1..24 with caps 3000 or none). Source for dev/pack.mjs.
// F(c,ix,x,a): writes into a (at cells ix) the pattern for clue c maximizing the sum of x-.5 over filled cells.
// DP rows have stride 99: G[j*99+i] = best for blocks 0..j with block j ending before i; i runs over the slack window.
let f=require('fs'),e=process.env,I=e.MAKEFUN_INPUT_DIR||'/input',O=e.MAKEFUN_OUTPUT_DIR||'/output',U=0,Z=1,T=+e.NG_WORK||2e8,
G=new Float64Array(5e3),Q=new Float64Array(99),
R=_=>(Z=Z*48271%2147483647)/2**31,
F=(c,ix,x,a)=>{let n=ix.length,o=n+1,j=0,i,l,v,u,s=-1;
 for(l of c)o-=l+1;
 ix.map((c,i)=>Q[i+1]=Q[i]+x[c]-.5);
 for(;j<c.length;j++)for(l=c[j],s+=l+1,G[j*99+s-1]=v=-1e9,i=s;i<=s+o;i++)u=(j?G[j*99-99+i-l-1]:0)+Q[i]-Q[i-l],G[j*99+i]=v=u>v?u:v;
 for(i=n;j--;i--){for(;G[j*99+i]==G[j*99+i-1];)i--;for(l=c[j];l--;)a[ix[--i]]=1}},
P=f.readdirSync(I).sort();
P.map((d,j)=>{let[[W,H],...C]=(f.readFileSync(I+`/${d}/puzzle.txt`)+'').trim().split('\n').map(l=>l.split(' ').map(Number).filter(x=>x)),
 S=W*H,E=U+(T-U)/(P.length-j),r=1,t,a,u,y,z,x,
 X=C.map((_,k)=>[...Array(k<H?W:H)].map((_,i)=>k<H?k*W+i:i*W+k-H)),
 D=(x,o,a=Array(S).fill(0))=>X.map((ix,k)=>(k<H)^o&&F(C[k],ix,x,a))&&a;
 for(;r&&U<E;)for(y=[...Array(S)].map(R),z=y.map(R),t=800;r&&t--&&U<E;U+=S)
  a=D(y,0),u=D(z,1),r=0,a.map((v,i)=>{r|=v^u[i];x=(y[i]+z[i])/2;y[i]+=(u[i]-x)/2;z[i]+=(v-x)/2});
 f.mkdirSync(O+'/'+d,{recursive:!0});
 f.writeFileSync(O+`/${d}/solution.txt`,a.map((v,i)=>'.#'[v]+(i%W>W-2?'\n':'')).join(''))})
