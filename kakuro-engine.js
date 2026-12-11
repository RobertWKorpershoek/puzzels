// ===== Kakuro engine =====
// Regels: vul de witte vakjes met 1 t/m 9. Het getal in een zwart vakje is de som van de cijfers rechts ervan (→)
// of eronder (↓), tot het volgende zwarte vakje. Binnen één som komt elk cijfer hoogstens één keer voor.
// Bord W×H, inclusief de bovenste rij en de linkerkolom (altijd zwart). blk[i]=1 is een zwart vakje.
// Kandidaten als bitmasker: bit (d-1) = cijfer d kan nog.
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuffle(arr,rng){for(let i=arr.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}return arr}

const KK=(()=>{
  const PC=new Uint8Array(512),SUM=new Uint8Array(512);
  for(let m=1;m<512;m++){PC[m]=PC[m>>1]+(m&1);let s=0;for(let d=0;d<9;d++)if(m>>d&1)s+=d+1;SUM[m]=s}
  const COMBOS=[];for(let L=0;L<=9;L++){const a=[];for(let S=0;S<=45;S++)a.push([]);COMBOS.push(a)}
  for(let m=1;m<512;m++)COMBOS[PC[m]][SUM[m]].push(m);
  const low=m=>31-Math.clz32(m&-m);
  return {PC,SUM,COMBOS,low};
})();

// Sommen (runs) bij een patroon: dir 0 = naar rechts, 1 = naar beneden; clue = het zwarte vakje met het getal.
function kkRuns(W,H,blk){
  const runs=[],cr=new Array(W*H);
  for(let r=0;r<H;r++)for(let c=1;c<W;c++){const i=r*W+c;if(blk[i]||!blk[i-1])continue;
    const cells=[];for(let k=c;k<W&&!blk[r*W+k];k++)cells.push(r*W+k);runs.push({cells,dir:0,clue:i-1})}
  for(let c=0;c<W;c++)for(let r=1;r<H;r++){const i=r*W+c;if(blk[i]||!blk[i-W])continue;
    const cells=[];for(let k=r;k<H&&!blk[k*W+c];k++)cells.push(k*W+c);runs.push({cells,dir:1,clue:i-W})}
  for(let x=0;x<runs.length;x++)for(const i of runs[x].cells)(cr[i]=cr[i]||[]).push(x);
  return {runs,cr};
}

// Patroon: zwarte vakjes in spiegelbeeld (180°), geen sommen van één vakje, hoogstens maxLen lang, alles verbonden.
function kkPattern(W,H,maxLen,dens,rng){
  const N=W*H,inner=(W-1)*(H-1);
  for(let attempt=0;attempt<300;attempt++){
    const blk=new Uint8Array(N);for(let c=0;c<W;c++)blk[c]=1;for(let r=0;r<H;r++)blk[r*W]=1;
    const sym=i=>(H-Math.floor(i/W))*W+(W-i%W);
    const lineOK=(r,c)=>{let run=0;for(let k=1;k<=W;k++){if(k<W&&!blk[r*W+k])run++;else{if(run===1)return false;run=0}}
      run=0;for(let k=1;k<=H;k++){if(k<H&&!blk[k*W+c])run++;else{if(run===1)return false;run=0}}return true};
    const connected=()=>{let start=-1,n=0;for(let i=0;i<N;i++)if(!blk[i]){n++;if(start<0)start=i}if(start<0)return false;
      const seen=new Uint8Array(N),st=[start];seen[start]=1;let k=0;
      while(st.length){const i=st.pop();k++;for(const j of [i-1,i+1,i-W,i+W]){if(j<0||j>=N||seen[j]||blk[j])continue;if((j===i-1||j===i+1)&&Math.floor(j/W)!==Math.floor(i/W))continue;seen[j]=1;st.push(j)}}
      return k===n};
    const tryBlack=i=>{const j=sym(i);if(blk[i]||blk[j])return false;blk[i]=1;blk[j]=1;
      if(lineOK(Math.floor(i/W),i%W)&&lineOK(Math.floor(j/W),j%W)&&connected())return true;blk[i]=0;blk[j]=0;return false};
    // 1. te lange sommen opknippen
    let ok=true;
    for(let guard=0;guard<200;guard++){
      const {runs}=kkRuns(W,H,blk);const long=runs.filter(r=>r.cells.length>maxLen);if(!long.length)break;
      const run=long[Math.floor(rng()*long.length)],L=run.cells.length;
      const pos=shuffle([...Array(L).keys()].filter(p=>(p===0||p>=2)&&(L-p-1===0||L-p-1>=2)),rng);
      if(!pos.some(p=>tryBlack(run.cells[p]))){ok=false;break}
    }
    if(!ok)continue;
    if(kkRuns(W,H,blk).runs.some(r=>r.cells.length>maxLen))continue;
    // 2. extra zwarte vakjes tot de gewenste dichtheid
    const cells=shuffle([...Array(N).keys()].filter(i=>!blk[i]),rng);
    let black=0;for(let i=0;i<N;i++)if(blk[i]&&i>=W&&i%W)black++;
    for(const i of cells){if(black>=dens*inner)break;if(tryBlack(i))black+=sym(i)===i?1:2}
    const {runs}=kkRuns(W,H,blk);
    if(runs.some(r=>r.cells.length<2||r.cells.length>maxLen))continue;
    return blk;
  }
  return null;
}

