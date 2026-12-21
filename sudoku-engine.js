// ===== Sudoku engine =====
// Regels: vul het 9×9-bord met 1 t/m 9; elke rij, kolom en elk blok van 3×3 bevat elk cijfer één keer.
// Bord: 81 vakjes, 0 = leeg. Kandidaten als bitmasker: bit (v-1) = cijfer v kan nog.
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuffle(arr,rng){for(let i=arr.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}return arr}

const SU=(()=>{
  const UNITS=[],CU=[],PEERS=[];
  for(let r=0;r<9;r++){const u=[];for(let c=0;c<9;c++)u.push(r*9+c);UNITS.push(u)}           // 0-8 rijen
  for(let c=0;c<9;c++){const u=[];for(let r=0;r<9;r++)u.push(r*9+c);UNITS.push(u)}           // 9-17 kolommen
  for(let b=0;b<9;b++){const u=[],r0=Math.floor(b/3)*3,c0=b%3*3;for(let r=0;r<3;r++)for(let c=0;c<3;c++)u.push((r0+r)*9+c0+c);UNITS.push(u)} // 18-26 blokken
  for(let i=0;i<81;i++){const r=Math.floor(i/9),c=i%9,b=Math.floor(r/3)*3+Math.floor(c/3);CU.push([r,9+c,18+b]);
    const s=new Set();for(const u of CU[i])for(const j of UNITS[u])if(j!==i)s.add(j);PEERS.push([...s])}
  const PC=new Uint8Array(512);for(let m=1;m<512;m++)PC[m]=PC[m>>1]+(m&1);
  const sees=(a,b)=>a!==b&&(CU[a][0]===CU[b][0]||CU[a][1]===CU[b][1]||CU[a][2]===CU[b][2]);
  const low=m=>31-Math.clz32(m&-m); // index van laagste bit
  return {UNITS,CU,PEERS,PC,sees,low};
})();

// Volledig ingevuld bord (willekeurig, deterministisch per rng).
function makeSolution(rng){
  const g=new Array(81).fill(0);
  const ok=(i,v)=>{for(const j of SU.PEERS[i])if(g[j]===v)return false;return true};
  const rec=i=>{if(i===81)return true;for(const v of shuffle([1,2,3,4,5,6,7,8,9],rng)){if(ok(i,v)){g[i]=v;if(rec(i+1))return true}}g[i]=0;return false};
  rec(0);return g;
}

