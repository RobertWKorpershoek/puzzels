// ===== Paardensprong engine =====
// Lees een woord of spreekwoord door als het paard bij schaken van vakje naar vakje te springen:
// twee vakjes in de ene richting en dan één opzij. Je gebruikt elk vakje precies één keer.
// Bord R×C; letters[i] = letter of '' (leeg vakje, hoort er niet bij). path = de oplossing (volgorde van vakjes).
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuffle(arr,rng){for(let i=arr.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}return arr}

const PJ=[[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]];
function knightMoves(R,C){const out=[];for(let i=0;i<R*C;i++){const r=Math.floor(i/C),c=i%C,m=[];for(const [dr,dc] of PJ){const rr=r+dr,cc=c+dc;if(rr>=0&&cc>=0&&rr<R&&cc<C)m.push(rr*C+cc)}out.push(m)}return out}
const isJump=(a,b,C)=>{const dr=Math.abs(Math.floor(a/C)-Math.floor(b/C)),dc=Math.abs(a%C-b%C);return dr*dc===2};
// 3×3: de acht randvakjes vormen samen één rondje van sprongen
const PD_RING=[0,5,6,1,8,3,2,7];

// Een willekeurige sprongenroute van precies L vakjes (Warnsdorff: eerst naar vakjes met de minste uitwegen).
function knightPath(R,C,L,rng){
  const N=R*C,M=knightMoves(R,C);
  for(let attempt=0;attempt<300;attempt++){
    const used=new Uint8Array(N),path=[Math.floor(rng()*N)];used[path[0]]=1;let nodes=0;
    const deg=j=>{let d=0;for(const k of M[j])if(!used[k])d++;return d};
    const rec=()=>{if(path.length===L)return true;if(++nodes>4000)return false;
      const opts=shuffle(M[path[path.length-1]].filter(j=>!used[j]),rng).sort((a,b)=>deg(a)-deg(b));
      for(const j of opts){used[j]=1;path.push(j);if(rec())return true;path.pop();used[j]=0}
      return false};
    if(rec())return path;
  }
  return null;
}
function boardFor(L){return L===8?[3,3]:L===12?[3,4]:L<=15?[4,4]:L<=20?[4,5]:L<=25?[5,5]:L<=30?[5,6]:[6,6]}

// Niveaus: [niveau, bron, kortste, langste, beginvakje tonen, woordlengtes tonen]
const PLEVELS={};
[
 [1,'A',8,8,1,1],
 [2,'A',8,8,0,1],
 [3,'B',8,8,0,1],
 [4,'LONG',12,13,1,1],
 [5,'LONG',12,15,0,1],
 [6,'SAY',10,20,1,1],
 [7,'SAY',18,25,0,1],
 [8,'SAY',21,30,0,1],
 [9,'SAY',24,36,0,0]
].forEach(([k,src,min,max,start,lens])=>PLEVELS[k]={src,min,max,start:!!start,lens:!!lens,label:'Niveau '+k});
// alleen de letters a-z (één → een), zoals ze op het bord staan
const pdPlain=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const pdLetters=s=>pdPlain(s).replace(/[^a-z]/g,'');
function pdSource(L){
  const list=L.src==='A'?PD_A:L.src==='B'?PD_B:L.src==='LONG'?PD_LONG:PD_SAY;
  return list.filter(s=>{const n=pdLetters(s).length;return n>=L.min&&n<=L.max});
}

// Deterministisch per code.
function generate(diff,seed){
  const L=PLEVELS[diff],rng=mulberry32(seed),src=pdSource(L);if(!src.length)return null;
  const text=src[Math.floor(rng()*src.length)],answer=pdLetters(text),n=answer.length,[R,C]=boardFor(n);
  let path;
  if(n===8){const s=Math.floor(rng()*8),d=rng()<.5?1:-1;path=[];for(let k=0;k<8;k++)path.push(PD_RING[(s+d*k+16)%8])}
  else path=knightPath(R,C,n,rng);
  if(!path)return null;
  const letters=new Array(R*C).fill('');path.forEach((i,k)=>letters[i]=answer[k]);
  const lens=L.src==='SAY'?pdPlain(text).replace(/[^a-z ]/g,'').split(/\s+/).filter(Boolean).map(w=>w.length):[n];
  return {diff,seed,R,C,letters,path,answer,text,lens,start:L.start?path[0]:-1,showLens:L.lens,score:0};
}

// Kan de route seq nog worden afgemaakt zodat het antwoord er staat? Geeft de afgemaakte route, of null.
function pdComplete(P,seq){
  const N=P.R*P.C,used=new Uint8Array(N),out=seq.slice(),A=P.answer;
  for(let k=0;k<seq.length;k++){if(P.letters[seq[k]]!==A[k])return null;if(used[seq[k]])return null;used[seq[k]]=1;if(k&&!isJump(seq[k-1],seq[k],P.C))return null}
  const M=knightMoves(P.R,P.C);let nodes=0;
  const rec=()=>{if(out.length===A.length)return true;if(++nodes>20000)return false;
    const next=out.length?M[out[out.length-1]]:[...Array(N).keys()];
    for(const j of next){if(used[j]||P.letters[j]!==A[out.length])continue;used[j]=1;out.push(j);if(rec())return true;out.pop();used[j]=0}
    return false};
  return rec()?out:null;
}
if(typeof module!=='undefined')module.exports={generate,knightPath,knightMoves,isJump,pdComplete,PLEVELS,PD_RING,boardFor,pdLetters};
