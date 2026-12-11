// ===== Tentje-boompje engine =====
// Regels: naast elke boom (links, rechts, boven of onder) staat een tent, en elke tent hoort bij precies één eigen boom.
// Tenten raken elkaar nergens, ook niet schuin. De getallen langs de rand zeggen hoeveel tenten er in die rij of kolom staan.
// Bord n×n. Vakjes: 0 onbekend, 1 gras, 2 tent, 3 boom.
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuffle(arr,rng){for(let i=arr.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}return arr}

// buren per bordgrootte: N4 = links/rechts/boven/onder, N8 = alles eromheen; L = rijen en daarna kolommen
const TG={};
function tentGeom(n){
  if(TG[n])return TG[n];
  const N4=[],N8=[],L=[];
  for(let i=0;i<n*n;i++){const r=Math.floor(i/n),c=i%n,a=[],b=[];
    for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){if(!dr&&!dc)continue;const rr=r+dr,cc=c+dc;if(rr<0||cc<0||rr>=n||cc>=n)continue;b.push(rr*n+cc);if(!dr||!dc)a.push(rr*n+cc)}
    N4.push(a);N8.push(b)}
  for(let r=0;r<n;r++){const a=[];for(let c=0;c<n;c++)a.push(r*n+c);L.push(a)}
  for(let c=0;c<n;c++){const a=[];for(let r=0;r<n;r++)a.push(r*n+c);L.push(a)}
  return TG[n]={N4,N8,L};
}

