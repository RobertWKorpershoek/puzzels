// ===== Calcudoku engine =====
// Regels: vul het n×n-bord met 1 t/m n; in elke rij en elke kolom staat elk cijfer precies één keer.
// Elke dik omlijnde kooi heeft een uitkomst met een teken: + optellen, − aftrekken, × vermenigvuldigen, ÷ delen.
// Bij − en ÷ (alleen in kooien van twee vakjes) mag de volgorde om. Een kooi van één vakje: dat cijfer staat erin.
// In een kooi mag een cijfer vaker voorkomen, als het maar niet in dezelfde rij of kolom staat.
// Kandidaten als bitmasker: bit (d-1) = cijfer d kan nog.
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuffle(arr,rng){for(let i=arr.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}return arr}

const CD={SYM:{'+':'+','-':'−','x':'×','/':'÷','=':''},
  PC:(()=>{const a=new Uint8Array(512);for(let m=1;m<512;m++)a[m]=a[m>>1]+(m&1);return a})(),
  low:m=>31-Math.clz32(m&-m)};

// Willekeurig Latijns vierkant (rij voor rij, met terugzetten).
function cdLatin(n,rng){
  for(let attempt=0;attempt<50;attempt++){
    const g=new Array(n*n).fill(0),row=new Uint16Array(n),col=new Uint16Array(n);let nodes=0;
    const rec=i=>{if(i===n*n)return true;if(++nodes>20000)return false;const r=Math.floor(i/n),c=i%n;
      for(const v of shuffle([...Array(n).keys()],rng)){const b=1<<v;if(row[r]&b||col[c]&b)continue;g[i]=v+1;row[r]|=b;col[c]|=b;if(rec(i+1))return true;row[r]&=~b;col[c]&=~b}
      g[i]=0;return false};
    if(rec(0))return g;
  }
  return null;
}
const cdNb=(i,n)=>{const r=Math.floor(i/n),c=i%n,o=[];if(r)o.push(i-n);if(r<n-1)o.push(i+n);if(c)o.push(i-1);if(c<n-1)o.push(i+1);return o};
// Kooien laten groeien vanaf willekeurige vakjes; w = gewicht per kooigrootte (1, 2, 3, ...).
function cdCages(n,w,rng){
  const N=n*n,cage=new Int16Array(N).fill(-1),cages=[];
  const pick=()=>{let t=0;for(const x of w)t+=x;let x=rng()*t;for(let s=0;s<w.length;s++){x-=w[s];if(x<=0)return s+1}return 1};
  for(const st of shuffle([...Array(N).keys()],rng)){
    if(cage[st]>=0)continue;const want=pick(),cells=[st];cage[st]=cages.length;
    while(cells.length<want){const nb=[];for(const i of cells)for(const j of cdNb(i,n))if(cage[j]<0&&!nb.includes(j))nb.push(j);
      if(!nb.length)break;const j=nb[Math.floor(rng()*nb.length)];cage[j]=cages.length;cells.push(j)}
    cages.push(cells.sort((a,b)=>a-b));
  }
  // losse vakjes die geen kooi van één wilden zijn: bij een kleine buurkooi voegen
  if(!w[0])for(let k=0;k<cages.length;k++){if(cages[k].length!==1)continue;const i=cages[k][0];
    const nb=cdNb(i,n).map(j=>cage[j]).filter(c=>c!==k&&cages[c].length<w.length).sort((a,b)=>cages[a].length-cages[b].length);
    if(nb.length){const c=nb[0];cages[c].push(i);cages[c].sort((a,b)=>a-b);cage[i]=c;cages[k]=[]}}
  return cages.filter(c=>c.length);
}
// Teken en uitkomst per kooi. ops = toegestane tekens; ÷ en − alleen bij twee vakjes.
function cdOp(cells,sol,ops,rng){
  const v=cells.map(i=>sol[i]);
  if(cells.length===1)return {cells,op:'=',t:v[0]};
  const o=[];
  if(cells.length===2){const hi=Math.max(...v),lo=Math.min(...v);
    if(ops.includes('/')&&hi%lo===0)o.push(['/',hi/lo,3]);
    if(ops.includes('-'))o.push(['-',hi-lo,2]);
    if(ops.includes('x'))o.push(['x',v[0]*v[1],1.2]);
    o.push(['+',v[0]+v[1],1])}
  else{if(ops.includes('x'))o.push(['x',v.reduce((p,x)=>p*x,1),1]);o.push(['+',v.reduce((s,x)=>s+x,0),1.3])}
  let t=0;for(const x of o)t+=x[2];let x=rng()*t,ch=o[0];for(const y of o){x-=y[2];if(x<=0){ch=y;break}}
  return {cells,op:ch[0],t:ch[1]};
}
// Alle invullingen van een kooi die de uitkomst geven (vakjes in dezelfde rij of kolom verschillend).
function cdTuples(cg,n){
  const k=cg.cells.length,out=[],v=new Array(k),{op,t}=cg;
  const same=(a,b)=>Math.floor(a/n)===Math.floor(b/n)||a%n===b%n;
  const rec=(x,acc)=>{
    if(x===k){let ok=false;
      if(op==='=')ok=v[0]===t;else if(op==='+')ok=acc===t;else if(op==='x')ok=acc===t;
      else if(op==='-')ok=Math.abs(v[0]-v[1])===t;else if(op==='/')ok=Math.max(v[0],v[1])===t*Math.min(v[0],v[1]);
      if(ok)out.push(v.slice());return}
    for(let d=1;d<=n;d++){let bad=false;for(let y=0;y<x;y++)if(v[y]===d&&same(cg.cells[y],cg.cells[x])){bad=true;break}if(bad)continue;
      let a=acc;if(op==='+'){a=acc+d;if(a+(k-x-1)>t||a+(k-x-1)*n<t)continue}else if(op==='x'){a=acc*d;if(t%a)continue}
      v[x]=d;rec(x+1,a)}
  };
  rec(0,op==='x'?1:0);return out;
}
const CTC=new Map();
function cdTuplesOf(P){const k=P.n+':'+P.cages.map(c=>c.cells.join('.')+c.op+c.t).join('|');let r=CTC.get(k);
  if(!r){if(CTC.size>40)CTC.clear();r=P.cages.map(c=>cdTuples(c,P.n));CTC.set(k,r)}return r}

