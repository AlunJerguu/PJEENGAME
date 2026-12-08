/* PJEENGame Phase 1: local calendar days, per-item recall records. */
(function(root){'use strict';
const KEY='pjee_smart_memory_v1', own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const day=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
function plus(d,n){const x=new Date(d);x.setDate(x.getDate()+n);return day(x)}
function valid(s){return s&&s.version===1&&s.records&&typeof s.records==='object'&&!Array.isArray(s.records)&&Object.values(s.records).every(r=>r&&Number.isInteger(r.level)&&r.level>=1&&r.level<=4&&/^\d{4}-\d{2}-\d{2}$/.test(r.due)&&/^\d{4}-\d{2}-\d{2}$/.test(r.first)&&typeof r.signature==='string')}
function load(st){const raw=st.getItem(KEY);if(raw===null)return {version:1,records:Object.create(null)};const s=JSON.parse(raw);if(!valid(s))throw Error('ข้อมูลความจำไม่ถูกต้อง');s.records=Object.assign(Object.create(null),s.records);return s}
function items(st){const a=JSON.parse(st.getItem('pjee_items')||'[]');if(!Array.isArray(a))throw Error('ข้อมูลบทเรียนไม่ถูกต้อง');return a.filter(x=>x&&typeof x.id==='string'&&typeof x.hanzi==='string'&&x.hanzi.trim()&&['word','sentence'].includes(x.type))}
const sig=x=>JSON.stringify([x.hanzi,x.meaning||'',x.pinyin||'',x.type]);
function prune(st){const s=load(st),m=new Map(items(st).map(x=>[x.id,x]));let changed=false;for(const id of Object.keys(s.records)){if(!m.has(id)||s.records[id].signature!==sig(m.get(id))){delete s.records[id];changed=true}}if(changed)st.setItem(KEY,JSON.stringify(s));return s}
function plan(st,now=new Date()){const s=prune(st),a=items(st),today=day(now),seen=Object.values(s.records).filter(r=>r.first===today).length;return {due:a.filter(x=>own(s.records,x.id)&&s.records[x.id].due<=today),fresh:a.filter(x=>!own(s.records,x.id)).slice(0,Math.max(0,5-seen)),levels:[0,1,2,3,4].map(n=>a.filter(x=>(s.records[x.id]?.level||0)===n).length)}}
function rate(st,id,grade,now=new Date()){if(!['again','hard','good'].includes(grade))throw Error('ระดับไม่ถูกต้อง');const s=prune(st),x=items(st).find(x=>x.id===id);if(!x)throw Error('คำนี้ถูกลบแล้ว');const old=s.records[id],today=day(now);if(!old&&Object.values(s.records).filter(r=>r.first===today).length>=5)throw Error('ครบ 5 คำใหม่ของวันนี้แล้ว');const level=grade==='again'?1:grade==='hard'?Math.max(1,(old?.level||1)-1):Math.min(4,(old?.level||0)+(old&&old.due>today?0:1));const interval=grade==='again'?0:grade==='hard'?1:[0,1,3,7,14][level];s.records[id]={level,due:plus(now,interval),first:old?.first||today,signature:sig(x)};st.setItem(KEY,JSON.stringify(s));return s.records[id]}
root.PjeeMemory={KEY,valid,load,items,prune,plan,rate,day};
})(typeof window==='undefined'?globalThis:window);
