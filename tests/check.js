// Onafhankelijke controles per spel, los van de engines:
//   valid(P, ctx)      → '' als de opgeslagen oplossing aan alle regels voldoet, anders een foutmelding
//   count(P, ctx, cap) → {n, complete}: aantal oplossingen (tot cap) met eigen brute force; complete=false als de
//                        zoekgrens is bereikt (dan weten we het niet zeker). null = niet beschikbaar voor dit spel.
const nb=(R,C,i,diag)=>{const r=Math.floor(i/C),c=i%C,o=[];for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){if(!dr&&!dc)continue;if(!diag&&dr&&dc)continue;const rr=r+dr,cc=c+dc;if(rr>=0&&cc>=0&&rr<R&&cc<C)o.push(rr*C+cc)}return o};
const PC=m=>{let k=0;for(;m;m&=m-1)k++;return k};
const LIMIT=+(process.env.BRUTE_LIMIT||3e6);

// ---------- Tectonic: elk gebied van k vakjes heeft 1..k, gelijke cijfers raken elkaar nergens (ook niet schuin)
const tectonic={
  valid(P){const n=P.R*P.C,s=P.solution;
    for(const cells of P.regions){const v=cells.map(i=>s[i]).sort((a,b)=>a-b);if(v.some((x,k)=>x!==k+1))return 'gebied zonder 1..'+cells.length}
    for(let i=0;i<n;i++){if(P.givens[i]&&P.givens[i]!==s[i])return 'gegeven cijfer klopt niet';if(nb(P.R,P.C,i,true).some(j=>s[j]===s[i]))return 'gelijke buren'}
    return ''},
  count(P,ctx,cap=2){const n=P.R*P.C,g=P.givens.slice(),N8=[...Array(n).keys()].map(i=>nb(P.R,P.C,i,true));let found=0,nodes=0;
    const cands=i=>{const reg=P.regions[P.reg[i]];let m=((1<<(reg.length+1))-1)&~1;for(const j of reg)if(g[j])m&=~(1<<g[j]);for(const j of N8[i])if(g[j])m&=~(1<<g[j]);return m};
    const rec=()=>{if(found>=cap||++nodes>LIMIT)return;let bi=-1,bm=0,bc=99;
      for(let i=0;i<n;i++){if(g[i])continue;const m=cands(i),c=PC(m);if(!c)return;if(c<bc){bc=c;bi=i;bm=m;if(c===1)break}}
      if(bi<0){found++;return}
      for(let v=1;v<=5;v++)if(bm>>v&1){g[bi]=v;rec();g[bi]=0;if(found>=cap)return}};
    rec();return {n:found,complete:nodes<=LIMIT}}
};

// ---------- Binair: evenveel 0 als 1 per rij/kolom, nooit drie gelijk naast/onder elkaar, geen gelijke rijen/kolommen
const binair={
  valid(P){const n=P.n,s=P.solution;
    for(let a=0;a<n;a++){const row=[],col=[];for(let b=0;b<n;b++){row.push(s[a*n+b]);col.push(s[b*n+a])}
      for(const L of [row,col]){if(L.filter(x=>x===1).length*2!==n)return 'niet evenveel 0 en 1';for(let k=2;k<n;k++)if(L[k]===L[k-1]&&L[k]===L[k-2])return 'drie gelijk'}}
    const rows=new Set(),cols=new Set();for(let a=0;a<n;a++){let r='',c='';for(let b=0;b<n;b++){r+=s[a*n+b];c+=s[b*n+a]}rows.add(r);cols.add(c)}
    if(rows.size!==n||cols.size!==n)return 'twee gelijke rijen of kolommen';
    if(P.givens.some((g,i)=>g>=0&&g!==s[i]))return 'gegeven klopt niet';return ''},
  count(P,ctx,cap=2){const n=P.n,rows=[];
    for(let m=0;m<1<<n;m++){if(PC(m)*2!==n)continue;let ok=true;for(let i=2;i<n;i++){const a=m>>i&1;if(a===(m>>(i-1)&1)&&a===(m>>(i-2)&1)){ok=false;break}}if(ok)rows.push(m)}
    const fit=[...Array(n).keys()].map(r=>rows.filter(m=>{for(let c=0;c<n;c++){const g=P.givens[r*n+c];if(g>=0&&(m>>c&1)!==g)return false}return true}));
    const ch=[],ones=new Array(n).fill(0);let found=0,nodes=0;
    const rec=r=>{if(found>=cap||++nodes>LIMIT)return;
      if(r===n){const cols=new Set();for(let c=0;c<n;c++){let m=0;for(let k=0;k<n;k++)m|=(ch[k]>>c&1)<<k;cols.add(m)}if(cols.size===n)found++;return}
      for(const m of fit[r]){if(ch.slice(0,r).includes(m))continue;let ok=true;
        for(let c=0;c<n;c++){const v=m>>c&1,o=ones[c]+v;if(o*2>n||(r+1-o)*2>n||(r>=2&&(ch[r-1]>>c&1)===v&&(ch[r-2]>>c&1)===v)){ok=false;break}}
        if(!ok)continue;ch[r]=m;for(let c=0;c<n;c++)ones[c]+=m>>c&1;rec(r+1);for(let c=0;c<n;c++)ones[c]-=m>>c&1}};
    rec(0);return {n:found,complete:nodes<=LIMIT}}
};