// ===== Logische oplosser =====
// Technieken in oplopende moeilijkheid (zoals een puzzelaar ze leert):
//  1 verborgen enkele in een blok   ("waar kan de 5 in dit blok nog?")
//  2 verborgen enkele in rij/kolom
//  3 naakte enkele                  ("in dit vakje past alleen nog een 7")
//  4 vergrendelde kandidaten        (wijzend/claimend: de 3 in dit blok staat zeker op deze rij)
//  5 paren (naakt en verborgen)
//  6 drietallen, X-wing
//  7 Y-wing, XYZ-wing, swordfish, viertallen
//  8 vooruitdenken: "als hier een 4 staat, loopt het vast, dus het is de 8"
const TECH_NAMES=['','verborgen enkele (blok)','verborgen enkele (rij/kolom)','naakte enkele','vergrendelde kandidaten','paren','drietallen / X-wing','Y-wing / swordfish','vooruitdenken'];
function sudokuState(givens){
  const g=givens.slice(),c=new Array(81).fill(0);
  for(let i=0;i<81;i++)if(!g[i]){let m=511;for(const j of SU.PEERS[i])if(g[j])m&=~(1<<(g[j]-1));c[i]=m}
  return {g,c};
}
function logicSolve(givens,maxTier,opts){
  const st=opts&&opts.state?{g:opts.state.g.slice(),c:opts.state.c.slice()}:sudokuState(givens);
  const {g,c}=st,U=SU.UNITS,PC=SU.PC,uses=new Array(9).fill(0);
  const budget=opts&&opts.budget?opts.budget:{n:1e9};
  const place=(i,v)=>{g[i]=v;c[i]=0;const b=~(1<<(v-1));for(const j of SU.PEERS[i])c[j]&=b};
  const elim=(cells,mask)=>{let ch=false;for(const j of cells)if(!g[j]&&(c[j]&mask)){c[j]&=~mask;ch=true}return ch};
  function dead(){
    for(let i=0;i<81;i++)if(!g[i]&&!c[i])return true;
    for(const u of U){let have=0,can=0;for(const j of u){if(g[j])have|=1<<(g[j]-1);else can|=c[j]}if((have|can)!==511)return true}
    return false;
  }
  function hidden(from,to){
    for(let ui=from;ui<to;ui++){const u=U[ui];
      for(let d=0;d<9;d++){const b=1<<d;let n=0,at=-1;for(const j of u){if(g[j]===d+1){n=-1;break}if(c[j]&b){n++;at=j}}
        if(n===1){place(at,d+1);return true}}}
    return false;
  }
  function nakedSingle(){for(let i=0;i<81;i++)if(!g[i]&&PC[c[i]]===1){place(i,SU.low(c[i])+1);return true}return false}
  function locked(){
    // wijzend: kandidaat in een blok staat alleen op één rij/kolom
    for(let b=18;b<27;b++)for(let d=0;d<9;d++){const bit=1<<d;const cells=U[b].filter(j=>!g[j]&&c[j]&bit);if(cells.length<2)continue;
      for(const k of [0,1]){const line=SU.CU[cells[0]][k];if(cells.every(j=>SU.CU[j][k]===line)&&elim(U[line].filter(j=>SU.CU[j][2]!==b),bit))return true}}
    // claimend: kandidaat op een rij/kolom staat alleen in één blok
    for(let l=0;l<18;l++)for(let d=0;d<9;d++){const bit=1<<d;const cells=U[l].filter(j=>!g[j]&&c[j]&bit);if(cells.length<2)continue;
      const bx=SU.CU[cells[0]][2];if(cells.every(j=>SU.CU[j][2]===bx)&&elim(U[bx].filter(j=>!U[l].includes(j)),bit))return true}
    return false;
  }
  // naakte en verborgen groepjes van k vakjes/cijfers binnen één eenheid
  function subsets(k){
    for(const u of U){const empt=u.filter(j=>!g[j]);if(empt.length<=k)continue;
      // naakt: k vakjes die samen maar k kandidaten hebben
      const pool=empt.filter(j=>PC[c[j]]<=k);
      const pick=(start,chosen,mask)=>{
        if(chosen.length===k){if(PC[mask]!==k)return false;return elim(empt.filter(j=>!chosen.includes(j)),mask)}
        for(let x=start;x<pool.length;x++){const m=mask|c[pool[x]];if(PC[m]>k)continue;chosen.push(pool[x]);if(pick(x+1,chosen,m))return true;chosen.pop()}
        return false};
      if(pick(0,[],0))return true;
      // verborgen: k cijfers die samen maar in k vakjes kunnen
      const free=[];for(let d=0;d<9;d++){const bit=1<<d;const pl=empt.filter(j=>c[j]&bit);if(pl.length>=2&&pl.length<=k)free.push({bit,pl})}
      const pickH=(start,chosen,cells,dm)=>{
        if(chosen===k){if(cells.size!==k)return false;let ch=false;for(const j of cells)if(c[j]&~dm){c[j]&=dm;ch=true}return ch}
        for(let x=start;x<free.length;x++){const s=new Set(cells);for(const j of free[x].pl)s.add(j);if(s.size>k)continue;if(pickH(x+1,chosen+1,s,dm|free[x].bit))return true}
        return false};
      if(pickH(0,0,new Set(),0))return true;
    }
    return false;
  }
  // X-wing (n=2) en swordfish (n=3)
  function fish(n){
    for(let d=0;d<9;d++){const bit=1<<d;
      for(const [base,cover] of [[0,9],[9,0]]){
        const lines=[];for(let l=0;l<9;l++){const pos=[];for(let k=0;k<9;k++){const j=U[base+l][k];if(!g[j]&&c[j]&bit)pos.push(k)}if(pos.length>=2&&pos.length<=n)lines.push({l,pos})}
        const pick=(start,chosen,set)=>{
          if(chosen.length===n){if(set.size!==n)return false;let ch=false;
            for(const k of set)for(let l=0;l<9;l++){if(chosen.includes(l))continue;const j=U[cover+k][l];if(!g[j]&&c[j]&bit){c[j]&=~bit;ch=true}}
            return ch}
          for(let x=start;x<lines.length;x++){const s=new Set(set);for(const k of lines[x].pos)s.add(k);if(s.size>n)continue;chosen.push(lines[x].l);if(pick(x+1,chosen,s))return true;chosen.pop()}
          return false};
        if(pick(0,[],new Set()))return true;
      }}
    return false;
  }
  function wings(){
    for(let p=0;p<81;p++){if(g[p])continue;const pc=PC[c[p]];if(pc!==2&&pc!==3)continue;
      const wing=SU.PEERS[p].filter(j=>!g[j]&&PC[c[j]]===2&&(c[j]&c[p])&&PC[c[j]&c[p]]===(pc===2?1:2));
      for(let a=0;a<wing.length;a++)for(let b=a+1;b<wing.length;b++){const A=wing[a],B=wing[b];
        if(c[A]===c[B])continue;const z=c[A]&c[B];if(PC[z]!==1)continue;
        if(pc===2){ // Y-wing: scharnier {x,y}, poten {x,z} en {y,z}
          if((c[A]|c[B])!==(c[p]|z)||(z&c[p]))continue;
          const t=[];for(let j=0;j<81;j++)if(j!==A&&j!==B&&!g[j]&&(c[j]&z)&&SU.sees(j,A)&&SU.sees(j,B))t.push(j);
          if(elim(t,z))return true}
        else{ // XYZ-wing: scharnier {x,y,z}
          if((c[A]|c[B])!==c[p])continue;
          const t=[];for(let j=0;j<81;j++)if(j!==A&&j!==B&&j!==p&&!g[j]&&(c[j]&z)&&SU.sees(j,A)&&SU.sees(j,B)&&SU.sees(j,p))t.push(j);
          if(elim(t,z))return true}
      }}
    return false;
  }
  // vooruitdenken: probeer een kandidaat in een vakje met twee mogelijkheden; loopt het vast, dan valt hij af
  function trial(){
    const cells=[];for(let i=0;i<81;i++)if(!g[i]&&PC[c[i]]===2)cells.push(i);
    for(const i of cells){let m=c[i];while(m){const b=m&-m;m&=m-1;
      if(--budget.n<0)return false;
      const s={g:g.slice(),c:c.slice()};s.g[i]=SU.low(b)+1;s.c[i]=0;for(const j of SU.PEERS[i])s.c[j]&=~b;
      const r=logicSolve(null,7,{state:s,budget});
      if(r.dead){c[i]&=~b;return true}}}
    return false;
  }
  const TECH=[null,()=>hidden(18,27),()=>hidden(0,18),nakedSingle,locked,()=>subsets(2),()=>subsets(3)||fish(2),()=>wings()||fish(3)||subsets(4),trial];
  let maxTech=0;
  outer:while(true){
    if(dead())return {solved:false,dead:true,uses,maxTech};
    if(g.every(v=>v))break;
    for(let t=1;t<=maxTier;t++){if(TECH[t]()){uses[t]++;if(t>maxTech)maxTech=t;continue outer}}
    break;
  }
  return {solved:g.every(v=>v),dead:false,uses,maxTech,grid:g};
}

