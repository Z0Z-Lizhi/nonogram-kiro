// Readable source of main.ts (v1). BP line marginals -> beliefs; then divide-and-concur (RRR) restarts from
// 0.3*belief + 0.7*random. Deterministic: LCG seed 12345, budget counted in work units (cells per iteration).
// F = DnC projection of one line (max-weight pattern DP), M = BP line message (sum-product forward-backward).
// Scratch buffers are shared typed arrays (no per-call allocation in the hot loops).
let F1=+(process.env.F1||.4),EM=+(process.env.EM||.1),SW=+(process.env.SWD||30),fs=require('fs'),I=(process.env.MAKEFUN_INPUT_DIR||'/input')+'/',O=(process.env.MAKEFUN_OUTPUT_DIR||'/output')+'/',T=+process.env.NG_WORK||2e8,U=0,Z=12345,
Q=new Float64Array(99),V=new Float64Array(99),B=new Uint8Array(99),G=new Float64Array(4e3),L=[],
TT=[],q=new Float64Array(99),g=new Float64Array(99),r=new Float64Array(99),A=new Float64Array(5e3),Bb=new Float64Array(5e3),
R=()=>(Z=Math.imul(Z,1103515245)+12345>>>0)/2**32,
K=v=>v<1e-9?1e-9:v>1-1e-9?1-1e-9:v,
// F(c,w,b,n): pattern for clue c on n cells maximizing sum b*w, written to b
F=(c,w,b,n)=>{let m=c.length,o=-1,i,j=0,l,v,s=n+1,e,h,u;
 for(i=0;i<n;i++)Q[i+1]=Q[i]+w[i];
 for(l of c)o+=l+1;o=n-o;            // o = slack
 for(L[0]=-1;j<m;j++){l=c[j];e=L[j+1]=L[j]+l+1;v=-1e9;h=j*s+s;
  for(i=e;i<=e+o;i++){u=(j?G[h-s+i-l-1]:0)+Q[i]-Q[i-l];if(u>v)v=u;G[h+i]=v}}
 b.fill(0,0,n);
 for(i=n;j;i-=l+1){l=c[--j];h=j*s+s;while(i>L[j+1]&&G[h+i]==G[h+i-1])i--;b.fill(1,i-l,i)}
 return b},
// M(c,p): posterior fill probabilities given priors p (BP line message); NaN when impossible. Returns shared r.
M=(c,p)=>{let n=p.length,m=c.length,s1=n+1,o=-1,i,j,l,s,e,x,v,t=TT;
 for(i=0;i<n;i++)q[i]=1-p[i];
 for(i=0;i<=n;i++)g[i]=0;
 A[0]=1;for(i=0;i<n;i++)A[i+1]=A[i]*q[i];
 for(l of c)o+=l+1;o=n-o;
 for(t[0]=0,j=0;j<m;j++)t[j+1]=t[j]+c[j]+1;   // t[j]: min start of block j
 // forward A[j+1][e]: blocks 0..j placed in [0,e)
 for(j=0;j<m;j++){l=c[j];x=0;
  for(e=t[j]+l;e<=t[j]+l+o;e++){s=e-l;
   for(i=s,v=j?s?A[j*s1+s-1]*q[s-1]:0:A[s];i<e;)v*=p[i++];
   A[j*s1+s1+e]=x=x*q[e-1]+v}}
 // backward B[j][s]: blocks j.. placed in [s,n)
 Bb[m*s1+n]=1;for(i=n;i--;)Bb[m*s1+i]=Bb[m*s1+i+1]*q[i];
 for(j=m;j--;){l=c[j];x=0;
  for(s=t[j]+o;s>=t[j];s--){e=s+l;
   for(i=s,v=j<m-1?e<n?q[e]*Bb[j*s1+s1+e+1]:0:Bb[m*s1+e];i<e;)v*=p[i++];
   Bb[j*s1+s]=x=x*q[s]+v}}
 x=m?Bb[0]:A[n];
 for(j=0;j<m;j++)for(l=c[j],s=t[j];s<=t[j]+o;s++){e=s+l;
  for(i=s,v=(j?s?A[j*s1+s-1]*q[s-1]:0:A[s])*(j<m-1?e<n?q[e]*Bb[j*s1+s1+e+1]:0:Bb[m*s1+e]);i<e;)v*=p[i++];
  g[s]+=v;g[e]-=v}
 for(i=0,v=0;i<n;i++)r[i]=(v+=g[i])/x;
 return r},
