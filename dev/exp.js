// exp.js puzzle.txt : experimental single-puzzle DnC driver. env knobs below. prints "R t" per restart, "OK work" on success.
let fs=require('fs'),e=process.env,Z=+(e.SEED||12345),
Q=new Float64Array(99),V=new Float64Array(99),B=new Uint8Array(99),G=new Float64Array(4e3),L=[],
TT=[],q=new Float64Array(99),g=new Float64Array(99),r=new Float64Array(99),A=new Float64Array(5e3),Bb=new Float64Array(5e3),
R=()=>(Z=Math.imul(Z,1103515245)+12345>>>0)/2**32,
K=v=>v<1e-9?1e-9:v>1-1e-9?1-1e-9:v,
F=(c,w,b,n)=>{let m=c.length,o=-1,i,j=0,l,v,s=n+1,e,h,u;
 for(i=0;i<n;i++)Q[i+1]=Q[i]+w[i];
 for(l of c)o+=l+1;o=n-o;
 for(L[0]=-1;j<m;j++){l=c[j];e=L[j+1]=L[j]+l+1;v=-1e18;h=j*s+s;
  for(i=e;i<=e+o;i++){u=(j?G[h-s+i-l-1]:0)+Q[i]-Q[i-l];if(u>v)v=u;G[h+i]=v}}
 b.fill(0,0,n);
 for(i=n;j;i-=l+1){l=c[--j];h=j*s+s;while(i>L[j+1]&&G[h+i]==G[h+i-1])i--;b.fill(1,i-l,i)}
 return b},
M=(c,p)=>{let n=p.length,m=c.length,s1=n+1,o=-1,i,j,l,s,e,x,v,t=TT;
 for(i=0;i<n;i++)q[i]=1-p[i];
 for(i=0;i<=n;i++)g[i]=0;
 A[0]=1;for(i=0;i<n;i++)A[i+1]=A[i]*q[i];
 for(l of c)o+=l+1;o=n-o;
 for(t[0]=0,j=0;j<m;j++)t[j+1]=t[j]+c[j]+1;
 for(j=0;j<m;j++){l=c[j];x=0;
  for(e=t[j]+l;e<=t[j]+l+o;e++){s=e-l;
   for(i=s,v=j?s?A[j*s1+s-1]*q[s-1]:0:A[s];i<e;)v*=p[i++];
   A[j*s1+s1+e]=x=x*q[e-1]+v}}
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
 return r};
let Ls=fs.readFileSync(process.argv[2],'utf8').trim().split('\n'),[W,H]=Ls[0].split(' ').map(Number),
 C=Ls.slice(1,1+W+H).map(l=>l.split(' ').map(Number).filter(x=>x));
let S=W*H,N=W+H,U=0,
 X=C.map((_,k)=>[...Array(k<H?W:H)].map((_,i)=>k<H?k*W+i:i*W+k-H)),
 A0=new Uint8Array(S),A1=new Uint8Array(S),m=[Array(S).fill(.5),Array(S).fill(.5)],k,t,a,b,y,z,u,
 CL=new Int8Array(S), // clamp: 0 free, 1 forced empty, 2 forced filled
 D=(x,o,g)=>{for(k=o*H;k<(o?N:H);k++){X[k].forEach((c,i)=>V[i]=CL[c]?(CL[c]==2?1e6:-1e6):(o?WC[c]:WR[c])*(2*x[c]-1)+LP*(2*b[c]-1));F(C[k],V,B,X[k].length);X[k].forEach((c,i)=>g[c]=B[i])}return g};
