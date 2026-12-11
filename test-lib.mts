import { PRESETS, generateCss, generateTailwind, generateHtml, coverage, overlappingIds, clampItem, makeItem, slug } from "./lib/grid.ts";
let fails=0; const eq=(a:any,b:any,m:string)=>{if(JSON.stringify(a)!==JSON.stringify(b)){console.log("FAIL",m,a,b);fails++}};
for(const p of PRESETS){const s=p.state(); eq(overlappingIds(s.items).size,0,p.name+" no overlap"); console.log(p.name, s.cols+"x"+s.rows, s.items.length+" items", coverage(s)+"% covered");}
const s=PRESETS[1].state();
if(!generateCss(s).includes("grid-template-columns: repeat(4, 1fr)")){console.log("FAIL css");fails++}
if(!generateTailwind(s).includes("grid-cols-4")){console.log("FAIL tw");fails++}
if(!generateHtml(s).includes("<!DOCTYPE html>")){console.log("FAIL html");fails++}
eq(slug("Hero Photo!"),"hero-photo","slug");
const c=clampItem(makeItem({name:"X",col:9,row:9,colSpan:5,rowSpan:5}),4,3);
eq([c.col,c.row,c.colSpan,c.rowSpan],[1,1,4,3],"clamp");
console.log(fails?fails+" FAILURES":"ALL TESTS PASS"); process.exit(fails?1:0);