// ===== Logische oplosser =====
// Technieken in oplopende moeilijkheid:
//  1 kleine kooien (één of twee vakjes) en "in dit vakje past nog maar één cijfer"
//  2 grote kooien doorrekenen en "dit cijfer kan in deze rij nog maar op één plek"
//  3 paren/drietallen in een rij of kolom, en "de 4 van deze kooi staat zeker in deze rij"
//  4 vooruitdenken: "als hier een 3 staat, loopt het vast"
const CALC_TECH=['','kleine kooien','grote kooien en rijen','paren en kooi-in-rij','vooruitdenken'];
function cdSolve(P,maxT,opts){
  const n=P.n,N=n*n,full=(1<<n)-1,{PC,low}=CD,TU=cdTuplesOf(P);
  const val=opts&&opts.start?Uint8Array.from(opts.start):new Uint8Array(N);
  const cand=opts&&opts.cand?Uint16Array.from(opts.cand):new Uint16Array(N);
  const budget=opts&&opts.budget?opts.budget:{n:1e9};
  const uses=new Array(5).fill(0);
  const cageOf=new Int16Array(N);P.cages.forEach((c,k)=>c.cells.forEach(i=>cageOf[i]=k));
  const LINES=[];for(let r=0;r<n;r++){const a=[];for(let c=0;c<n;c++)a.push(r*n+c);LINES.push(a)}for(let c=0;c<n;c++){const a=[];for(let r=0;r<n;r++)a.push(r*n+c);LINES.push(a)}
  const place=(i,d)=>{val[i]=d;cand[i]=0;const b=~(1<<(d-1)),r=Math.floor(i/n),c=i%n;for(let k=0;k<n;k++){cand[r*n+k]&=b;cand[k*n+c]&=b}};
  if(!(opts&&opts.cand)){for(let i=0;i<N;i++)cand[i]=val[i]?0:full;for(let i=0;i<N;i++)if(val[i]){const d=val[i];val[i]=0;place(i,d)}}
  const fits=(k,tu)=>{const cs=P.cages[k].cells;for(let y=0;y<cs.length;y++){const i=cs[y];if(val[i]?val[i]!==tu[y]:!(cand[i]>>(tu[y]-1)&1))return false}return true};
  // kooi k: kandidaten beperken tot invullingen die nog passen; geeft -1 als er geen enkele meer past
  function cageFilter(k){const cs=P.cages[k].cells,u=new Uint16Array(cs.length);let any=false;
    for(const tu of TU[k]){if(!fits(k,tu))continue;any=true;for(let y=0;y<cs.length;y++)u[y]|=1<<(tu[y]-1)}
    if(!any)return -1;let ch=0;for(let y=0;y<cs.length;y++){const i=cs[y];if(val[i])continue;const nc=cand[i]&u[y];if(nc!==cand[i]){cand[i]=nc;ch=1}}return ch}
  function dead(){
    for(let i=0;i<N;i++)if(!val[i]&&!cand[i])return true;
    for(const L of LINES){let have=0,can=0;for(const i of L){if(val[i]){const b=1<<(val[i]-1);if(have&b)return true;have|=b}else can|=cand[i]}if((have|can)!==full)return true}
    for(let k=0;k<P.cages.length;k++)if(!TU[k].some(tu=>fits(k,tu)))return true;
    return false;
  }
  function small(){let ch=false;for(let k=0;k<P.cages.length;k++)if(P.cages[k].cells.length<=2&&cageFilter(k)>0)ch=true;return ch}
  function naked(){for(let i=0;i<N;i++)if(!val[i]&&PC[cand[i]]===1){place(i,low(cand[i])+1);return true}return false}
  function big(){for(let k=0;k<P.cages.length;k++)if(P.cages[k].cells.length>2&&cageFilter(k)>0)return true;return false}
  function hidden(){for(const L of LINES)for(let d=0;d<n;d++){const b=1<<d;let at=-1,cnt=0;for(const i of L){if(val[i]===d+1){cnt=-1;break}if(cand[i]&b){cnt++;at=i}}
      if(cnt===1){place(at,d+1);return true}}return false}
  function subsets(){
    for(const L of LINES){const open=L.filter(i=>!val[i]);
      for(const k of [2,3]){if(open.length<=k)continue;
        const pick=(s,chosen,m)=>{if(chosen.length===k){if(PC[m]!==k)return false;let did=false;for(const i of open)if(!chosen.includes(i)&&cand[i]&m){cand[i]&=~m;did=true}return did}
          for(let x=s;x<open.length;x++){const mm=m|cand[open[x]];if(PC[mm]>k)continue;chosen.push(open[x]);if(pick(x+1,chosen,mm))return true;chosen.pop()}return false};
        if(pick(0,[],0))return true}}
    return false;
  }
  // een kooi die cijfer d zeker in rij/kolom L heeft: d kan nergens anders in L
  function cageLine(){
    for(let k=0;k<P.cages.length;k++){const cs=P.cages[k].cells;if(cs.length<2)continue;const tus=TU[k].filter(tu=>fits(k,tu));if(!tus.length)continue;
      for(let li=0;li<2*n;li++){const inL=cs.map(i=>li<n?Math.floor(i/n)===li:i%n===li-n);if(!inL.some(x=>x))continue;
        let must=full;for(const tu of tus){let m=0;for(let y=0;y<cs.length;y++)if(inL[y])m|=1<<(tu[y]-1);must&=m}
        if(!must)continue;let did=false;
        for(const i of LINES[li])if(cageOf[i]!==k&&!val[i]&&cand[i]&must){cand[i]&=~must;did=true}
        if(did)return true}}
    return false;
  }
  function trial(){
    const cells=[];for(let i=0;i<N;i++)if(!val[i]&&PC[cand[i]]===2)cells.push(i);
    for(const i of cells){let m=cand[i];while(m){const b=m&-m;m&=m-1;if(--budget.n<0)return false;
      const s=Uint8Array.from(val),sc=Uint16Array.from(cand);s[i]=low(b)+1;sc[i]=0;const r=Math.floor(i/n),c=i%n;
      for(let k=0;k<n;k++){sc[r*n+k]&=~b;sc[k*n+c]&=~b}
      if(cdSolve(P,3,{start:s,cand:sc,budget}).dead){cand[i]&=~b;return true}}}
    return false;
  }
  let maxTech=0;const used=t=>{uses[t]++;if(t>maxTech)maxTech=t};
  while(true){
    while(small()){}
    if(dead())return {solved:false,dead:true,uses,maxTech};
    if(val.every(v=>v))break;
    if(naked()){used(1);continue}
    if(maxT>=2&&(big()||hidden())){used(2);continue}
    if(maxT>=3&&(subsets()||cageLine())){used(3);continue}
    if(maxT>=4&&trial()){used(4);continue}
    break;
  }
  const solved=val.every(v=>v)&&!dead();
  return {solved,dead:false,uses,maxTech,grid:Array.from(val)};
}

