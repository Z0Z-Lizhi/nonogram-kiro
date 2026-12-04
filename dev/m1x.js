// FEAT-003 m1: minimal pure DnC, sin init, fixed paths. f is fs (bound by loader).
let e=process.env,U=0,T=2.7e8,G=new Float64Array(5e3),Q=new Float64Array(99),
F=(c,ix,x,a)=>{let n=ix.length,o=n+1,j=0,i,l,v,u,s=-1;
 for(l of c)o-=l+1;
 ix.map((c,i)=>Q[i+1]=Q[i]+x[c]-.5);
 for(;j<c.length;j++)for(l=c[j],s+=l+1,G[j*99+s-1]=v=-1e9,i=s;i<=s+o;i++)u=(j?G[j*99-99+i-l-1]:0)+Q[i]-Q[i-l],G[j*99+i]=v=u>v?u:v;
 for(i=n;j--;i--){for(;G[j*99+i]==G[j*99+i-1];)i--;for(l=c[j];l--;)a[ix[--i]]=1}},
P=f.readdirSync('/input');
P.map((d,j)=>{let[[W,H],...C]=(f.readFileSync(`/input/${d}/puzzle.txt`)+'').trim().split('\n').map(l=>l.split(' ').map(Number).filter(x=>x)),
 S=W*H,E=U+(T-U)/(P.length-j),r=1,t,a,u,y,z,x,k=0,
 X=C.map((_,k)=>[...Array(k<H?W:H)].map((_,i)=>k<H?k*W+i:i*W+k-H)),
 D=(x,o,a=Array(S).fill(0))=>X.map((ix,k)=>(k<H)^o&&F(C[k],ix,x,a))&&a;
 for(;r&&U<E;)for(y=[...Array(S)].map((_,i)=>(e.A*Math.sin(i*i+k++)+ +e.C)),z=y.map((_,i)=>(e.A*Math.sin(i*i+k++)+ +e.C)),t=+e.CAP;r&&t--&&U<E;U+=S)
  a=D(y,0),u=D(z,1),r=0,a.map((v,i)=>{r|=v^u[i];x=(y[i]+z[i])/2;y[i]+=(u[i]-x)*e.B;z[i]+=(v-x)*e.B});
 f.mkdirSync('/output/'+d,{recursive:!0});
 f.writeFileSync(`/output/${d}/solution.txt`,a.map((v,i)=>'.#'[v]+(i%W>W-2?'\n':'')).join(''))})
