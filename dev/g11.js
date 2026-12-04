// FEAT-003 g11: g10 with the DP op chosen by a flag (o=1 sum, 0 max) for speed. g10: g9 with v4's two-pass budget. g9: g8 plus v4's evidence feedback: after each failed restart the DnC iterate becomes weak evidence q (odds)
// and BP runs 30 more sweeps.
let U=0,Z=1,e=process.env,K=+(e.K||9),T=+(e.T||2.2e8),A=new Float64Array(1e4),B=new Float64Array(1e4),
D=(c,w,o,f,n=w.length,s=n+1,q=[1],j=0,i,l,v,e=0)=>{w.map((v,i)=>q[i+1]=q[i]*v);for(l of c)s-=l+1;
 for(i=0;i<=s;)f[i++]=1;
 for(;l=c[j++];)for(e+=l+1,f[j*99+e-1]=0,i=e;i<=e+s;i++)v=f[j*99-99+i-l-1]*q[i-1]/q[i-l-1],f[j*99+i]=o?f[j*99+i-1]+v:v>f[j*99+i-1]?v:f[j*99+i-1];
 return[q,n,j-1,s]},
V=(d,Y)=>{let[[W,H],...C]=(f.readFileSync(`/input/${d}/puzzle.txt`)+'').trim().split('\n').map(l=>l.split(' ').map(Number).filter(Number)),
 S=W*H,N=2*S,r=1,t,o,m=Array(N).fill(1),E=Array(S).fill(1),a,y,b,
 X=C.map((_,k)=>[...Array(k<H?W:H)].map((_,i)=>k<H?k*W+i:i*W+k-H+S));
 Q=n=>{for(;n--;U+=K*S)X.map((ix,h)=>{let c=C[h],w=ix.map(c=>m[(c+S)%N]*E[c%S]),[q,n,k,x]=D(c,w,1,A),z=w.map(_=>0),j,s,l,v,t,e=0;D([...c].reverse(),[...w].reverse(),1,B);
  for(j=0;j<k;e+=l+1,j++)for(l=c[j],s=e;s<=e+x;s++)for(v=A[j*99+s]*q[s+l]/q[s]*B[(k-1-j)*99+n-s-l],t=l;t--;)z[s+t]+=v;
  z.map((v,i)=>m[i=ix[i]]=Math.sqrt(m[i]*Math.min(+(e.CL||1e3),Math.max(1/+(e.CL||1e3),v/(A[k*99+n+1]-v)/m[(i+S)%N]/E[i%S]))))});
 b=m.map((v,i)=>(v*=m[(i+S)%N]*E[i%S])/(1+v))};
 for(Q(+(e.BP||300));r&&U<Y;E=y.slice(0,S).map((v,i)=>(v=(v+y[i+S])/2,v>1?1.22:v<0?.82:.82+v*.4)),Q(+(e.BQ||30)))for(y=b.map(v=>v*.3+.7*(Z=Z*48271%2147483647)/2**31),t=+(e.CAP||800);r&&t--&&U<Y;U+=S)
  a=Array(N).fill(0),X.map((ix,h)=>{let[q,n,k]=D(C[h],ix.map(c=>Math.exp(y[c])),0,A),i=n+1,l;for(;k;)if(A[k*99+i]==A[k*99+i-1])i--;else for(l=C[h][--k],i--;l--;)a[ix[--i]]=1}),
  r=0,y=y.map((v,i)=>(r|=a[i]^a[o=(i+S)%N],v+(a[o]-(v+y[o])/2)/2));
 f.mkdirSync(d='/output/'+d,{recursive:!0});
 f.writeFileSync(d+'/solution.txt',a.slice(0,S).map((v,i)=>'.#'[v]+(i%W>W-2?'\n':'')).join(''));return r};
P=f.readdirSync('/input');for(k of[+(e.PA||.4),1])P=P.filter((d,j)=>V(d,U+(T-U)/(P.length-j)*k))