// Niveaus 1–9, zoals in de Denksport-boekjes: hogere niveaus vragen zwaardere technieken.
// [niveau, zwaarste techniek die mag, aandeel extra cijfers, techniek die nodig is, hoe vaak]
const SLEVELS={};
[
 [1,1,0.12,0,0,1],
 [2,2,0.05,0,0,1],
 [3,3,0,3,3,120],
 [4,4,0,4,1,60],
 [5,5,0,5,1,80],
 [6,6,0,6,1,400],
 [7,7,0,7,1,120],
 [8,7,0,7,2,400],
 [9,8,0,8,1,60]
].forEach(([k,tier,extra,needT,needN,tries])=>SLEVELS[k]={tier,extra,needT,needN,tries,label:'Niveau '+k});

// Deterministisch per code. Logisch oplosbaar = precies één oplossing.
function generate(diff,seed){
  const L=SLEVELS[diff],rng=mulberry32(seed);
  let best=null;
  // aantal keer de doeltechniek; bij gelijkspel telt de totale moeite (zodat de terugvaloptie niet te makkelijk is)
  const score=u=>L.needT?u[L.needT]+u.reduce((a,x,t)=>a+x*t*t,0)/1e4:0;
  for(let attempt=0;attempt<L.tries;attempt++){
    const sol=makeSolution(rng),giv=sol.slice();
    // symmetrisch weghalen (zoals in de krant): vakje i en zijn spiegelbeeld 80-i samen
    for(const i of shuffle([...Array(41).keys()],rng)){
      const a=giv[i],b=giv[80-i];giv[i]=0;giv[80-i]=0;
      if(!logicSolve(giv,L.tier,{budget:{n:400}}).solved){giv[i]=a;giv[80-i]=b}
    }
    const r=logicSolve(giv,L.tier);if(!r.solved)continue;
    const sc=score(r.uses);
    if(best&&sc<=best.score)continue;
    let out=giv.slice();
    if(L.extra){const empty=shuffle([...Array(81).keys()].filter(i=>!out[i]),rng);const k=Math.round(empty.length*L.extra);for(let t=0;t<k;t++)out[empty[t]]=sol[empty[t]]}
    best={diff,seed,givens:out,solution:sol,score:sc,clues:out.filter(v=>v).length};
    if(Math.floor(sc)>=L.needN)return best;
  }
  return best;
}
if(typeof module!=='undefined')module.exports={generate,logicSolve,SLEVELS,SU,makeSolution,TECH_NAMES};
