(function(root){'use strict';
const fields=['hanzi','pinyin','thaiReading','meaning'];
const valid=x=>!!x&&fields.every(k=>typeof x[k]==='string'&&x[k].trim())&&/\p{Script=Han}/u.test(x.hanzi);
const row=s=>{let a=s.includes('\t')?s.split('\t'):s.split('|');if(!a[0].trim())a.shift();if(a.length&& !a[a.length-1].trim())a.pop();if(a.length===5&&/^\d+[.)]?$/.test(a[0].trim()))a.shift();if(a.length!==4)return null;const x=Object.fromEntries(fields.map((k,i)=>[k,a[i].trim()]));return valid(x)?x:null};
const sample='#ประโยค\n今天发什么纸？ | Jīntiān fā shénme zhǐ? | จินเทียน ฟา เสินเมอ จื่อ? | วันนี้ส่งกระดาษชนิดไหนออก?\n\n#คำศัพท์\n今天 | jīntiān | จินเทียน | วันนี้\n发 | fā | ฟา | ส่งออก / จัดส่ง\n什么 | shénme | เสินเมอ | อะไร / ชนิดไหน\n纸 | zhǐ | จื่อ | กระดาษ';
const marked=s=>/^\s*#\s*(ประโยค|คำศัพท์)\s*$/m.test(s);
function parse(s){const rows=[],errors=[];let mode='',current=null,total=0;const err=(line,msg)=>errors.push({line,msg});function end(line){if(mode==='sentence')err(line,'ยังไม่มีข้อมูลประโยค');if(mode==='words'&&current&&!current.breakdown.length)err(line,'ยังไม่มีคำศัพท์ย่อย');mode='';current=null;}
s.split(/\r?\n/).forEach((raw,i)=>{const line=i+1,t=raw.trim();if(!t||/^```\w*$/.test(t))return;if(/^---+$/.test(t)){end(line);return;}if(/^#\s*ประโยค$/.test(t)){end(line);mode='sentence';total++;return;}if(/^#\s*คำศัพท์$/.test(t)){if(mode!=='after'||!current){err(line,'ต้องมีประโยคก่อนคำศัพท์');return;}mode='words';return;}const x=row(t);if(!x){err(line,'ต้องมีข้อมูล 4 ช่อง คั่นด้วย | หรือ Tab');return;}if(mode==='sentence'){current={...x,line,type:'sentence',breakdown:[]};rows.push(current);mode='after';}else if(mode==='words'){current.breakdown.push(x);}else{err(line,'เริ่มด้วย #ประโยค หรือคั่นประโยคด้วย ---');}});end(s.split(/\r?\n/).length);return {rows,errors,total};}
function parseParts(s){const rows=[],errors=[];s.split(/\r?\n/).forEach((v,i)=>{if(!v.trim())return;const x=row(v.trim());if(x)rows.push(x);else errors.push(i+1)});return {rows,errors};}
const formatParts=a=>a.filter(valid).map(x=>fields.map(k=>x[k]).join(' | ')).join('\n');
const parts=x=>Array.isArray(x?.breakdown)?x.breakdown.filter(valid):[];
const api={sample,marked,parse,parseParts,formatParts,parts,valid};if(typeof module==='object'&&module.exports)module.exports=api;else root.PjeeSentence=api;
})(typeof globalThis!=='undefined'?globalThis:this);