let VIOL=(g)=>{let v=0;for(let k=0;k<N;k++){let r=[],c=0;for(let ci of X[k]){if(g[ci])c++;else if(c){r.push(c);c=0}}if(c)r.push(c);if(r.join()!=C[k].join())v++}return v};
let WR=new Float64Array(S).fill(1),WC=new Float64Array(S).fill(1);
let PLG=e.PL?[...fs.readFileSync(e.PL,'utf8').replace(/\n/g,'')].map(c=>c=='#'?1:0):null;
let reps=0,bm=1e9,AB=+(e.AB||0),AT=+(e.AT||.01),QA=new Float64Array(S),DS=[],lastq=-1,LP=+(e.LP||0),BPC=+(e.BPC||9),TA=+(e.TA||1),dl=0,DM=+(e.DM||.5),ev=new Float64Array(S).fill(.5),cmb=(a,b)=>(a=K(a),b=K(b),a*b/(a*b+(1-a)*(1-b))),
 BP=sw=>{for(let t=0;t<sw;t++,U+=BPC*S,e.CV&&t%20==0&&console.log('cv',t,(dl/S).toExponential(2)),dl=0)X.map((ix,k)=>{let o=k<H?0:1,p=ix.map(c=>cmb(m[1-o][c],ev[c])),r=M(C[k],p);
  ix.map((c,i)=>{a=K(p[i]);b=K(r[i]);if(b==b){let ex=K(b*(1-a)/(b*(1-a)+a-a*b));if(TA!=1)ex=ex**TA/(ex**TA+(1-ex)**TA);let nv=(m[o][c]*(1-DM)+DM*ex);dl+=Math.abs(nv-m[o][c]);m[o][c]=nv}})});
 b=m[0].map((v,c)=>cmb(cmb(v,m[1][c]),ev[c]))};
if(e.AVG){let n0=+(e.SW0||300),na=+e.AVG,acc=new Float64Array(S);BP(n0-na);for(let j=0;j<na;j++){BP(1);for(let i=0;i<S;i++)acc[i]+=b[i]/na}b=[...acc]}else BP(+(e.SW0||300));
if(e.DEC){let RD=+e.DEC,FR=+(e.FR||.05),SWd=+(e.SWD||30),EVS=+(e.EVS||1e-3),fx=new Uint8Array(S);
 for(let rd=0;rd<RD;rd++){let idx=[...Array(S).keys()].filter(i=>!fx[i]&&Math.abs(b[i]-.5)<.499).sort((i,j)=>Math.abs(b[j]-.5)-Math.abs(b[i]-.5));
  if(!idx.length)break;let nf=Math.max(1,Math.ceil(FR*S));
  for(let c of idx.slice(0,nf)){fx[c]=1;ev[c]=b[c]>.5?1-EVS:EVS}
  BP(SWd);
  if(e.DV){let ac=0,cf=0;for(let i=0;i<S;i++){ac+=PLG?(b[i]>.5)==PLG[i]:0;cf+=Math.abs(b[i]-.5)>.49}console.log('dec',rd,idx.length,'acc',(ac/S).toFixed(3),'conf',(cf/S).toFixed(3),'U',U)}}}
if(PLG&&e.ORE){for(let i=0;i<S;i++)ev[i]=.5+ +e.ORE*((R()<+(e.OFL||0)?1-PLG[i]:PLG[i])-.5);BP(+(e.SWD||30))}
if(PLG&&e.MAP){let o='';for(let r=0;r<H;r++){for(let c=0;c<W;c++){let i=r*W+c,q=Math.abs(b[i]-.5)>.49;o+=((b[i]>.5)==PLG[i])?(q?'.':','):(q?'X':'x')}o+='\n'}console.log(o)}
if(PLG&&e.BPQ){let ac=0,cf=0,wc=0;for(let i=0;i<S;i++){ac+=(b[i]>.5)==PLG[i];if(Math.abs(b[i]-.5)>.49){cf++;wc+=(b[i]>.5)!=PLG[i]}}console.log('BPQ acc',(ac/S).toFixed(3),'conf',(cf/S).toFixed(3),'confwrong',wc);process.exit()}
if(e.WG){let g=+e.WG,ep=+(e.WE||.1);for(let i=0;i<S;i++){WR[i]=ep+Math.abs(2*m[0][i]-1)**g;WC[i]=ep+Math.abs(2*m[1][i]-1)**g}}

