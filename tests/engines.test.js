// Tests voor alle puzzelmakers. Draaien: node --test tests/
// Extra zwaar (meer codes en de brute-force-controle op alle niveaus): FULL=1 SEEDS=1,2,3,4,5 node --test tests/
const {describe,it}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('vm'),fs=require('fs'),path=require('path');
const {load,GAMES,ROOT}=require('./load');
const CHECK=require('./check');

const SEEDS=(process.env.SEEDS||'1,2,3').split(',').map(Number);
const FULL=!!process.env.FULL;
// Tot welk niveau de brute-force-telling standaard meedoet; hogere niveaus duren te lang voor elke keer (wel met FULL=1).
const BRUTE_UP_TO={tectonic:9,binair:9,hashi:6,hanjie:6,zeeslag:5,sudoku:9,moord:6,tent:8,kakuro:7,calcudoku:7};
const seedOf=s=>s*7919%99999+1;

for(const [name,g] of Object.entries(GAMES)){
  describe(name,()=>{
    const ctx=load(...g.files),LV=ctx.run(g.levels);
    for(const d of Object.keys(LV).map(Number)){
      it(`niveau ${d}: puzzel, zelfde code = zelfde puzzel, oplossing klopt${CHECK[name].count?', één oplossing':''}`,t=>{
        for(const s of SEEDS){const seed=seedOf(s),p=ctx.gen(d,seed),code=`${name} ${d}-${seed}`;
          assert.ok(p,`${code}: geen puzzel gemaakt`);
          assert.equal(p.diff,d,`${code}: verkeerd niveau`);
          if(s===SEEDS[0])assert.deepEqual(ctx.gen(d,seed),p,`${code}: dezelfde code geeft een andere puzzel`);
          assert.equal(CHECK[name].valid(p,ctx),'',`${code}: oplossing breekt een regel`);
          if(CHECK[name].count&&(FULL||d<=(BRUTE_UP_TO[name]||0))){
            const c=CHECK[name].count(p,ctx,2);
            if(c.complete)assert.equal(c.n,1,`${code}: ${c.n} oplossingen in plaats van precies één`);
            else t.diagnostic(`${code}: zoekgrens bereikt, uniek niet nagerekend`);
          }
        }
      });
    }
  });
}

// Boekjes worden gedeeld via hun code: dezelfde code moet altijd dezelfde bladzijdes geven, ook na nieuwe spellen.
describe('boekjes',()=>{
  const ctx={location:{search:''},localStorage:{getItem:()=>null,setItem(){},removeItem(){}},URLSearchParams,JSON,Math,String,Array,Object};
  vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(ROOT,'booklet.js'),'utf8')+';this.BOOK=BOOK',ctx);
  const FIXED={
    "57M12-48213": "J5-17225 N5-25212 C5-32944 Z5-41254 H6-48867 B6-56684 F6-64671 H6-72624 B7-80441 F7-88428 Z7-96687 J7-4335",
    "35G20-777": "S3-3200 N3-11034 J3-18885 H3-26770 C3-34604 Z3-42914 B3-50425 F4-58412 C4-66280 F4-74250 S4-82390 B4-90020 H4-98041 J4-5995 N5-13982 Z5-22105 J5-29752 S5-37824 H5-45556 B5-53373",
    "13A12-1": "W1-1611 S1-9462 F1-17160 B1-25011 C2-32947 Z2-41257 J2-48904 H2-56789 N3-64810 W3-72882 S3-80733 J3-88499",
    "79A20-99999": "N7-1327 S7-9331 F7-17029 J7-25016 H7-32901 Z7-41126 C7-48654 W8-56913 B8-64475 F8-72462 W8-80670 N8-88436 B8-96151 S8-4360 H9-12092 Z9-20317 C9-27845 J9-35883 N9-43870 Z9-51993",
    "35E20-34931": "D3-77163 X3-85422 W3-93324 S3-1176 B3-8806 H3-16827 T3-24950 F4-32631 C4-40499 P4-48639 N4-56524 Z4-64647 J4-72294 S4-80366 F5-88064 J5-96051 X5-4209 B5-11754 T5-19979 Z5-28000",
    "46T12-5": "T4-2084 T4-10003 T4-17922 T4-25841 T5-33760 T5-41679 T5-49598 T5-57517 T6-65436 T6-73355 T6-81274 T6-89193",
    "13P12-42": "P1-6863 P1-14782 P1-22701 P1-30620 P2-38539 P2-46458 P2-54377 P2-62296 P3-70215 P3-78134 P3-86053 P3-93972"
  };
  for(const [code,want] of Object.entries(FIXED))it(code,()=>{
    const b=ctx.BOOK.parse(code);assert.ok(b,'code wordt niet herkend');
    assert.equal(ctx.BOOK.pages(b).map(x=>x.type+x.diff+'-'+x.seed).join(' '),want)});
  it('de nieuwste gemengde mix bevat alle spellen',()=>{
    const all=Object.keys(ctx.BOOK.GAMES),pages=ctx.BOOK.pages(ctx.BOOK.parse('19E40-1'));
    for(const t of all)assert.ok(pages.some(p=>p.type===t),'ontbreekt in de mix: '+t)});
  it('elk spel in het boekje heeft een pagina die bestaat',()=>{
    for(const g of Object.values(ctx.BOOK.GAMES))assert.ok(fs.existsSync(path.join(ROOT,g.page)),g.page)});
});

