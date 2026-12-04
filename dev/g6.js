let U=0,Z=1,
D=(c,w,o,q=[1],f=[],j=0,i,l,v)=>{w.map((v,i)=>q[i+1]=q[i]*v);
 for(i=0;i<99;)f[i++]=1;
 for(;l=c[j++];)for(i=0;i<99;i++)v=i>l?f[j*99-99+i-l-1]*q[i-1]/q[i-l-1]:0,f[j*99+i]=i?o?f[j*99+i-1]+v:Math.max(f[j*99+i-1],v):v;
 return[f,q]},
L=(c,w,o,n=w.length,k=c.length,[f,q]=D(c,w,o),[g]=D([...c].reverse(),[...w].reverse(),o),m=w.map(_=>0),j,s,l,v,t)=>{
 for(j=0;j<k;j++)for(l=c[j],s=0;s+l<=n;s++)for(v=f[j*99+s]*q[s+l]/q[s]*g[(k-1-j)*99+n-s-l],t=l;t--;)m[s+t]=o?m[s+t]+v:Math.max(m[s+t],v);
 return m.map(v=>v/f[k*99+n+1])},
P=f.readdirSync('/input');P.map((d,j)=>{let[[W,H],...C]=(f.readFileSync(`/input/${d}/puzzle.txt`)+'').trim().split('\n').map(l=>l.split(' ').map(Number).filter(Number)),
 S=W*H,N=2*S,r=1,t,o,m=Array(N).fill(1),a,y,n=300,Y=U+(2.7e8-U)/(10-j),
 X=C.map((_,k)=>[...Array(k<H?W:H)].map((_,i)=>k<H?k*W+i:i*W+k-H+S));
 for(;n--;U+=9*S)X.map((ix,k)=>L(C[k],ix.map(c=>m[(c+S)%N]),1).map((v,i)=>m[i=ix[i]]=Math.sqrt(m[i]*Math.min(1e3,Math.max(1e-3,v/(1-v)/m[(i+S)%N])))));
 for(;r&&U<Y;)for(y=m.map((v,i)=>(v*=m[(i+S)%N])/(1+v)*.3+.7*(Z=Z*48271%2147483647)/2**31),t=800;r&&t--&&U<Y;U+=S)
  a=Array(N).fill(0),X.map((ix,k)=>L(C[k],ix.map(c=>Math.exp(y[c])),0).map((v,i)=>a[ix[i]]=v>1-1e-9?1:0)),
  r=0,y=y.map((v,i)=>(r|=a[i]^a[o=(i+S)%N],v+(a[o]-(v+y[o])/2)/2));
 f.mkdirSync(d='/output/'+d,{recursive:!0});
 f.writeFileSync(d+'/solution.txt',a.slice(0,S).map((v,i)=>'.#'[v]+(i%W>W-2?'\n':'')).join(''))})