// ---------- Hashi: bruggen recht tussen eilanden (0, 1 of 2), aantal per eiland klopt, niet kruisen, alles verbonden
function hashiEdges(P){const {W,isl}=P,at=new Map();isl.forEach((p,i)=>at.set(p.r*W+p.c,i));const E=[];
  isl.forEach((p,i)=>{for(let c=p.c+1;c<W;c++){const j=at.get(p.r*W+c);if(j!==undefined){E.push({a:i,b:j,h:1,r:p.r,c1:p.c,c2:c});break}}
    for(let r=p.r+1;r<P.H;r++){const j=at.get(r*W+p.c);if(j!==undefined){E.push({a:i,b:j,h:0,c:p.c,r1:p.r,r2:r});break}}});
  const X=E.map(()=>[]);for(let x=0;x<E.length;x++)for(let y=0;y<E.length;y++){const e=E[x],f=E[y];if(!e.h||f.h)continue;
    if(f.c>e.c1&&f.c<e.c2&&e.r>f.r1&&e.r<f.r2){X[x].push(y);X[y].push(x)}}
  return {E,X}}
const hashiConnected=(P,E,val)=>{const n=P.isl.length,seen=new Uint8Array(n),st=[0];seen[0]=1;let k=1;
  while(st.length){const i=st.pop();E.forEach((e,x)=>{if(!val[x])return;const j=e.a===i?e.b:e.b===i?e.a:-1;if(j>=0&&!seen[j]){seen[j]=1;k++;st.push(j)}})}return k===n};
const hashi={
  valid(P){const {E,X}=hashiEdges(P),s=P.sol;if(s.length!==E.length)return 'aantal verbindingen past niet';
    if(s.some(v=>v<0||v>2))return 'brug van meer dan 2';
    const sum=new Array(P.isl.length).fill(0);E.forEach((e,x)=>{sum[e.a]+=s[x];sum[e.b]+=s[x]});
    if(P.isl.some((p,i)=>sum[i]!==p.n))return 'aantal bruggen bij een eiland klopt niet';
    for(let x=0;x<E.length;x++)if(s[x])for(const y of X[x])if(s[y])return 'bruggen kruisen';
    return hashiConnected(P,E,s)?'':'niet alles verbonden'},
  count(P,ctx,cap=2){const {E,X}=hashiEdges(P),n=P.isl.length,val=new Int8Array(E.length).fill(-1),rem=P.isl.map(p=>p.n);
    const byIsl=[...Array(n)].map(()=>[]);E.forEach((e,x)=>{byIsl[e.a].push(x);byIsl[e.b].push(x)});let found=0,nodes=0;
    const feasible=i=>{let cap2=0;for(const x of byIsl[i])if(val[x]<0&&!X[x].some(y=>val[y]>0))cap2+=Math.min(2,rem[E[x].a===i?E[x].b:E[x].a]);return cap2>=rem[i]};
    const rec=x=>{if(found>=cap||++nodes>LIMIT)return;
      if(x===E.length){if(rem.every(r=>r===0)&&hashiConnected(P,E,Array.from(val)))found++;return}
      const e=E[x];
      for(let v=0;v<=2;v++){if(v>rem[e.a]||v>rem[e.b])break;if(v&&X[x].some(y=>val[y]>0))break;
        val[x]=v;rem[e.a]-=v;rem[e.b]-=v;
        if(feasible(e.a)&&feasible(e.b))rec(x+1);
        val[x]=-1;rem[e.a]+=v;rem[e.b]+=v}};
    rec(0);return {n:found,complete:nodes<=LIMIT}}
};

