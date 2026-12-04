// v4 algorithm (see golf3.js header), golfed further for size; fixed /input and /output paths (test with dev/run2.sh).
// f is the fs module, bound by the loader that pack.mjs writes.
let e=+process.env.EV||.05,D=+process.env.DM||2,U=0,Z=1,T=2.7e8,
G=new Float64Array(5e3),Q=new Float64Array(99),A=new Float64Array(1e4),B=new Float64Array(1e4),E=new Int8Array(299),
F=(c,ix,y,a)=>{let n=ix.length,s=n+1,j=0,e=-1,i,l,v,u;for(l of c)s-=l+1;
 ix.map((c,i)=>Q[i+1]=Q[i]+y[c]-.5);
 for(;j<c.length;j++)for(l=c[j],e+=l+1,G[j*99+99+e]=v=-1e9,i=e;i<=e+s;i++)u=G[j*99+i-l]+Q[i]-Q[i-l],G[j*99+100+i]=v=u>v?u:v;
 for(i=n;j--;i--){for(;G[j*99+100+i]==G[j*99+99+i];)i--;for(l=c[j];l--;)a[ix[--i]]=1}},
H=(c,p,A,s)=>{let t=0,d,x,k=99;E[k]=0;for(x of c){for(;x--;)E[++k]=1;E[++k]=0}
 for(;t<p.length;t++)for(d=0;d<=s;d++)x=E[t+100-d],A[t*99+d+100]=(A[t*99+d+1]+(x?0:A[t*99+d]))*(x?p[t]:1-p[t])},
M=(c,p)=>{let n=p.length,s=n+1,t=0,d,u,w,v,q,r=[];for(v of c)s-=v+1;H([...c].reverse(),[...p].reverse(),B,s);H(c,p,A,s);
 for(;t<n;r[t++]=(u/=q*q)/(u+w/(1-q)/(1-q)))for(u=w=d=0,q=p[t];d<=s;d++)v=A[t*99+d+100]*B[(n-t)*99+s-d+1],E[t+100-d]?u+=v:w+=v;return r};
J=(a,b)=>a*b/(a*b+(1-a)*(1-b));A[1]=B[1]=1;
V=(d,Y)=>{let[[W,H],...C]=(f.readFileSync(`/input/${d}/puzzle.txt`)+'').trim().split('\n').map(l=>l.split(' ').map(Number).filter(Number)),
 S=W*H,N=2*S,r=1,t,m=Array(N).fill(.5),q=[...m],a,o,y,b,
 X=C.map((_,k)=>[...Array(k<H?W:H)].map((_,i)=>k<H?k*W+i:i*W+k-H+S)),
 g=v=>.3*v+.7*(Z=Z*48271%2147483647)/2**31,
 Q=n=>{for(;n--;U+=9*S)X.map((ix,k)=>{M(C[k],ix.map(c=>J(m[(c+S)%N],q[c]))).map((v,i)=>m[i=ix[i]]=(m[i]*(D-1)+(v==v?v:m[i]))/D*(1-2e-9)+1e-9)});
  b=m.map((v,i)=>J(J(v,m[(i+S)%N]),q[i]))};
 for(Q(300);r&&U<Y;q=y.map((v,i)=>(v=(v+y[(i+S)%N])/2,v>1?.5+e:v<0?.5-e:.5-e+v*2*e)),Q(30))for(y=b.map(g),t=800;r&&t--&&U<Y;U+=S)
  a=Array(N).fill(0),X.map((ix,k)=>F(C[k],ix,y,a)),r=0,y=y.map((v,i)=>(r|=a[i]^a[o=(i+S)%N],v+(a[o]-(v+y[o])/2)/2));
 f.mkdirSync(d='/output/'+d,{recursive:!0});
 f.writeFileSync(d+'/solution.txt',a.slice(0,S).map((v,i)=>'.#'[v]+(i%W>W-2?'\n':'')).join(''));return r};
P=f.readdirSync('/input');for(k of[.4,1])P=P.filter((d,j)=>V(d,U+(T-U)/(P.length-j)*k))
