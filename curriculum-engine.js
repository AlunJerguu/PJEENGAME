(function(root){'use strict';
function resolve(lesson,items,sets){const codeBySet=new Map(sets.map(s=>[s.id,(/^([ABS]\d{2})(?:\b|\s|—)/.exec(s.name||'')||[])[1]]));const byId=new Map(items.map(x=>[x.id,x]));const byKey=new Map();for(const x of items){const k=JSON.stringify([codeBySet.get(x.setId),x.type,x.hanzi]);if(!byKey.has(k))byKey.set(k,x);}const found=new Map();for(const r of lesson.refs){const a=byId.get(r.id);const x=a&&a.hanzi===r.hanzi&&a.type===r.type&&codeBySet.get(a.setId)===r.code?a:byKey.get(JSON.stringify([r.code,r.type,r.hanzi]));if(x)found.set(x.id,x);}return [...found.values()];}
function read(storage,key){const raw=storage.getItem(key);const a=raw===null?[]:JSON.parse(raw);if(!Array.isArray(a))throw Error('ข้อมูลไม่ถูกต้อง: '+key);return a;}
function load(storage){return {items:read(storage,'pjee_items'),sets:read(storage,'pjee_sets')};}
const api={resolve,load};if(typeof module==='object'&&module.exports)module.exports=api;else root.PjeeCurriculum=api;
})(typeof window!=='undefined'?window:globalThis);