// ---------- Hanjie: de getallen zijn de lengtes van de zwarte blokken per rij/kolom
const runs=a=>{const o=[];let k=0;for(const v of a){if(v)k++;else if(k){o.push(k);k=0}}if(k)o.push(k);return o};
const hanjie={
  valid(P){const {W,H,sol}=P;for(let r=0;r<H;r++)if(JSON.stringify(runs(sol.slice(r*W,r*W+W)))!==JSON.stringify(P.rows[r]))return 'rij '+r+' klopt niet';
    for(let c=0;c<W;c++)if(JSON.stringify(runs([...Array(H).keys()].map(r=>sol[r*W+c])))!==JSON.stringify(P.cols[c]))return 'kolom '+c+' klopt niet';return ''},
  count(P,ctx,cap=2){const {W,H}=P;
    const pats=P.rows.map(cl=>{const out=[];const rec=(pos,k,m)=>{if(k===cl.length){out.push(m);return}const rest=cl.slice(k+1).reduce((a,b)=>a+b+1,0);
      for(let s=pos;s+cl[k]+rest<=W;s++){let mm=m;for(let x=0;x<cl[k];x++)mm|=1<<(s+x);rec(s+cl[k]+1,k+1,mm)}};rec(0,0,0);return out});
    const blk=new Int8Array(W),run=new Int8Array(W);let found=0,nodes=0;
    const rec=r=>{if(found>=cap||++nodes>LIMIT)return;
      if(r===H){for(let c=0;c<W;c++){const done=run[c]?blk[c]+1:blk[c];if(done!==P.cols[c].length||(run[c]&&run[c]!==P.cols[c][blk[c]]))return}found++;return}
      for(const m of pats[r]){const sb=Int8Array.from(blk),sr=Int8Array.from(run);let ok=true;
        for(let c=0;c<W&&ok;c++){const cl=P.cols[c];
          if(m>>c&1){if(blk[c]>=cl.length||run[c]+1>cl[blk[c]])ok=false;else run[c]++}
          else if(run[c]){if(run[c]!==cl[blk[c]])ok=false;else{blk[c]++;run[c]=0}}
          // past de rest van de kolom nog in de rijen die over zijn?
          if(ok&&cl.slice(blk[c]).reduce((a,b)=>a+b+1,0)-1-run[c]>H-r-1)ok=false}
        if(ok)rec(r+1);blk.set(sb);run.set(sr)}};
    rec(0);return {n:found,complete:nodes<=LIMIT}}
};

// ---------- Zeeslag: vloot recht, raakt elkaar nergens, aantallen per rij/kolom, cadeauvakjes kloppen
function zeeShips(n,s){const ships=[],seen=new Uint8Array(n*n);
  for(let i=0;i<n*n;i++){if(!s[i]||seen[i])continue;const cells=[i];seen[i]=1;
    for(let k=0;k<cells.length;k++){const j=cells[k];for(const q of nb(n,n,j,false))if(s[q]&&!seen[q]){seen[q]=1;cells.push(q)}}
    ships.push(cells)}return ships}