P=fs.readdirSync(I).map(d=>{let L=fs.readFileSync(I+d+'/puzzle.txt','utf8').trim().split('\n'),[W,H]=L[0].split(' ').map(Number);
 return{d,W,H,C:L.slice(1,1+W+H).map(l=>l.split(' ').map(Number).filter(x=>x))}}).sort((x,y)=>x.W*x.H-y.W*y.H);
// smallest first; each puzzle gets an equal share of the budget left, unused work carries over
SV=({d,W,H,C},sh)=>{let S=W*H,N=W+H,E=U+sh,
 X=C.map((_,k)=>[...Array(k<H?W:H)].map((_,i)=>k<H?k*W+i:i*W+k-H)),
 A0=new Uint8Array(S),A1=new Uint8Array(S),m=[Array(S).fill(.5),Array(S).fill(.5)],k,t,a,b,y,z,u,ev,J,BP,
 // D(x,o,g): projection of replica x along rows (o=0) / cols (o=1) into g
 D=(x,o,g)=>{for(k=o*H;k<(o?N:H);k++){X[k].forEach((c,i)=>V[i]=2*x[c]-1);F(C[k],V,B,X[k].length);X[k].forEach((c,i)=>g[c]=B[i])}return g};
 // BP: damped sweeps; m[o][c] = message from the line of orientation o into cell c; ev[c] = evidence (prior) on cell c
 ev=Array(S).fill(.5),J=(a,b)=>(a=K(a),b=K(b),a*b/(a*b+(1-a)*(1-b))),
 BP=n=>{for(t=0;t<n;t++,U+=3*S)X.map((ix,k)=>{let o=k<H?0:1,p=ix.map(c=>J(m[1-o][c],ev[c])),r=M(C[k],p);
  ix.map((c,i,_,a=K(p[i]),b=K(r[i]))=>{if(b==b)m[o][c]=(m[o][c]+b*(1-a)/(b*(1-a)+a-a*b))/2})});
  b=m[0].map((v,c)=>J(J(v,m[1][c]),ev[c]))};
 BP(300);a=D(b,0,A0);
 // RRR restarts (800-iteration cap) until row and column projections agree or the share is spent
 for(;U<E;){y=b.map(v=>.3*v+.7*R());z=b.map(v=>.3*v+.7*R());
  for(t=0;t++<800&&U<E;U+=S){a=D(y,0,A0);u=D(z,1,A1);if(a.every((v,i)=>v==u[i]))break;
   a.forEach((v,i)=>{let n=v-(y[i]+z[i])/2+u[i];y[i]+=(n-v)/2;z[i]+=(n-u[i])/2})}
  if(t<=800&&U<E)break;
  // failed restart: weak evidence from the DnC iterate moves BP to another fixed point for the next start
  ev=y.map((v,i)=>(v=(v+z[i])/2,.5+EM*((v<0?0:v>1?1:v)-.5)));BP(SW)}
 fs.mkdirSync(O+d,{recursive:!0});
 fs.writeFileSync(O+d+'/solution.txt',[...a].map((v,i)=>(v?'#':'.')+(i%W>W-2?'\n':'')).join(''));return u&&a.every((v,i)=>v==u[i])},
// pass 1: each puzzle gets a fraction F1 of its fair share; pass 2: the unsolved ones split what is left
P2=P.filter((p,Q)=>!SV(p,(T-U)/(P.length-Q)*F1));P2.map((p,Q)=>SV(p,(T-U)/(P2.length-Q)))