// Cijfers invullen, geen dubbele per som. Voorkeur voor lage en hoge cijfers: zulke sommen hebben minder combinaties.
const KW=[6,4,2,1,1,1,2,4,6];
function kkFill(W,H,blk,runs,cr,rng,weights){
  const N=W*H,val=new Uint8Array(N),white=[];for(let i=0;i<N;i++)if(!blk[i])white.push(i);
  const used=new Uint16Array(runs.length);let nodes=0;const w=weights||KW;
  const rec=k=>{
    if(k===white.length)return true;if(++nodes>30000)return false;
    const i=white[k],[a,b]=cr[i],free=~(used[a]|used[b])&511;
    const ds=[];for(let d=1;d<=9;d++)if(free>>(d-1)&1)ds.push([Math.pow(rng(),1/w[d-1]),d]);
    ds.sort((x,y)=>y[0]-x[0]);
    for(const [,d] of ds){const bit=1<<(d-1);val[i]=d;used[a]|=bit;used[b]|=bit;if(rec(k+1))return true;used[a]&=~bit;used[b]&=~bit}
    val[i]=0;return false};
  return rec(0)?val:null;
}

// Sommen per patroon bewaren (zonder ze aan de puzzel zelf te hangen, die wordt opgeslagen)
const KRC=new Map();
function kkRunsOf(P){const k=P.W+':'+P.blk.join('');let r=KRC.get(k);if(!r){if(KRC.size>40)KRC.clear();r=kkRuns(P.W,P.H,P.blk);KRC.set(k,r)}return r}