const zeeslag={
  valid(P){const {n,sol}=P;
    for(let a=0;a<n;a++){let r=0,c=0;for(let b=0;b<n;b++){r+=sol[a*n+b];c+=sol[b*n+a]}if(r!==P.rows[a]||c!==P.cols[a])return 'aantal per rij/kolom'}
    for(let i=0;i<n*n;i++)if(sol[i]){const r=Math.floor(i/n),c=i%n;for(const [dr,dc] of [[-1,-1],[-1,1],[1,-1],[1,1]]){const rr=r+dr,cc=c+dc;if(rr>=0&&cc>=0&&rr<n&&cc<n&&sol[rr*n+cc])return 'schepen raken schuin'}}
    const ships=zeeShips(n,sol);for(const sh of ships){const rs=new Set(sh.map(i=>Math.floor(i/n))),cs=new Set(sh.map(i=>i%n));if(rs.size>1&&cs.size>1)return 'schip niet recht'}
    if(JSON.stringify(ships.map(s=>s.length).sort())!==JSON.stringify(P.fleet.slice().sort()))return 'vloot klopt niet';
    const S=(r,c)=>r>=0&&c>=0&&r<n&&c<n&&sol[r*n+c]===1;
    for(const k in P.given){const t=P.given[k],r=Math.floor(k/n),c=k%n;if((t==='W')!==!sol[k])return 'cadeauvakje klopt niet';
      const L=S(r,c-1),Rt=S(r,c+1),U=S(r-1,c),D=S(r+1,c);
      const shape=!L&&!Rt&&!U&&!D?'O':(L&&Rt)||(U&&D)?'M':Rt?'L':L?'R':D?'U':'D';
      if(t!=='W'&&t!==shape)return 'vorm van cadeauvakje klopt niet'}
    return ''},
  count(P,ctx,cap=2){const {n}=P,N=n*n,s=new Int8Array(N).fill(-1),maxS=Math.max(...P.fleet);let found=0,nodes=0;
    for(const k in P.given)s[k]=P.given[k]==='W'?0:1;
    const at=(r,c)=>r<0||c<0||r>=n||c>=n?0:s[r*n+c];
    const rowS=new Int8Array(n),colS=new Int8Array(n),rowU=new Int8Array(n).fill(n),colU=new Int8Array(n).fill(n);
    for(let i=0;i<N;i++)if(s[i]>=0){const r=Math.floor(i/n),c=i%n;rowU[r]--;colU[c]--;if(s[i]){rowS[r]++;colS[c]++}}
    const okAt=i=>{const r=Math.floor(i/n),c=i%n;if(rowS[r]>P.rows[r]||colS[c]>P.cols[c]||rowS[r]+rowU[r]<P.rows[r]||colS[c]+colU[c]<P.cols[c])return false;
      if(s[i]===1){for(const [dr,dc] of [[-1,-1],[-1,1],[1,-1],[1,1]])if(at(r+dr,c+dc)===1)return false;
        let h=1;for(let k=c-1;at(r,k)===1;k--)h++;for(let k=c+1;at(r,k)===1;k++)h++;let v=1;for(let k=r-1;at(k,c)===1;k--)v++;for(let k=r+1;at(k,c)===1;k++)v++;
        if(h>maxS||v>maxS||(h>1&&v>1))return false}return true};
    const rec=i=>{if(found>=cap||++nodes>LIMIT)return;
      if(i===N){const sol=Array.from(s);if(zeeslag.valid(Object.assign({},P,{sol}))==='')found++;return}
      if(s[i]>=0){if(okAt(i))rec(i+1);return}
      const r=Math.floor(i/n),c=i%n;
      for(const v of [0,1]){s[i]=v;rowU[r]--;colU[c]--;if(v){rowS[r]++;colS[c]++}
        if(okAt(i))rec(i+1);
        rowU[r]++;colU[c]++;if(v){rowS[r]--;colS[c]--}s[i]=-1}};
    rec(0);return {n:found,complete:nodes<=LIMIT}}
};

// ---------- Codekraker: elk getal één eigen letter, alle woorden bestaan, cadeauletters kloppen
const codekraker={
  valid(P,ctx){const dict=new Set(ctx.run('CK_WORDS'));const letters=Object.values(P.key);if(new Set(letters).size!==letters.length)return 'twee getallen met dezelfde letter';
    for(const k in P.given)if(P.key[k]!==P.given[k])return 'cadeauletter klopt niet';
    const slots=ctx.run(`slotsOf(${P.W},${P.H},${JSON.stringify(P.cells)})`);
    for(const sl of slots){const w=sl.map(i=>P.key[P.cells[i]]).join('');if(!dict.has(w))return 'geen woord: '+w}
    return ''},
  count:null
};