if(e.BD){ // BP decimation with exact propagation (M on 0/.5/1), no backtracking
 let g=new Float64Array(S).fill(.5),FRb=+(e.FR||.01),SWd=+(e.SWD||10),steps=0;
 const prop=()=>{let ch=1;while(ch){ch=0;for(let k=0;k<N;k++){let ix=X[k],p=ix.map(c=>g[c]);if(!p.some(v=>v==.5))continue;U+=ix.length;let r=M(C[k],p);
   for(let i=0;i<ix.length;i++){let v=r[i],c=ix[i];if(!(v==v))return 0;if(g[c]==.5){if(v<1e-9){g[c]=0;ch=1}else if(v>1-1e-9){g[c]=1;ch=1}}}}}return 1};
 for(;;steps++){
  if(!prop()){console.log('BD contradiction step',steps,'fixed',g.filter(v=>v!=.5).length,'U',U);break}
  let unk=[];for(let i=0;i<S;i++)if(g[i]==.5)unk.push(i);
  if(!unk.length){let gg=[...g];console.log('BD solved step',steps,'viol',VIOL(gg),'U',U);break}
  for(let i=0;i<S;i++)ev[i]=g[i]==.5?.5:g[i];
  BP(SWd);
  unk.sort((i,j)=>Math.abs(b[j]-.5)-Math.abs(b[i]-.5));
  for(let c of unk.slice(0,Math.max(1,Math.ceil(FRb*unk.length))))g[c]=b[c]>.5?1:0;
  if(e.DV)console.log('step',steps,'unk',unk.length,'U',U);
 }
 process.exit()}

if(e.BDFS){ // DFS: decisions ordered by BP belief, exact propagation, BP refresh every RF decisions
 let RF=+(e.RF||20),SWd=+(e.SWD||10),LIMU=+(e.LIM||1e8),nodes=0,fails=0;
 const prop=g=>{let ch=1;while(ch){ch=0;for(let k=0;k<N;k++){let ix=X[k],p=ix.map(c=>g[c]);if(!p.some(v=>v==.5)&&!e.CHK)continue;U+=ix.length;let r=M(C[k],p);
   for(let i=0;i<ix.length;i++){let v=r[i],c=ix[i];if(!(v==v))return 0;if(g[c]==.5){if(v<1e-9){g[c]=0;ch=1}else if(v>1-1e-9){g[c]=1;ch=1}}}}}return 1};
 let bb=b;
 const dfs=(g,d)=>{if(U>LIMU)return null;nodes++;if(!prop(g)){fails++;return null}
  let best=-1,bv=-1;for(let i=0;i<S;i++)if(g[i]==.5){let q=Math.abs(bb[i]-.5);if(q>bv){bv=q;best=i}}
  if(best<0)return g;
  if(d%RF==0){for(let i=0;i<S;i++)ev[i]=g[i]==.5?.5:g[i];BP(SWd);bb=b;best=-1,bv=-1;for(let i=0;i<S;i++)if(g[i]==.5){let q=Math.abs(bb[i]-.5);if(q>bv){bv=q;best=i}}}
  let v=bb[best]>.5?1:0;
  for(let w of [v,1-v]){let h=Float64Array.from(g);h[best]=w;let r=dfs(h,d+1);if(r)return r}
  return null};
 let r=dfs(new Float64Array(S).fill(.5),0);
 console.log('BDFS',r?'solved viol '+VIOL([...r]):'fail','nodes',nodes,'fails',fails,'U',U);
 process.exit()}