// ===== Logische oplosser =====
// Technieken in oplopende moeilijkheid:
//  1 kruisen: welke cijfers passen in deze som en in de som die hem kruist; past er nog maar één, dan staat het vast
//  2 combinaties toetsen: alleen combinaties die in de lege vakjes passen tellen; een cijfer dat in de som moet
//    en maar op één plek kan, staat vast
//  3 paren en verdelen: twee vakjes met dezelfde twee mogelijkheden, en per som alleen verdelingen die echt kunnen
//  4 vooruitdenken: "als hier een 3 staat, loopt het vast"
const KF=[],KB=[];for(let k=0;k<=9;k++){KF.push(new Uint8Array(512));KB.push(new Uint8Array(512))}
const KAKURO_TECH=['','kruisen','combinaties toetsen','paren en verdelen','vooruitdenken'];
function kkSolve(P,maxT,opts){
  const {W,H}=P,N=W*H,{runs,cr}=kkRunsOf(P),{PC,SUM,COMBOS,low}=KK;
  const val=opts&&opts.start?Uint8Array.from(opts.start):new Uint8Array(N);
  const cand=opts&&opts.cand?Uint16Array.from(opts.cand):new Uint16Array(N);
  if(!(opts&&opts.cand))for(let i=0;i<N;i++)cand[i]=P.blk[i]||val[i]?0:511;
  const budget=opts&&opts.budget?opts.budget:{n:1e9};
  const uses=new Array(5).fill(0),sums=runs.map(r=>P.sums[r.clue*2+r.dir]);
  const place=(i,d)=>{val[i]=d;cand[i]=0;const bit=1<<(d-1);for(const x of cr[i])for(const j of runs[x].cells)if(!val[j])cand[j]&=~bit};
  // geldige combinaties van een som: bevatten de geplaatste cijfers; strict = ook passend bij de kandidaten
  function combos(x,strict){
    const r=runs[x];let pm=0;const open=[];
    for(const j of r.cells){if(val[j]){const b=1<<(val[j]-1);if(pm&b)return null;pm|=b}else open.push(j)}
    const out=[];
    for(const m of COMBOS[r.cells.length][sums[x]]||[]){if((m&pm)!==pm)continue;const rest=m&~pm;
      if(strict){let u=0,bad=false;for(const j of open){const c=cand[j]&rest;if(!c){bad=true;break}u|=c}if(bad||(u&rest)!==rest)continue}
      out.push(rest)}
    return {out,open,pm};
  }
  function basic(){ // kandidaten bijwerken met de combinaties (hoort bij techniek 1); -1 = loopt vast
    let ch=0;
    for(let x=0;x<runs.length;x++){const c=combos(x,false);if(!c||!c.out.length)return -1;let a=0;for(const m of c.out)a|=m;
      for(const j of c.open){const nc=cand[j]&a&~c.pm;if(nc!==cand[j]){if(!nc)return -1;cand[j]=nc;ch=1}}}
    return ch;
  }
  function naked(){let k=0;for(let i=0;i<N;i++)if(!val[i]&&!P.blk[i]&&PC[cand[i]]===1){place(i,low(cand[i])+1);k++}return k}
  function strictStep(){
    for(let x=0;x<runs.length;x++){const c=combos(x,true);if(!c)continue;let a=0,req=511;for(const m of c.out){a|=m;req&=m}
      if(!c.out.length)req=0;
      for(const j of c.open){const nc=cand[j]&a;if(nc!==cand[j]){cand[j]=nc;return true}}
      for(let d=0;d<9;d++){if(!(req>>d&1))continue;const at=c.open.filter(j=>cand[j]>>d&1);if(at.length===1){place(at[0],d+1);return true}}}
    return false;
  }
  function subsets(){
    for(let x=0;x<runs.length;x++){const open=runs[x].cells.filter(j=>!val[j]);if(open.length<3)continue;
      for(const k of [2,3]){if(open.length<=k)continue;
        const pick=(s,ch,mask)=>{if(ch.length===k){if(PC[mask]!==k)return false;let did=false;for(const j of open)if(!ch.includes(j)&&cand[j]&mask){cand[j]&=~mask;did=true}return did}
          for(let y=s;y<open.length;y++){const m=mask|cand[open[y]];if(PC[m]>k)continue;ch.push(open[y]);if(pick(y+1,ch,m))return true;ch.pop()}return false};
        if(pick(0,[],0))return true}}
    return false;
  }
  // per som: welk cijfer kan echt in welk vakje, als de hele som eerlijk verdeeld moet worden (koppelen).
  // Per combinatie: F[k] = cijfers die de eerste k vakjes samen kunnen hebben, B[k] = wat de rest dan nog kan afmaken.
  const F=KF,B=KB,dsig=new Int32Array(runs.length).fill(-1);
  function distribute(){
    for(let x=0;x<runs.length;x++){
      // som niet veranderd sinds de vorige keer: niets nieuws te halen
      let sig=7;for(const j of runs[x].cells)sig=(Math.imul(sig,31)+(val[j]?val[j]+600:cand[j]))|0;
      if(dsig[x]===sig)continue;dsig[x]=sig;
      const c=combos(x,true);if(!c||c.open.length<2)continue;const open=c.open,n=open.length;
      const ok=new Uint16Array(n);
      for(const rest of c.out){
        // kan elk leeg vakje nog elk cijfer van deze combinatie hebben, dan past alles
        let tight=false;for(const j of open)if((cand[j]&rest)!==rest){tight=true;break}
        if(!tight){for(let y=0;y<n;y++)ok[y]|=rest;continue}
        const subs=[];for(let m=rest;;m=(m-1)&rest){subs.push(m);if(!m)break}
        for(let k=0;k<=n;k++)for(const m of subs){F[k][m]=0;B[k][m]=0}
        F[0][0]=1;for(let k=0;k<n;k++){const cm=cand[open[k]]&rest;for(const m of subs){if(!F[k][m])continue;let bits=cm&~m;while(bits){const b=bits&-bits;bits&=bits-1;F[k+1][m|b]=1}}}
        if(!F[n][rest])continue;
        B[n][rest]=1;for(let k=n-1;k>=0;k--){const cm=cand[open[k]]&rest;for(const m of subs){let bits=cm&~m;while(bits){const b=bits&-bits;bits&=bits-1;if(B[k+1][m|b]){B[k][m]=1;break}}}}
        for(let k=0;k<n;k++){const cm=cand[open[k]]&rest;for(const m of subs){if(!F[k][m]||!B[k][m])continue;let bits=cm&~m;while(bits){const b=bits&-bits;bits&=bits-1;if(B[k+1][m|b])ok[k]|=b}}}
      }
      for(let y=0;y<n;y++){const nc=cand[open[y]]&ok[y];if(nc!==cand[open[y]]){cand[open[y]]=nc;return true}}}
    return false;
  }
  function trial(){
    const cells=[];for(let i=0;i<N;i++)if(!val[i]&&PC[cand[i]]===2)cells.push(i);
    for(const i of cells){let m=cand[i];while(m){const b=m&-m;m&=m-1;if(--budget.n<0)return false;
      const s=Uint8Array.from(val),sc=Uint16Array.from(cand);
      s[i]=low(b)+1;sc[i]=0;for(const x of cr[i])for(const j of runs[x].cells)if(!s[j])sc[j]&=~b;
      if(kkSolve(P,3,{start:s,cand:sc,budget}).dead){cand[i]&=~b;return true}}}
    return false;
  }
  let maxTech=0;const used=(t,k=1)=>{uses[t]+=k;if(t>maxTech)maxTech=t};
  const DEAD=()=>({solved:false,dead:true,uses,maxTech});
  while(true){
    let b;while((b=basic())>0){}
    if(b<0)return DEAD();
    let open=false;for(let i=0;i<N;i++)if(!P.blk[i]&&!val[i]){if(!cand[i])return DEAD();open=true}
    if(!open)break;
    const k=naked();if(k){used(1,k);continue}
    if(maxT>=2&&strictStep()){used(2);continue}
    if(maxT>=3&&(subsets()||distribute())){used(3);continue}
    if(maxT>=4&&trial()){used(4);continue}
    break;
  }
  const solved=val.every((v,i)=>P.blk[i]||v);
  if(solved)for(let x=0;x<runs.length;x++){let s=0,m=0;for(const j of runs[x].cells){const b=1<<(val[j]-1);if(m&b)return DEAD();m|=b;s+=val[j]}if(s!==sums[x])return DEAD()}
  return {solved,dead:false,uses,maxTech,grid:Array.from(val),cand};
}