// ---------- Sudoku
const sudoku={
  valid(P){const s=P.solution;for(let u=0;u<27;u++){const cells=[];for(let k=0;k<9;k++)cells.push(u<9?u*9+k:u<18?k*9+(u-9):(Math.floor((u-18)/3)*3+Math.floor(k/3))*9+((u-18)%3)*3+k%3);
      if(new Set(cells.map(i=>s[i])).size!==9||cells.some(i=>s[i]<1||s[i]>9))return 'rij/kolom/blok niet 1..9'}
    if(P.givens.some((g,i)=>g&&g!==s[i]))return 'gegeven klopt niet';return ''},
  count(P,ctx,cap=2){const g=P.givens.slice();let found=0,nodes=0;
    const cand=i=>{const r=Math.floor(i/9),c=i%9,br=r-r%3,bc=c-c%3;let m=0x3fe;for(let k=0;k<9;k++){m&=~(1<<g[r*9+k]);m&=~(1<<g[k*9+c]);m&=~(1<<g[(br+Math.floor(k/3))*9+bc+k%3])}return m&0x3fe};
    const rec=()=>{if(found>=cap||++nodes>LIMIT)return;let bi=-1,bm=0,bc=99;
      for(let i=0;i<81;i++){if(g[i])continue;const m=cand(i),c=PC(m);if(!c)return;if(c<bc){bc=c;bi=i;bm=m;if(c===1)break}}
      if(bi<0){found++;return}for(let v=1;v<=9;v++)if(bm>>v&1){g[bi]=v;rec();g[bi]=0;if(found>=cap)return}};
    rec();return {n:found,complete:nodes<=LIMIT}}
};

// ---------- Wie deed het?: regels van het spel zelf (mdValid); alle plaatsingen opsommen
const moord={
  valid(P,ctx){return ctx.run(`(()=>{const P=${JSON.stringify(P)};return mdValid(P,mdGeom(P),P.sol)})()`)?'':'oplossing breekt een regel of aanwijzing'},
  count(P,ctx,cap=2){return ctx.run(`(()=>{const P=${JSON.stringify(P)},G=mdGeom(P),N=P.N,M=P.people.length;
    const allowed=P.people.map((_,p)=>{const out=[];for(let i=0;i<N*N;i++){if(P.obj[i]&&!MD.OBJ[P.obj[i]].walk)continue;
      if(P.clues.every(c=>c.p!==p||BIN[c.t]||c.t==='alone'||unaryOK(P,G,c,i)))out.push(i)}return out});
    const pos=new Array(M).fill(-1),ur=new Uint8Array(N),uc=new Uint8Array(N);let found=0,nodes=0;
    const rec=p=>{if(found>=${cap}||++nodes>${LIMIT})return;if(p===M){if(mdValid(P,G,pos))found++;return}
      for(const i of allowed[p]){const r=Math.floor(i/N),c=i%N;if(ur[r]||uc[c])continue;ur[r]=uc[c]=1;pos[p]=i;rec(p+1);ur[r]=uc[c]=0;pos[p]=-1}};
    rec(0);return {n:found,complete:nodes<=${LIMIT}}})()`)}
};

// ---------- Tentje-boompje: aantallen per rij/kolom, tenten raken elkaar niet, elke boom een eigen tent ernaast
function tentMatch(n,trees,tent){const N=n*n,own=new Int32Array(N).fill(-1);let seen;
  const tr=t=>{for(const j of nb(n,n,t,false)){if(!tent[j]||seen[j])continue;seen[j]=1;if(own[j]<0||tr(own[j])){own[j]=t;return true}}return false};
  return trees.every(t=>{seen=new Uint8Array(N);return tr(t)})}
