// Hoe lang duurt het maken van een puzzel, per spel en niveau? Draaien: node tests/timing.js [aantal codes] [spel,spel]
// Op een telefoon is het ongeveer 3 tot 5 keer zo traag als op een laptop; de app maakt puzzels vooraf
// op de achtergrond (3 per niveau), dus je merkt het vooral bij snel achter elkaar 'Nieuwe puzzel'.
const {load,GAMES}=require('./load');
const N=+(process.argv[2]||5),only=process.argv[3]?process.argv[3].split(','):null;
const pad=(s,n)=>String(s).padStart(n);
console.log('spel'.padEnd(14)+[1,2,3,4,5,6,7,8,9].map(d=>pad('niv '+d,11)).join('')+'   (gemiddeld / langste, in ms)');
for(const [name,g] of Object.entries(GAMES)){if(only&&!only.includes(name))continue;
  const ctx=load(...g.files),LV=ctx.run(g.levels);let line=name.padEnd(14);
  for(const d of Object.keys(LV).map(Number)){const t=[];
    for(let s=1;s<=N;s++){const seed=s*7919%99999+1,t0=process.hrtime.bigint();ctx.run(`generate(${d},${seed})`);t.push(Number(process.hrtime.bigint()-t0)/1e6)}
    line+=pad(Math.round(t.reduce((a,b)=>a+b,0)/t.length)+'/'+Math.round(Math.max(...t)),11)}
  console.log(line);
}