// ===== Logische oplosser =====
// Technieken in oplopende moeilijkheid:
//  1 tellen en buren: gras waar geen boom naast staat, gras rond een tent, een rij die vol is of precies past,
//    een boom zonder tent met nog maar één plek ervoor
//  2 een rij of kolom doorrekenen: wat in alle mogelijke invullingen hetzelfde is, staat vast
//  3 buiten de rij kijken: vakjes die elke mogelijke tent van een rij (of van een boom) zouden raken, worden gras
//  4 koppelen: elke tent hoort bij één eigen boom ("deze boom heeft zijn tent al, dus hier kan er geen meer bij")
//  5 vooruitdenken: "als hier een tent staat, loopt het vast"
const TENT_TECH=['','tellen en buren','rij doorrekenen','buiten de rij kijken','boom en tent koppelen','vooruitdenken'];
function tentSolve(P,maxT,opts){
  const n=P.n,N=n*n,{N4,N8,L}=tentGeom(n),T=P.trees,need=l=>l<n?P.rows[l]:P.cols[l-n];
  const g=opts&&opts.start?Uint8Array.from(opts.start):new Uint8Array(N);
  for(const t of T)g[t]=3;
  const budget=opts&&opts.budget?opts.budget:{n:1e9};
  const uses=new Array(6).fill(0);
  const isTree=new Uint8Array(N);for(const t of T)isTree[t]=1;
  // kan elke boom een eigen tent krijgen, en elke tent een eigen boom? (twee koppelingen; samen is dan ook goed)
  function matchOK(){
    const own=new Int32Array(N).fill(-1);let seen;
    const tryTree=t=>{for(const j of N4[t]){if((g[j]!==2&&g[j]!==0)||seen[j])continue;seen[j]=1;if(own[j]<0||tryTree(own[j])){own[j]=t;return true}}return false};
    for(const t of T){seen=new Uint8Array(N);if(!tryTree(t))return false}
    const own2=new Int32Array(N).fill(-1);
    const tryTent=x=>{for(const j of N4[x]){if(!isTree[j]||seen[j])continue;seen[j]=1;if(own2[j]<0||tryTent(own2[j])){own2[j]=x;return true}}return false};
    for(let i=0;i<N;i++)if(g[i]===2){seen=new Uint8Array(N);if(!tryTent(i))return false}
    return true;
  }
  function dead(){
    for(let l=0;l<2*n;l++){let t=0,u=0;for(const k of L[l]){if(g[k]===2)t++;else if(!g[k])u++}if(t>need(l)||t+u<need(l))return true}
    for(let i=0;i<N;i++){
      if(g[i]===2){for(const j of N8[i])if(g[j]===2)return true;if(!N4[i].some(j=>isTree[j]))return true}
      else if(isTree[i]&&!N4[i].some(j=>g[j]===2||!g[j]))return true}
    return !matchOK();
  }
  function t1(){
    let ch=false;
    for(let i=0;i<N;i++){if(g[i])continue;
      if(!N4[i].some(j=>isTree[j])||N8[i].some(j=>g[j]===2)){g[i]=1;ch=true}}
    for(let l=0;l<2*n;l++){let t=0,u=0;for(const k of L[l]){if(g[k]===2)t++;else if(!g[k])u++}
      if(!u)continue;
      if(t===need(l)){for(const k of L[l])if(!g[k])g[k]=1;ch=true}
      else if(t+u===need(l)){for(const k of L[l])if(!g[k])g[k]=2;ch=true}}
    for(const t of T){if(N4[t].some(j=>g[j]===2))continue;const o=N4[t].filter(j=>!g[j]);if(o.length===1){g[o[0]]=2;ch=true}}
    return ch;
  }
  // alle invullingen van één rij/kolom; out = ook de buurrijen bekijken
  function lineEnum(out){
    for(let l=0;l<2*n;l++){
      const cells=L[l],U=[];let t=0;for(let p=0;p<n;p++){const k=cells[p];if(g[k]===2)t++;else if(!g[k])U.push(p)}
      if(!U.length)continue;const k0=need(l)-t;if(k0<=0)continue;
      let and=-1,or=0,cnt=0,touch=-1;
      const rec=(x,left,mask,last)=>{
        if(!left){cnt++;and&=mask;or|=mask;touch&=mask|mask<<1|mask>>1;return}
        for(;x<=U.length-left;x++){const p=U[x];if(p===last+1)continue;rec(x+1,left-1,mask|1<<p,p)}
      };
      rec(0,k0,0,-9);
      if(!cnt)return -1;
      let ch=false;
      for(const p of U){if(and>>p&1){g[cells[p]]=2;ch=true}else if(!(or>>p&1)){g[cells[p]]=1;ch=true}}
      if(ch)return 2;
      if(out){const tm=touch&((1<<n)-1),base=l<n?0:n,a=l-base;
        for(const d of [-1,1]){const a2=a+d;if(a2<0||a2>=n)continue;for(let p=0;p<n;p++)if(tm>>p&1){const k=L[base+a2][p];if(!g[k]){g[k]=1;ch=true}}}
        if(ch)return 3}
    }
    return 0;
  }
  // een boom zonder tent: vakjes die al zijn mogelijke tentplekken raken, worden gras
  function commonNb(){
    for(const t of T){if(N4[t].some(j=>g[j]===2))continue;const o=N4[t].filter(j=>!g[j]);if(o.length<2)continue;
      let common=N8[o[0]].filter(j=>!g[j]&&!o.includes(j));
      for(let x=1;x<o.length&&common.length;x++)common=common.filter(j=>N8[o[x]].includes(j));
      if(common.length){for(const j of common)g[j]=1;return true}}
    return false;
  }
  function pairing(){
    for(let i=0;i<N;i++){if(g[i]||!N4[i].some(j=>isTree[j]))continue;
      g[i]=2;const tentOK=matchOK();g[i]=1;const grassOK=matchOK();g[i]=0;
      if(!tentOK&&!grassOK)return -1;
      if(!tentOK){g[i]=1;return 1}
      if(!grassOK){g[i]=2;return 1}}
    return 0;
  }
  function trial(){
    for(let i=0;i<N;i++){if(g[i])continue;
      for(const v of [2,1]){if(--budget.n<0)return false;
        const s=g.slice();s[i]=v;if(tentSolve(P,4,{start:s,budget}).dead){g[i]=3-v;return true}}}
    return false;
  }
  let maxTech=0;const used=t=>{uses[t]++;if(t>maxTech)maxTech=t};
  while(true){
    if(dead())return {solved:false,dead:true,uses,maxTech};
    if(!g.includes(0))break;
    if(t1()){used(1);continue}
    if(maxT>=2){const r=lineEnum(false);if(r<0)return {solved:false,dead:true,uses,maxTech};if(r){used(2);continue}}
    if(maxT>=3){const r=lineEnum(true);if(r<0)return {solved:false,dead:true,uses,maxTech};if(r){used(r);continue}if(commonNb()){used(3);continue}}
    if(maxT>=4){const r=pairing();if(r<0)return {solved:false,dead:true,uses,maxTech};if(r){used(4);continue}}
    if(maxT>=5&&trial()){used(5);continue}
    break;
  }
  return {solved:!g.includes(0),dead:false,uses,maxTech,grid:Array.from(g)};
}