const tent={
  valid(P){const {n,trees,sol}=P,isT=new Set(trees);let k=0;
    for(let a=0;a<n;a++){let r=0,c=0;for(let b=0;b<n;b++){r+=sol[a*n+b];c+=sol[b*n+a]}if(r!==P.rows[a]||c!==P.cols[a])return 'aantal per rij/kolom'}
    for(let i=0;i<n*n;i++)if(sol[i]){k++;if(isT.has(i))return 'tent op een boom';if(nb(n,n,i,true).some(j=>sol[j]))return 'tenten raken elkaar'}
    if(k!==trees.length)return 'niet evenveel tenten als bomen';
    return tentMatch(n,trees,sol)?'':'niet elke boom heeft een eigen tent'},
  count(P,ctx,cap=2){const {n}=P,N=n*n,isT=new Uint8Array(N);P.trees.forEach(t=>isT[t]=1);
    const allowed=[];for(let r=0;r<n;r++){let m=0;for(let c=0;c<n;c++){const i=r*n+c;if(!isT[i]&&nb(n,n,i,false).some(j=>isT[j]))m|=1<<c}allowed.push(m)}
    const masks=P.rows.map((k,r)=>{const o=[];for(let m=0;m<1<<n;m++)if(!(m&~allowed[r])&&!(m&m<<1)&&PC(m)===k)o.push(m);return o});
    const col=new Array(n).fill(0),ch=[];let found=0,nodes=0;const full=(1<<n)-1;
    const rec=r=>{if(found>=cap||++nodes>LIMIT)return;
      if(r===n){if(col.some((v,c)=>v!==P.cols[c]))return;const t=new Uint8Array(N);ch.forEach((m,rr)=>{for(let c=0;c<n;c++)if(m>>c&1)t[rr*n+c]=1});if(tentMatch(n,P.trees,t))found++;return}
      const prev=r?ch[r-1]:0,block=(prev|prev<<1|prev>>1)&full;
      for(const m of masks[r]){if(m&block)continue;let ok=true;for(let c=0;c<n;c++)if(m>>c&1&&++col[c]>P.cols[c])ok=false;
        if(ok)for(let c=0;c<n;c++)if(P.cols[c]-col[c]>Math.ceil((n-r-1)/2)){ok=false;break}
        if(ok){ch[r]=m;rec(r+1)}for(let c=0;c<n;c++)if(m>>c&1)col[c]--;if(found>=cap)return}};
    rec(0);return {n:found,complete:nodes<=LIMIT}}
};

// ---------- Kakuro: elke som klopt en heeft geen dubbele cijfers
function kkRunsOwn(W,H,blk){const R=[];
  for(let r=0;r<H;r++)for(let c=1;c<W;c++){const i=r*W+c;if(blk[i]||!blk[i-1])continue;const cells=[];for(let k=c;k<W&&!blk[r*W+k];k++)cells.push(r*W+k);R.push({cells,key:(i-1)*2})}
  for(let c=0;c<W;c++)for(let r=1;r<H;r++){const i=r*W+c;if(blk[i]||!blk[i-W])continue;const cells=[];for(let k=r;k<H&&!blk[k*W+c];k++)cells.push(k*W+c);R.push({cells,key:(i-W)*2+1})}
  return R}
const kakuro={
  valid(P){const R=kkRunsOwn(P.W,P.H,P.blk);
    for(const r of R){const v=r.cells.map(i=>P.sol[i]);if(new Set(v).size!==v.length||v.some(x=>x<1||x>9))return 'dubbel cijfer in een som';
      if(v.reduce((a,b)=>a+b,0)!==P.sums[r.key])return 'som klopt niet';if(r.cells.length<2)return 'som van één vakje'}
    return Object.keys(P.sums).length===R.length?'':'aantal sommen klopt niet'},
  count(P,ctx,cap=2){const {W,H,blk}=P,N=W*H,R=kkRunsOwn(W,H,blk),cr=[...Array(N)].map(()=>[]);R.forEach((r,x)=>r.cells.forEach(i=>cr[i].push(x)));
    const combos=[...Array(10)].map(()=>[...Array(46)].map(()=>[]));for(let m=1;m<512;m++){let s=0;for(let d=0;d<9;d++)if(m>>d&1)s+=d+1;combos[PC(m)][s].push(m)}
    const val=new Uint8Array(N);let found=0,nodes=0;
    const candOf=i=>{let m=511;for(const x of cr[i]){const r=R[x];let pm=0;for(const j of r.cells)if(val[j])pm|=1<<(val[j]-1);let a=0;for(const c of combos[r.cells.length][P.sums[r.key]]||[])if((c&pm)===pm)a|=c&~pm;m&=a}return m};
    const rec=()=>{if(found>=cap||++nodes>LIMIT)return;let bi=-1,bm=0,bc=99;
      for(let i=0;i<N;i++){if(blk[i]||val[i])continue;const m=candOf(i),c=PC(m);if(!c)return;if(c<bc){bc=c;bi=i;bm=m;if(c===1)break}}
      if(bi<0){found++;return}for(let d=0;d<9;d++)if(bm>>d&1){val[bi]=d+1;rec();val[bi]=0;if(found>=cap)return}};
    rec();return {n:found,complete:nodes<=LIMIT}}
};