// Bijsturen tot de puzzel met de technieken van dit niveau helemaal op te lossen is (en dus één oplossing heeft):
// steeds een cijfer veranderen in een vakje waar de oplosser vastloopt, of twee cijfers in één som ruilen.
// Een verandering blijft als er daarna niet meer vakjes open blijven (soms ook als het iets slechter wordt).
function kkClimb(P,sol,tier,rng,steps){
  const {runs,cr}=kkRuns(P.W,P.H,P.blk);
  const sumsOf=()=>{const s={};for(const r of runs){let x=0;for(const j of r.cells)x+=sol[j];s[r.clue*2+r.dir]=x}return s};
  const base=Math.min(tier,3);
  // score = aantal mogelijkheden dat na het logisch oplossen nog over is (0 = opgelost); daalt ook als er nog niets vastligt
  const score=()=>{P.sums=sumsOf();const r=kkSolve(P,base);if(r.solved)return {s:0,r};
    const open=[];let s=0;r.grid.forEach((v,i)=>{if(!P.blk[i]&&!v){open.push(i);s+=KK.PC[r.cand[i]]}});
    // vooruitdenken pas proberen als er nog maar een paar vakjes open zijn (scheelt veel rekenwerk)
    if(tier>=4&&open.length<=14){const r4=kkSolve(P,4,{budget:{n:120}});if(r4.solved)return {s:0,r:r4}}
    return {s,r,open}};
  const usedBy=(x,skip)=>{let m=0;for(const j of runs[x].cells)if(j!==skip)m|=1<<(sol[j]-1);return m};
  let cur=score(),bestS=cur.s,bestAt=0;
  for(let step=0;step<steps&&cur.s>0;step++){
    if(step-bestAt>150)break; // komt niet meer verder: liever een nieuw patroon
    const i=cur.open[Math.floor(rng()*cur.open.length)],[a,b]=cr[i];
    let undo=null;
    if(rng()<.6){ // ander cijfer in dit vakje
      const busy=usedBy(a,i)|usedBy(b,i),opts=[];for(let d=1;d<=9;d++)if(d!==sol[i]&&!(busy>>(d-1)&1))opts.push(d);
      if(!opts.length)continue;
      let tot=0;for(const d of opts)tot+=KW[d-1];let x=rng()*tot,d=opts[0];for(const o of opts){x-=KW[o-1];if(x<=0){d=o;break}}
      const old=sol[i];sol[i]=d;undo=()=>{sol[i]=old};
    }else{ // twee cijfers in dezelfde som ruilen (die som blijft gelijk, de kruisende sommen veranderen)
      const x=rng()<.5?a:b,other=runs[x].cells.filter(j=>j!==i);const j=other[Math.floor(rng()*other.length)];
      const xi=cr[i].find(y=>y!==x),xj=cr[j].find(y=>y!==x);
      if(usedBy(xi,i)>>(sol[j]-1)&1||usedBy(xj,j)>>(sol[i]-1)&1)continue;
      [sol[i],sol[j]]=[sol[j],sol[i]];undo=()=>{[sol[i],sol[j]]=[sol[j],sol[i]]};
    }
    const nx=score();
    if(nx.s<=cur.s||rng()<.08)cur=nx;else undo();
    if(cur.s<bestS){bestS=cur.s;bestAt=step}
  }
  P.sums=sumsOf();
  return cur.s===0?cur.r:null;
}

