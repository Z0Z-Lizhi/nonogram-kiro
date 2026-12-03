// v4 (source for dev/pack.mjs, which strips the NG_WORK knob): BP (300 damped sweeps) gives beliefs b, then DnC/RRR
// restarts from .3*b+.7*random, 800-iteration cap; after each failed restart the DnC iterate becomes weak evidence
// (.45..55) and BP runs 30 more sweeps (Q). Budget T work units (cells per DnC iteration, 9 per cell per BP sweep,
// which is about its real cost), in two passes: every puzzle (id order) first gets .4 of an equal share of what is
// left, then the unsolved ones split the rest.
// Per-cell arrays have length N=2S: index c for the row side, c+S for the column side (o = 0 or S).
// F(c,ix,y,a,o): sets a[cell+o]=1 on the pattern for clue c maximizing the sum of y[cell+o]-.5 over filled cells
//   (block-end DP over the slack window s; G row j at j*99+100, row -1 is the never-written zeros at 1..99).
// H(c,p,A,s): forward pass of the clue's pattern HMM (E at offset 99: 0 gap, 1 filled) by time t and stay count d
//   (state t-d), A[t*99+d+1]; row 0 is the constant start row (A[1]=1). States past the pattern's end or before its
//   start only ever meet zeros of the other direction, so they need no masking.
// M(c,p): extrinsic fill probabilities of one line, from H on the line and on the reversed line.
let f=require('fs'),e=process.env,I=e.MAKEFUN_INPUT_DIR||'/input',O=e.MAKEFUN_OUTPUT_DIR||'/output',U=0,Z=1,T=+e.NG_WORK||2.7e8,
G=new Float64Array(5e3),Q=new Float64Array(99),A=new Float64Array(1e4),B=new Float64Array(1e4),E=new Int8Array(299),
R=_=>(Z=Z*48271%2147483647)/2**31,
F=(c,ix,y,a,o)=>{let n=ix.length,s=n+1,j=0,e=-1,i,l,v,u;for(l of c)s-=l+1;
 ix.map((c,i)=>Q[i+1]=Q[i]+y[c+o]-.5);
 for(;j<c.length;j++)for(l=c[j],e+=l+1,G[j*99+99+e]=v=-1e9,i=e;i<=e+s;i++)u=G[j*99+i-l]+Q[i]-Q[i-l],G[j*99+100+i]=v=u>v?u:v;
 for(i=n;j--;i--){for(;G[j*99+100+i]==G[j*99+99+i];)i--;for(l=c[j];l--;)a[ix[--i]+o]=1}},
H=(c,p,A,s)=>{let t=0,d,x,k=99;E[k]=0;for(x of c){for(;x--;)E[++k]=1;E[++k]=0}
 for(;t<p.length;t++)for(d=0;d<=s;d++)x=E[t+100-d],A[t*99+d+100]=(A[t*99+d+1]+(x?0:A[t*99+d]))*(x?p[t]:1-p[t])},
M=(c,p)=>{let n=p.length,s=n+1,t=0,d,u,w,v,q,r=[];for(v of c)s-=v+1;H([...c].reverse(),[...p].reverse(),B,s);H(c,p,A,s);
 for(;t<n;r[t++]=(u/=q*q)/(u+w/(1-q)/(1-q)))for(u=w=d=0,q=p[t];d<=s;d++)v=A[t*99+d+100]*B[(n-t)*99+s-d+1],E[t+100-d]?u+=v:w+=v;return r};
J=(a,b)=>a*b/(a*b+(1-a)*(1-b));A[1]=B[1]=1;
V=(d,Y)=>{let[[W,H],...C]=(f.readFileSync(I+`/${d}/puzzle.txt`)+'').trim().split('\n').map(l=>l.split(' ').map(Number).filter(x=>x)),
 S=W*H,N=2*S,r=1,t,m=Array(N).fill(.5),q=[...m],a,o,y,b,
 X=C.map((_,k)=>[...Array(k<H?W:H)].map((_,i)=>k<H?k*W+i:i*W+k-H)),
 g=v=>.3*v+.7*R(),
 Q=n=>{for(;n--;U+=9*S)X.map((ix,k)=>{o=k<H?0:S;M(C[k],ix.map(c=>J(m[c+S-o],q[c]))).map((v,i)=>m[i=ix[i]+o]=(m[i]+(v==v?v:m[i]))/2*(1-2e-9)+1e-9)});
  b=m.map((v,i)=>J(J(v,m[(i+S)%N]),q[i]))};
 for(Q(300);r&&U<Y;q=y.map((v,i)=>(v=(v+y[(i+S)%N])/2,v>1?.55:v<0?.45:.45+v/10)),Q(30))for(y=b.map(g),t=800;r&&t--&&U<Y;U+=S)
  a=Array(N).fill(0),X.map((ix,k)=>F(C[k],ix,y,a,k<H?0:S)),r=0,y=y.map((v,i)=>(r|=a[i]^a[o=(i+S)%N],v+(a[o]-(v+y[o])/2)/2));
 f.mkdirSync(O+'/'+d,{recursive:!0});
 f.writeFileSync(O+`/${d}/solution.txt`,a.slice(0,S).map((v,i)=>'.#'[v]+(i%W>W-2?'\n':'')).join(''));return r};
// pass 1: every puzzle gets 0.4 of an equal share of what is left; pass 2: the unsolved ones split the rest
P=f.readdirSync(I);P.filter((d,j)=>V(d,U+(T-U)/(P.length-j)*.4)).map((d,j,L)=>V(d,U+(T-U)/(L.length-j)))
