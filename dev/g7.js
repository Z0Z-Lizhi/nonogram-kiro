// FEAT-003 g7: D = forward DP over (blocks placed j, prefix length i) in product form, o = sum (BP) or Math.max (DnC).
// BP line marginals from D on the line and on the reversed line; DnC projection by backtracking D in max mode.
let U=0,Z=1,e=process.env,K=+(e.K||9),T=+(e.T||2.7e8),
D=(c,w,o,n=w.length,q=[1],f=[],j=0,i,l,v)=>{w.map((v,i)=>q[i+1]=q[i]*v);
 for(i=0;i<=n+1;)f[i++]=1;
 for(;l=c[j++];)for(i=0;i<=n+1;i++)v=i>l?f[j*99-99+i-l-1]*q[i-1]/q[i-l-1]:0,f[j*99+i]=i?o(f[j*99+i-1],v):v;
 return[f,q,n,j-1]},
P=f.readdirSync('/input');P.map((d,j)=>{let[[W,H],...C]=(f.readFileSync(`/input/${d}/puzzle.txt`)+'').trim().split('\n').map(l=>l.split(' ').map(Number).filter(Number)),
 S=W*H,N=2*S,r=1,t,o,m=Array(N).fill(1),a,y,n=+(e.BP||300),Y=U+(T-U)/(10-j),
 X=C.map((_,k)=>[...Array(k<H?W:H)].map((_,i)=>k<H?k*W+i:i*W+k-H+S));
 for(;n--;U+=K*S)X.map((ix,h)=>{let c=C[h],w=ix.map(c=>m[(c+S)%N]),[f,q,n,k]=D(c,w,(a,b)=>a+b),[g]=D([...c].reverse(),[...w].reverse(),(a,b)=>a+b),z=w.map(_=>0),j,s,l,v,t;
  for(j=0;j<k;j++)for(l=c[j],s=0;s+l<=n;s++)for(v=f[j*99+s]*q[s+l]/q[s]*g[(k-1-j)*99+n-s-l],t=l;t--;)z[s+t]+=v;
  z.map((v,i)=>m[i=ix[i]]=Math.sqrt(m[i]*Math.min(1e3,Math.max(1e-3,v/(f[k*99+n+1]-v)/m[(i+S)%N]))))});
 for(;r&&U<Y;)for(y=m.map((v,i)=>(v*=m[(i+S)%N])/(1+v)*.3+.7*(Z=Z*48271%2147483647)/2**31),t=800;r&&t--&&U<Y;U+=S)
  a=Array(N).fill(0),X.map((ix,h)=>{let[f,q,n,k]=D(C[h],ix.map(c=>Math.exp(y[c])),Math.max),i=n+1;for(;k;)if(f[k*99+i]==f[k*99+i-1])i--;else for(l=C[h][--k],i--;l--;)a[ix[--i]]=1}),
  r=0,y=y.map((v,i)=>(r|=a[i]^a[o=(i+S)%N],v+(a[o]-(v+y[o])/2)/2));
 f.mkdirSync(d='/output/'+d,{recursive:!0});
 f.writeFileSync(d+'/solution.txt',a.slice(0,S).map((v,i)=>'.#'[v]+(i%W>W-2?'\n':'')).join(''))})