// Niveaus 1-9: groter bord, langere sommen en zwaardere technieken.
// [niveau, breedte=hoogte (met rand), langste som, aandeel zwart, zwaarste techniek, techniek die nodig is, hoe vaak, pogingen, stappen bijsturen]
const KLEVELS={};
[
 [1,5,3,.25,1,0,0,20,150],
 [2,6,4,.2,1,0,0,20,200],
 [3,7,5,.22,2,2,2,20,250],
 [4,8,5,.24,2,2,4,20,300],
 [5,8,6,.24,3,3,1,20,300],
 [6,9,6,.26,3,3,3,20,400],
 [7,10,7,.26,3,3,5,20,500],
 [8,11,7,.28,3,3,8,20,600],
 [9,12,8,.28,3,3,12,20,700]
].forEach(([k,n,maxLen,dens,tier,needT,needN,tries,steps])=>KLEVELS[k]={n,maxLen,dens,tier,needT,needN,tries,steps,label:'Niveau '+k});

// Deterministisch per code. Logisch oplosbaar = precies één oplossing.
function generate(diff,seed){
  const L=KLEVELS[diff],rng=mulberry32(seed),W=L.n,H=L.n;
  let best=null;
  // zelden lukt het niet in L.tries pogingen: dan verder zoeken, zodat elke code (ook in een boekje) een puzzel geeft
  for(let attempt=0;attempt<L.tries||(!best&&attempt<5*L.tries);attempt++){
    const blk=kkPattern(W,H,L.maxLen,L.dens,rng);if(!blk)continue;
    const {runs,cr}=kkRuns(W,H,blk);
    const sol=kkFill(W,H,blk,runs,cr,rng);if(!sol)continue;
    const P={W,H,blk,sums:{}};
    const r=kkClimb(P,sol,L.tier,rng,L.steps);if(!r)continue;
    const sc=L.needT?r.uses[L.needT]:0;
    if(best&&sc<=best.score)continue;
    best={diff,seed,W,H,blk:Array.from(blk),sums:P.sums,sol:Array.from(sol),score:sc};
    if(sc>=L.needN)return best;
  }
  return best;
}
if(typeof module!=='undefined')module.exports={generate,kkSolve,kkRuns,kkPattern,kkFill,kkClimb,KLEVELS,KK,KAKURO_TECH};