if(e.HC){ // hill-climb over evidence vectors, BP as decoder, VIOL(round b) as score
 let SG=+(e.SG||.1),SWh=+(e.SWD||30),RND=+(e.HC),evc=Float64Array.from(ev),cur=VIOL(b.map(v=>v>.5?1:0)),
  mc=[Float64Array.from(m[0]),Float64Array.from(m[1])],bc=[...b],best=cur;
 for(let it=0;it<RND;it++){
  for(let i=0;i<S;i++){let v=evc[i]+SG*(R()-.5);ev[i]=v<.3?.3:v>.7?.7:v}
  m=[Array.from(mc[0]),Array.from(mc[1])];BP(SWh);let v=VIOL(b.map(v=>v>.5?1:0));
  if(v<=cur){cur=v;evc=Float64Array.from(ev);mc=[Float64Array.from(m[0]),Float64Array.from(m[1])];bc=[...b]}
  if(it%10==0||v==0)console.log('hc',it,v,cur,'U',U,PLG?(b.reduce((s,x,i)=>s+((x>.5)==PLG[i]),0)/S).toFixed(3):'');
  if(cur==0)break}
 process.exit()}

const LV=(g,k)=>{let r=[],c=0;for(let ci of X[k]){if(g[ci])c++;else if(c){r.push(c);c=0}}if(c)r.push(c);return r.join()==C[k].join()};
const propG=g=>{let ch=1;while(ch){ch=0;for(let k=0;k<N;k++){let ix=X[k],p=ix.map(c=>g[c]);U+=ix.length;let r=M(C[k],p);
   for(let i=0;i<ix.length;i++){let v=r[i],c=ix[i];if(!(v==v))return 0;if(g[c]==.5){if(v<1e-9){g[c]=0;ch=1}else if(v>1-1e-9){g[c]=1;ch=1}}}}}return 1};
const REPAIR=(bb,TH,LIMr)=>{let g=new Float64Array(S),U0=U,nodes=0;for(let i=0;i<S;i++)g[i]=bb[i]>1-TH?1:bb[i]<TH?0:.5;
  let rb=bb.map(v=>v>.5?1:0);for(let k=0;k<N;k++)if(!LV(rb,k))for(let c of X[k])g[c]=.5;
  let free=g.filter(v=>v==.5).length;
  const dfs=g=>{if(U-U0>LIMr)return null;nodes++;if(!propG(g))return null;let best=-1,bv=-1;for(let i=0;i<S;i++)if(g[i]==.5){let q=Math.abs(bb[i]-.5);if(q>bv){bv=q;best=i}}
   if(best<0)return g;let v=bb[best]>.5?1:0;for(let w of [v,1-v]){let h=Float64Array.from(g);h[best]=w;let r=dfs(h);if(r)return r}return null};
  let r=dfs(g);return [r,free,nodes,U-U0]};
let BT=+(e.BT||.5),CP=+(e.CP||800),MX=+(e.MX||.3),CNT=+(e.CNT||20),MODE=e.MODE||'base',KS=+(e.KS||200),
 st=new Int32Array(S),pa=new Uint8Array(S),succ=0,TRC=+(e.TR||0);
