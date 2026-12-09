/* PJEENGame V3.3 Phase 1 — local learning engine. No network dependencies. */
(function(root){
'use strict';
const KEY='pjee_learning_v33', DAY=86400000, SKILLS=['read','listen','speak','write','recall'];
const MODES=['quiz','match','flip','arrange','speak','write','talk','study'];
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const validId=x=>typeof x==='string'&&x.length>0&&x.length<=300;
const int=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const stamp=x=>Number.isFinite(x)&&x>=0&&x<=8640000000000000;
const fresh=()=>({version:1,records:[],resume:null});
function validate(s){return obj(s)&&s.version===1&&Array.isArray(s.records)&&s.records.length<=100000&&new Set(s.records.map(r=>r&&r.id)).size===s.records.length&&s.records.every(r=>obj(r)&&validId(r.id)&&typeof r.signature==='string'&&r.signature.length<=100000&&obj(r.skills)&&Object.entries(r.skills).every(([k,v])=>SKILLS.includes(k)&&obj(v)&&int(v.level,0,5)&&int(v.attempts,1,100000000)&&int(v.correct,0,v.attempts)&&stamp(v.last)&&stamp(v.due)&&int(v.streak,0,v.attempts)&&int(v.hinted,0,v.attempts)))&&(!own(s,'libraryCursor')||s.libraryCursor===null||obj(s.libraryCursor)&&validId(s.libraryCursor.id)&&stamp(s.libraryCursor.at))&&(s.resume===null||obj(s.resume)&&MODES.includes(s.resume.mode)&&Array.isArray(s.resume.ids)&&s.resume.ids.length<=10000&&s.resume.ids.every(validId)&&int(s.resume.index,0,s.resume.ids.length));}
function create(storage,clock=()=>Date.now()){
 const read=(k,fallback)=>{const raw=storage.getItem(k);return raw===null?fallback:JSON.parse(raw);};
 const items=()=>{const v=read('pjee_items',[]);if(!Array.isArray(v))throw Error('Invalid pjee_items');return v.filter(x=>x&&validId(x.id));};
 const signature=x=>JSON.stringify([x.hanzi||'',x.meaning||'',x.type||'']);
 function load(){const s=read(KEY,fresh());if(!validate(s))throw Error('Invalid learning data');return s;}
 function save(s){if(!validate(s))throw Error('Invalid learning state');storage.setItem(KEY,JSON.stringify(s));return s;}
 function clean(s,list){const map=new Map(list.map(x=>[x.id,signature(x)]));s.records=s.records.filter(r=>map.get(r.id)===r.signature);if(s.resume&&s.resume.ids.some(id=>!map.has(id)))s.resume=null;if(s.libraryCursor&&!map.has(s.libraryCursor.id))s.libraryCursor=null;return s;}
 function prune(){const s=load(), before=JSON.stringify(s);clean(s,items());if(before!==JSON.stringify(s))save(s);return true;}
 function state(){return clean(load(),items());}
 function recordMany(events){if(!Array.isArray(events))throw Error('Invalid events');const list=items(),map=new Map(list.map(x=>[x.id,x])),s=clean(load(),list),rows=new Map(s.records.map(r=>[r.id,r]));let changed=false;for(const e of events){if(!obj(e)||!validId(e.id)||!SKILLS.includes(e.skill)||!['again','hard','good'].includes(e.grade))throw Error('Invalid learning event');const it=map.get(e.id);if(!it)continue;const now=clock();if(!stamp(now))throw Error('Invalid clock');let r=rows.get(e.id);if(!r){r={id:e.id,signature:signature(it),skills:{}};rows.set(e.id,r);s.records.push(r);}const old=r.skills[e.skill]||{level:0,attempts:0,correct:0,streak:0,hinted:0,last:0,due:0};const hinted=e.hinted===true;const good=e.grade==='good'&&!hinted;const grade=good?'good':e.grade==='again'?'again':'hard';let level=grade==='again'?1:grade==='hard'?Math.max(1,old.level-1):Math.min(5,Math.max(2,old.level+1));if(good&&old.attempts&&now<old.due)level=old.level||2;const due=grade==='again'?now+600000:grade==='hard'?now+DAY:now+([0,0,1,3,7,14][level]||1)*DAY; r.skills[e.skill]={level,attempts:old.attempts+1,correct:old.correct+(good?1:0),streak:good?old.streak+1:0,hinted:old.hinted+(hinted?1:0),last:now,due:good&&old.attempts&&now<old.due?old.due:due};changed=true;}if(changed)save(s);return s;}
 function select(skill,limit=5,scope){if(!SKILLS.includes(skill)||!int(limit,1,1000))throw Error('Invalid selection');const s=state(),map=new Map(s.records.map(r=>[r.id,r.skills[skill]])),now=clock();const list=items().filter(x=>!scope||scope.includes(x.id));return list.filter(x=>!map.get(x.id)||map.get(x.id).due<=now).sort((a,b)=>(map.get(a.id)?.due??Infinity)-(map.get(b.id)?.due??Infinity)||0).slice(0,limit);}
 function weak(skill){if(!SKILLS.includes(skill))throw Error('Invalid skill');return state().records.filter(r=>r.skills[skill]&&r.skills[skill].level<=1).map(r=>r.id);}
 function saveResume(mode,ids,index){const s=state();s.resume={mode,ids:ids.slice(),index};clean(s,items());save(s);return s.resume;}
 function clearResume(){const s=state();s.resume=null;save(s);}
 function difficulty(id,skill){const v=state().records.find(r=>r.id===id)?.skills[skill];return !v||v.level<=1?'learn':v.level<4?'normal':'challenge';}
 function saveLibraryCursor(id){const s=state();if(!items().some(x=>x.id===id))return false;s.libraryCursor={id,at:clock()};save(s);return true;}
 function reset(){storage.removeItem(KEY);}
 return {state,prune,recordMany,record:e=>recordMany([e]),select,weak,saveResume,clearResume,difficulty,saveLibraryCursor,reset};
}
// A bounded review queue: wrong or hinted items come back after up to two other items.
function reviewQueue(ids,cap=2){if(!Array.isArray(ids)||!ids.every(validId)||!int(cap,0,10))throw Error('Invalid queue');const queue=[...new Set(ids)],retries=new Map();return {next:()=>queue[0]??null,answer(grade){if(!['again','hard','good'].includes(grade))throw Error('Invalid grade');const id=queue.shift();if(id===undefined)return null;if(grade!=='good'&&(retries.get(id)||0)<cap){retries.set(id,(retries.get(id)||0)+1);queue.splice(Math.min(2,queue.length),0,id);}return id;},remaining:()=>queue.slice()};}
const api={KEY,SKILLS,create,validate,reviewQueue,groups:(ids)=>Array.from({length:Math.ceil(ids.length/5)},(_,i)=>ids.slice(i*5,i*5+5)),hints:item=>[item.pinyin||'',item.thaiReading||'',item.hanzi||'']};
if(typeof module==='object'&&module.exports)module.exports=api;else{root.PjeeLearningCore=api;root.PjeeLearning=create(root.localStorage);}
})(typeof window!=='undefined'?window:globalThis);