// Letterbijenkorf: de verkort opgeslagen woordenlijsten pakken uit tot nette lijsten.
describe('bijenkorf woorden',()=>{
  const ctx={};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(ROOT,'bee-words.js'),'utf8')+';this.L=[BEE_ALL,BEE_CORE,BEE_PUZ]',ctx);
  const [all,core,puz]=ctx.L.map(s=>s.split(' '));
  it('BEE_ALL en BEE_CORE: gesorteerd, uniek, alleen a-z, minstens 4 letters',()=>{
    for(const w of [all,core]){for(let i=0;i<w.length;i++){assert.match(w[i],/^[a-z]{4,}$/,w[i]);if(i)assert.ok(w[i-1]<w[i],`niet gesorteerd of dubbel: ${w[i-1]} ${w[i]}`)}}});
  it('elk kernwoord staat ook in de volledige lijst',()=>{const s=new Set(all);for(const w of core)assert.ok(s.has(w),w)});
  it('lijsten zijn niet leeg',()=>{assert.ok(all.length>100000&&core.length>10000&&puz.length>1000)});
});

// Paardensprong 3×3: het woord mag maar op één manier te lezen zijn.
describe('paardensprong woorden',()=>{
  const ctx=load('paard-data.js','paard-engine.js');
  const words=new Set(),add=s=>s.split(' ').forEach(w=>words.add(w));
  add(fs.readFileSync(path.join(ROOT,'codekraker-words.js'),'utf8').match(/CK_WORDS="([^"]*)"/)[1]);
  // bee-words.js is verkort opgeslagen: laden zoals de browser, dan BEE_ALL gebruiken
  const bee={};vm.createContext(bee);vm.runInContext(fs.readFileSync(path.join(ROOT,'bee-words.js'),'utf8')+';this.all=BEE_ALL',bee);
  assert.ok(bee.all&&bee.all.length>100000,'woordenlijst van de Letterbijenkorf niet gevonden');add(bee.all);
  let lingo=0;for(const m of fs.readFileSync(path.join(ROOT,'lingo-words.js'),'utf8').matchAll(/"([a-z ]{50,})"/g)){add(m[1]);lingo++}
  assert.ok(lingo>0,'woordenlijst van Lingo niet gevonden');
  const ring=ctx.run('PD_RING');
  for(const list of ['PD_A','PD_B'])it(list+': 8 letters, a-z, niet dubbel, maar één leesrichting',()=>{
    const ws=ctx.run(list);assert.equal(new Set(ws).size,ws.length,'dubbele woorden');
    for(const w of ws){assert.match(w,/^[a-z]{8}$/,w);
      for(let s=0;s<8;s++)for(const d of [1,-1]){let r='';for(let k=0;k<8;k++)r+=w[(s+d*k+16)%8];
        assert.ok(r===w||!words.has(r),`${w} is ook te lezen als ${r}`)}}});
  it('spreekwoorden passen op het grootste bord (6×6)',()=>{
    assert.ok(ctx.run('PD_SAY.every(s=>pdLetters(s).length<=36)'))});
  it('letters met accent tellen gewoon mee (één = een)',()=>{
    assert.equal(ctx.run('pdLetters("Rome is niet in één dag gebouwd")'),'romeisnietineendaggebouwd')});
  it('elk niveau heeft genoeg keus',()=>{
    for(let d=1;d<=9;d++){const L=ctx.run(`PLEVELS[${d}]`);assert.ok(ctx.run(`pdSource(PLEVELS[${d}]).length`)>=10,'niveau '+d+' heeft weinig keus ('+L.src+')')}});
});