// ---------- Calcudoku: Latijns vierkant en elke kooi geeft zijn uitkomst
const cageOK=(cg,v)=>cg.op==='='?v[0]===cg.t:cg.op==='+'?v.reduce((a,b)=>a+b,0)===cg.t:cg.op==='x'?v.reduce((a,b)=>a*b,1)===cg.t:cg.op==='-'?v.length===2&&Math.abs(v[0]-v[1])===cg.t:v.length===2&&Math.max(...v)===cg.t*Math.min(...v);
const calcudoku={
  valid(P){const {n,sol}=P;for(let a=0;a<n;a++){const r=new Set(),c=new Set();for(let b=0;b<n;b++){r.add(sol[a*n+b]);c.add(sol[b*n+a])}if(r.size!==n||c.size!==n)return 'rij/kolom niet 1..n'}
    if(sol.some(v=>v<1||v>n))return 'cijfer buiten 1..n';
    const cov=new Uint8Array(n*n);for(const cg of P.cages){cg.cells.forEach(i=>cov[i]++);if(!cageOK(cg,cg.cells.map(i=>sol[i])))return 'kooi '+cg.t+cg.op+' klopt niet'}
    return cov.every(x=>x===1)?'':'kooien overlappen of laten gaten'},
  count(P,ctx,cap=2){const {n}=P,N=n*n,cageOf=new Int16Array(N);P.cages.forEach((c,k)=>c.cells.forEach(i=>cageOf[i]=k));
    const val=new Uint8Array(N);let found=0,nodes=0;
    const partialOK=k=>{const cg=P.cages[k],v=cg.cells.map(i=>val[i]),set=v.filter(Boolean),empty=v.length-set.length;
      if(!empty)return cageOK(cg,v);
      if(cg.op==='+'){const s=set.reduce((a,b)=>a+b,0);return s+empty<=cg.t&&s+empty*n>=cg.t}
      if(cg.op==='x')return cg.t%set.reduce((a,b)=>a*b,1)===0;
      if(cg.op==='-')return set[0]+cg.t<=n||set[0]-cg.t>=1;
      if(cg.op==='/')return set[0]*cg.t<=n||set[0]%cg.t===0;
      return true};
    const rec=i=>{if(found>=cap||++nodes>LIMIT)return;if(i===N){found++;return}const r=Math.floor(i/n),c=i%n;
      for(let d=1;d<=n;d++){let bad=false;for(let k=0;k<n;k++)if(val[r*n+k]===d||val[k*n+c]===d){bad=true;break}if(bad)continue;
        val[i]=d;if(partialOK(cageOf[i]))rec(i+1);val[i]=0;if(found>=cap)return}};
    rec(0);return {n:found,complete:nodes<=LIMIT}}
};

// ---------- Paardensprong: de route springt als een paard, gebruikt elk lettervakje één keer en spelt het antwoord
const paardensprong={
  valid(P){const {R,C,path,letters,answer}=P;if(path.length!==answer.length||new Set(path).size!==path.length)return 'route niet compleet';
    for(let k=0;k<path.length;k++){if(letters[path[k]]!==answer[k])return 'letter klopt niet';
      if(k){const a=path[k-1],b=path[k],dr=Math.abs(Math.floor(a/C)-Math.floor(b/C)),dc=Math.abs(a%C-b%C);if(dr*dc!==2)return 'geen paardensprong'}}
    if(letters.filter(Boolean).length!==answer.length)return 'te veel letters op het bord';return ''},
  count:null
};

module.exports={tectonic,binair,hashi,hanjie,zeeslag,codekraker,sudoku,moord,tent,kakuro,calcudoku,paardensprong,hashiEdges};