const ok=()=>{for(let i=0;i<S;i++)if(A0[i]!=A1[i])return 0;return 1},mm=()=>{let c=0;for(let i=0;i<S;i++)if(A0[i]!=A1[i])c++;return c};
if(MODE=='bpfix'){let TH=+(e.TH||1e-6);for(let i=0;i<S;i++)CL[i]=b[i]>1-TH?2:b[i]<TH?1:0;if(e.ORC)for(let i=0;i<S;i++)if(CL[i])CL[i]=PLG[i]+1;console.log('fixed',CL.reduce((s,v)=>s+(v?1:0),0))}
if(e.RFX){for(let i=0;i<S;i++)if(R()<+e.RFX)CL[i]=PLG[i]+1}
if(e.DEC)console.log('decviol',VIOL(b.map(v=>v>.5?1:0)),'of',N);
for(let rs=0;rs<CNT;rs++){
 if(e.BL){let cf=0;for(let i=0;i<S;i++)cf+=Math.abs(b[i]-.5)>.49;console.log('BL',VIOL(b.map(v=>v>.5?1:0)),(cf/S).toFixed(3),(dl/S).toExponential(1),PLG?b.reduce((s,v,i)=>s+((v>.5)==PLG[i]),0)/S:0)}
 if(e.VT&&rs>0){let vb=VIOL(b.map(v=>v>.5?1:0));U+=S;if(vb>+e.VT){for(let i=0;i<S;i++)ev[i]=.5+ +(e.SNZ||.2)*(R()-.5);BP(+(e.SWD||30));continue}}
 let CPr=CP;if(e.VT2){let vb=VIOL(b.map(v=>v>.5?1:0));U+=S;if(vb>+e.VT2)CPr=+(e.CPL||150)}
 if(e.REP){let [r,free,nodes,uu]=REPAIR(b,+(e.RTH||.01),+(e.RLIM||3e6));console.log('REP',r?'OK viol '+VIOL([...r]):'fail','free',free,'nodes',nodes,'U',uu);if(r){console.log('OK',U);break}}
 let oy=y,oz=z;y=b.map(v=>MX*v+(1-MX)*R());z=b.map(v=>MX*v+(1-MX)*R());st.fill(0);if(e.PERT&&oy){let p=+e.PERT;y=y.map((v,i)=>p*v+(1-p)*oy[i]);z=z.map((v,i)=>p*v+(1-p)*oz[i])}
 if(e.IA){let A=+e.IA;y=y.map(v=>.5+A*(v-.5));z=z.map(v=>.5+A*(v-.5))}
 if(PLG&&e.PI){let NZ=+(e.NZ||.5);y=PLG.map(v=>(1-NZ)*v+NZ*R());z=PLG.map(v=>(1-NZ)*v+NZ*R())}
 if(MODE=='gs'){let GSV=+(e.GSV||1),ORD=e.ORD||'rc',ord=ORD=='rc'?[...Array(N).keys()]:[...Array(N).keys()].sort((p,q)=>(p<H?p/H:(p-H)/W)-(q<H?q/H:(q-H)/W)||p-q);
  D(y,0,A0);D(z,1,A1);
  for(t=0;t++<CP;U+=S){
   for(let k of ord){let o=k<H?0:1,x=o?z:y,g=o?A1:A0,ix=X[k],n=ix.length;
    for(let i=0;i<n;i++)V[i]=2*x[ix[i]]-1;F(C[k],V,B,n);
    for(let i=0;i<n;i++){let c=ix[i];g[c]=B[i];let q=(y[c]+z[c])/2;
     if(GSV==1){y[c]+=BT*(A1[c]-q);z[c]+=BT*(A0[c]-q)}else if(o)z[c]+=BT*(A0[c]-q);else y[c]+=BT*(A1[c]-q)}}
   if(TRC&&t%TRC==0)console.error('t',t,mm());
   if(ok())break}}
 else if(MODE=='direct'){let rr=new Float64Array(S);for(t=0;t++<CP;U+=S){a=D(y,0,A0);for(let i=0;i<S;i++)rr[i]=2*a[i]-y[i];u=D(rr,1,A1);if(ok())break;
  if(TRC&&t%TRC==0)console.error('t',t,mm());
  for(let i=0;i<S;i++)y[i]+=BT*(u[i]-a[i])}}
 else for(t=0;t++<CPr;U+=S){a=D(y,0,A0);u=D(z,1,A1);if(ok())break;
  if(TRC&&t%TRC==0)console.error('t',t,mm());
  if(AB&&t==AB&&mm()>AT*S){t=CP+1;break}
  if(e.KC&&t%+e.KC==0){for(let i=0;i<S;i++){let q=(y[i]+z[i])/2;q=q<0?0:q>1?1:q;ev[i]=.5+ +(e.EMC||.1)*(q-.5)}BP(+(e.SWC||5))}
  if(e.DUMP&&DS.length<30){let q=mm();if(q<=+(e.MR||20)&&q!=lastq){DS.push([[...a],[...u]]);lastq=q}}
  for(let i=0;i<S;i++){if(a[i]==u[i]&&a[i]==pa[i])st[i]++;else st[i]=0;pa[i]=a[i]}
  if(e.EVS=='best'){if(t==1)bm=1e9;let q=mm();if(q<bm){bm=q;for(let i=0;i<S;i++){let w=(y[i]+z[i])/2;QA[i]=w<0?0:w>1?1:w}}}
  if(e.EVS=='avg'){if(t==1)QA.fill(0);if(t>CP/2)for(let i=0;i<S;i++){let q=(y[i]+z[i])/2;QA[i]+=(q<0?0:q>1?1:q)/(CP/2)}}
  if(e.EVS=='pavg'){if(t==1)QA.fill(0);if(t>CP/2)for(let i=0;i<S;i++)QA[i]+=(a[i]+u[i])/CP}
  for(let i=0;i<S;i++){let n=(WR[i]*(2*a[i]-y[i])+WC[i]*(2*u[i]-z[i]))/(WR[i]+WC[i]);y[i]+=(n-a[i])*BT;z[i]+=(n-u[i])*BT}}
 let good=t<=CPr;
 console.log('R',good?t:-1,'dpl',PLG?PLG.reduce((s,v,i)=>s+(v!=A0[i]),0):-1,'mm',good?0:mm(),'clamped',CL.reduce((s,v)=>s+(v?1:0),0));
 if(good){succ++;console.log('OK',U);if(!e.ALL)break;CL.fill(0);continue}
 if(e.QACC&&PLG){let bins=[0,0,0,0,0],cor=[0,0,0,0,0];for(let i=0;i<S;i++){let q=(y[i]+z[i])/2;q=q<0?0:q>1?1:q;let k=Math.min(4,Math.floor(Math.abs(q-.5)*10));bins[k]++;cor[k]+=(q>.5)==PLG[i]}console.log('QACC',bins.map((n,k)=>n+':'+(cor[k]/n).toFixed(2)).join(' '))}
 if(e.MMX&&!good){let L=+e.MMX;for(let i=0;i<S;i++){let q=(y[i]+z[i])/2;q=q<0?0:q>1?1:q;m[0][i]=(1-L)*m[0][i]+L*q;m[1][i]=(1-L)*m[1][i]+L*q}BP(+(e.SWD||30))}
 if(e.VLO&&!good){let vb=VIOL(b.map(v=>v>.5?1:0));if(vb<=+e.VLO&&reps<+(e.KR||2)){reps++;continue}reps=0}
 if(e.EM&&!good){let LAM=+e.EM;if(e.FRESHM)m=[Array(S).fill(.5),Array(S).fill(.5)];for(let i=0;i<S;i++){let q=e.EVS=='au'?(A0[i]+A1[i])/2:e.EVS&&(e.EVS.includes('avg')||e.EVS=='best')?QA[i]:(y[i]+z[i])/2;q=q<0?0:q>1?1:q;let nv=.5+(e.ANTI&&rs%2?-LAM:LAM)*(q-.5)+(e.ENZ?+e.ENZ*(R()-.5):0);ev[i]=e.ACC?ev[i]*(1-+e.ACC)+nv*+e.ACC:nv}BP(+(e.SWD||30));if(PLG){let ac=0,cf=0;for(let i=0;i<S;i++){ac+=(b[i]>.5)==PLG[i];cf+=Math.abs(b[i]-.5)>.49}console.log('EMQ acc',(ac/S).toFixed(3),'conf',(cf/S).toFixed(3))}}
 if(MODE=='clamp'){ if(CL.some(v=>v))CL.fill(0); else {for(let i=0;i<S;i++)if(st[i]>=KS)CL[i]=a[i]+1;} }
}
console.log('succ',succ);if(e.DUMP)fs.writeFileSync(e.DUMP,JSON.stringify(DS));