// Tenten neerzetten die elkaar niet raken, elk met een eigen boom ernaast.
function placeCamp(n,count,rng){
  const {N4,N8}=tentGeom(n),N=n*n;
  for(let t=0;t<60;t++){
    const tent=new Uint8Array(N),tree=new Uint8Array(N);let placed=0;
    for(const i of shuffle([...Array(N).keys()],rng)){
      if(placed===count)break;
      if(tree[i]||N8[i].some(j=>tent[j]))continue;
      const free=N4[i].filter(j=>!tent[j]&&!tree[j]);if(!free.length)continue;
      tent[i]=1;tree[free[Math.floor(rng()*free.length)]]=1;placed++;
    }
    if(placed===count)return {tent,tree};
  }
  return null;
}

// Niveaus 1-9, zoals in de Denksport-boekjes: groter bord en zwaardere technieken.
// [niveau, grootte, aandeel bomen, zwaarste techniek die mag, techniek die nodig is, hoe vaak, pogingen]
const TLEVELS={};
[
 [1,6,.2,1,0,0,60],
 [2,7,.2,2,2,1,60],
 [3,8,.2,2,2,2,60],
 [4,8,.2,3,3,1,80],
 [5,10,.2,3,3,3,80],
 [6,10,.2,4,4,1,120],
 [7,12,.2,4,4,3,120],
 [8,12,.2,5,5,2,120],
 [9,14,.2,5,5,3,120]
].forEach(([k,n,dens,tier,needT,needN,tries])=>TLEVELS[k]={n,dens,tier,needT,needN,tries,label:'Niveau '+k});

// Deterministisch per code. Logisch oplosbaar = precies één oplossing.
function generate(diff,seed){
  const L=TLEVELS[diff],rng=mulberry32(seed),n=L.n,N=n*n,count=Math.round(N*L.dens);
  let best=null;
  // zelden lukt het niet in L.tries pogingen: dan verder zoeken, zodat elke code (ook in een boekje) een puzzel geeft
  for(let attempt=0;attempt<L.tries||(!best&&attempt<5*L.tries);attempt++){
    const camp=placeCamp(n,count,rng);if(!camp)continue;
    const trees=[],rows=new Array(n).fill(0),cols=new Array(n).fill(0);
    for(let i=0;i<N;i++){if(camp.tree[i])trees.push(i);if(camp.tent[i]){rows[Math.floor(i/n)]++;cols[i%n]++}}
    const P={n,trees,rows,cols};
    const r=tentSolve(P,L.tier,{budget:{n:400}});
    if(!r.solved)continue;
    const sc=L.needT?r.uses[L.needT]:0;
    if(best&&sc<=best.score)continue;
    best={diff,seed,n,trees,rows,cols,sol:Array.from(camp.tent),score:sc};
    if(sc>=L.needN)return best;
  }
  return best;
}
if(typeof module!=='undefined')module.exports={generate,tentSolve,TLEVELS,TENT_TECH,tentGeom,placeCamp};
