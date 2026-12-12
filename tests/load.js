// Laadt engine-bestanden in een eigen vm-context, zoals de browser ze laadt (gewone scripts met
// globale functies). Zo testen we de engines zonder ze aan te passen.
const vm=require('vm'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..');
function load(...files){
  const ctx={console,Math,Map,Set,Uint8Array,Uint16Array,Uint32Array,Int8Array,Int16Array,Int32Array,Float64Array,Array,Object,JSON,Date,String,Number,Boolean,RegExp,module:undefined};
  vm.createContext(ctx);
  for(const f of files){
    let src=fs.readFileSync(path.join(ROOT,f),'utf8');
    if(f.endsWith('.html'))src=src.match(/<script id="engine">([\s\S]*?)<\/script>/)[1]; // Tectonic heeft de engine in de pagina
    vm.runInContext(src,ctx,{filename:f});
  }
  // generate() maakt objecten in de vm; via JSON krijgen we gewone objecten (zoals bij opslaan in localStorage)
  ctx.gen=(d,s)=>{const p=vm.runInContext(`generate(${d},${s})`,ctx);return p?JSON.parse(JSON.stringify(p)):p};
  ctx.run=code=>vm.runInContext(code,ctx);
  return ctx;
}
// Alle spellen met hun bestanden en de naam van hun niveautabel.
const GAMES={
  tectonic:{files:['tectonic.html'],levels:'LEVELS'},
  binair:{files:['binair-engine.js'],levels:'BLEVELS'},
  hashi:{files:['hashi-engine.js'],levels:'HLEVELS'},
  hanjie:{files:['hanjie-engine.js'],levels:'JLEVELS'},
  zeeslag:{files:['zeeslag-engine.js'],levels:'ZLEVELS'},
  codekraker:{files:['codekraker-words.js','codekraker-engine.js'],levels:'CLEVELS'},
  sudoku:{files:['sudoku-engine.js'],levels:'SLEVELS'},
  moord:{files:['moord-engine.js'],levels:'MLEVELS'},
  tent:{files:['tent-engine.js'],levels:'TLEVELS'},
  kakuro:{files:['kakuro-engine.js'],levels:'KLEVELS'},
  calcudoku:{files:['calcudoku-engine.js'],levels:'CLEVELS'},
  paardensprong:{files:['paard-data.js','paard-engine.js'],levels:'PLEVELS'}
};
module.exports={load,ROOT,GAMES};