// Niveaus 1-9: groter bord, grotere kooien, meer tekens en zwaardere technieken.
// [niveau, grootte, tekens, gewichten kooigrootte 1..5, zwaarste techniek, techniek die nodig is, hoe vaak, pogingen]
const CLEVELS={};
[
 [1,4,'+',[2,5,2],1,0,0,80],
 [2,4,'+-',[1,5,2],2,2,1,80],
 [3,5,'+-x/',[1,5,3],2,2,2,80],
 [4,5,'+-x/',[0,5,4,1],2,2,4,100],
 [5,6,'+-x/',[0,5,4,2],3,3,1,120],
 [6,6,'+-x/',[0,4,4,3],3,3,3,120],
 [7,7,'+-x/',[0,4,4,3],3,3,4,140],
 [8,8,'+-x/',[0,4,4,3,1],4,4,1,140],
 [9,9,'+-x/',[0,4,4,3,1],4,4,2,160]
].forEach(([k,n,ops,w,tier,needT,needN,tries])=>CLEVELS[k]={n,ops,w,tier,needT,needN,tries,label:'Niveau '+k});

// Deterministisch per code. Logisch oplosbaar = precies één oplossing.
function generate(diff,seed){
  const L=CLEVELS[diff],rng=mulberry32(seed),n=L.n;
  let best=null;
  // zelden lukt het niet in L.tries pogingen: dan verder zoeken, zodat elke code (ook in een boekje) een puzzel geeft
  for(let attempt=0;attempt<L.tries||(!best&&attempt<5*L.tries);attempt++){
    const sol=cdLatin(n,rng);if(!sol)continue;
    const cages=cdCages(n,L.w,rng).map(c=>cdOp(c,sol,L.ops,rng));
    const P={n,cages};
    const r=cdSolve(P,L.tier,{budget:{n:200}});
    if(!r.solved)continue;
    const sc=L.needT?r.uses[L.needT]:0;
    if(best&&sc<=best.score)continue;
    best={diff,seed,n,cages,sol,score:sc};
    if(sc>=L.needN)return best;
  }
  return best;
}
if(typeof module!=='undefined')module.exports={generate,cdSolve,cdLatin,cdCages,cdOp,cdTuples,CLEVELS,CALC_TECH,CD};
