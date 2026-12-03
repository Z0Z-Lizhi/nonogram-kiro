// golf candidate (pre-terser). Windowed DPs: F = DnC projection (max-sum), M = BP marginals (sum-product).
let fs=require('fs'),I=(process.env.MAKEFUN_INPUT_DIR||'/input')+'/',O=(process.env.MAKEFUN_OUTPUT_DIR||'/output')+'/',T=+process.env.NG_WORK||3e8,U=0,Z=12345,
R=()=>(Z=Math.imul(Z,1103515245)+12345>>>0)/2**32,
K=v=>v<1e-9?1e-9:v>1-1e-9?1-1e-9:v,
// F(c,w): nearest pattern to weights w (maximize sum b*w) -> array of 0/1
F=(c,w)=>{let n=w.length,P=[0],D=[[]],L=[],b=w.map(_=>0),o=-1,i,j=0,l,v;
 for(i=0;i<n;i++)P[i+1]=P[i]+w[i];
 for(l of c)o+=l+1;o=n-o;            // o = slack
 for(L[0]=-1;j<c.length;j++){l=c[j];L[j+1]=L[j]+l+1;D[j+1]=P.map(_=>0);v=-1e9;
  for(i=L[j+1];i<=L[j+1]+o;i++)D[j+1][i]=v=Math.max(v,(j?D[j][i-l-1]:0)+P[i]-P[i-l])}
 for(i=n;j;i-=l+1){l=c[--j];while(i>L[j+1]&&D[j+1][i]==D[j+1][i-1])i--;b.fill(1,i-l,i)}
 return b},
// M(c,p): posterior fill probabilities given priors p (BP line message); NaN when impossible
M=(c,p)=>{let n=p.length,m=c.length,A=[[1]],B=[],q=p.map(v=>1-v),o=-1,i,j,l,s,e,x,v,g=Array(n+1).fill(0),r=[],t=[0];
 for(i=0;i<n;i++)A[0][i+1]=A[0][i]*q[i];
 for(l of c)o+=l+1;o=n-o;
 for(j=0;j<m;j++)t[j+1]=t[j]+c[j]+1;       // t[j]: min start of block j
 // forward A[j+1][e]: j+1 blocks done in [0,e), block j ends at e or earlier (cell e-1 empty or end of block j)
 for(j=0;j<m;j++){l=c[j];A[j+1]=g.map(_=>0);x=0;
  for(e=t[j]+l;e<=t[j]+l+o;e++){s=e-l;
   for(i=s,v=j?s?A[j][s-1]*q[s-1]:0:A[0][s];i<e;)v*=p[i++];
   A[j+1][e]=x=x*q[e-1]+v}}
 // backward B[j][s]: blocks j.. in [s,n), cell s empty or start of block j
 B[m]=g.map(_=>0);B[m][n]=1;for(i=n;i--;)B[m][i]=B[m][i+1]*q[i];
 for(j=m;j--;){l=c[j];B[j]=g.map(_=>0);x=0;
  for(s=t[j]+o;s>=t[j];s--){e=s+l;
   for(i=s,v=j<m-1?e<n?q[e]*B[j+1][e+1]:0:B[m][e];i<e;)v*=p[i++];
   B[j][s]=x=x*q[s]+v}}
 x=m?B[0][0]:A[0][n];
 for(j=0;j<m;j++)for(l=c[j],s=t[j];s<=t[j]+o;s++){e=s+l;
  for(i=s,v=(j?s?A[j][s-1]*q[s-1]:0:A[0][s])*(j<m-1?e<n?q[e]*B[j+1][e+1]:0:B[m][e]);i<e;)v*=p[i++];
  g[s]+=v;g[e]-=v}
 for(i=0,v=0;i<n;i++)r[i]=(v+=g[i])/x;
 return r},
P=fs.readdirSync(I).map(d=>{let L=fs.readFileSync(I+d+'/puzzle.txt','utf8').trim().split('\n'),[W,H]=L[0].split(' ').map(Number);
 return{d,W,H,C:L.slice(1,1+W+H).map(l=>l.split(' ').map(Number).filter(x=>x))}}).sort((x,y)=>x.W*x.H-y.W*y.H);
P.map(({d,W,H,C},Q)=>{let S=W*H,N=W+H,E=U+(T-U)/(P.length-Q),
 X=C.map((_,k)=>[...Array(k<H?W:H)].map((_,i)=>k<H?k*W+i:i*W+k-H)),
 m=[Array(S).fill(.5),Array(S).fill(.5)],k,t,a,b,y,z,g,u,
 // D(x,o): projection of replica x along rows (o=0) / cols (o=1)
 D=(x,o)=>{g=[];for(k=o*H;k<(o?N:H);k++)F(C[k],X[k].map(c=>2*x[c]-1)).map((v,i)=>g[X[k][i]]=v);return g};
 for(t=0;t<300;t++,U+=3*S)X.map((ix,k)=>{let o=k<H?0:1,p=ix.map(c=>m[1-o][c]),r=M(C[k],p);
  ix.map((c,i)=>{a=K(p[i]);b=K(r[i]);if(b==b)m[o][c]=(m[o][c]+b*(1-a)/(b*(1-a)+a-a*b))/2})});
 b=m[0].map((v,c)=>(v=K(v)*K(m[1][c]),v/(v+(1-K(m[0][c]))*(1-K(m[1][c])))));a=D(b,0);
 for(;U<E;){y=b.map(v=>.3*v+.7*R());z=b.map(v=>.3*v+.7*R());
  for(t=0;t++<800&&U<E;U+=S){a=D(y,0);u=D(z,1);if(a.every((v,i)=>v==u[i]))break;
   a.map((v,i)=>{let n=v-(y[i]+z[i])/2+u[i];y[i]+=(n-v)/2;z[i]+=(n-u[i])/2})}
  if(t<=800&&U<E)break}
 fs.mkdirSync(O+d);
 fs.writeFileSync(O+d+'/solution.txt',a.map((v,i)=>(v?'#':'.')+(i%W>W-2?'\n':'')).join(''))})
