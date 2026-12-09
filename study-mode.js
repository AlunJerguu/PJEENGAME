/* PJEENGame V3.3 Phase 2.2 — Study Mode inside the lesson library. */
(function(root){'use strict';
function session(ids, random=Math.random){
 if(!Array.isArray(ids)||!ids.length||ids.length>5||new Set(ids).size!==ids.length)throw Error('Invalid study group');
 let stage='learn', index=0, queue=null, results=new Map(), first=new Map(), attempts=0;
 function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
 function current(){return stage==='recall'?queue.next():stage==='done'?null:ids[index];}
 function advance(){if(!['learn','fade'].includes(stage))throw Error('Invalid stage');if(++index===ids.length){index=0;if(stage==='learn')stage='fade';else{stage='recall';queue=root.PjeeLearningCore.reviewQueue(shuffle(ids),2);}}}
 function answer(grade,hinted=false){if(stage!=='recall'||!['good','hard','again'].includes(grade))throw Error('Invalid answer');const id=current(),effective=hinted&&grade==='good'?'hard':grade; if(!first.has(id))first.set(id,effective);results.set(id,effective);attempts++;queue.answer(effective);if(!queue.next())stage='done';}
 return {current,advance,answer,info:()=>({stage,index,attempts,remaining:queue?.remaining().length||0,results:[...results],first:[...first]})};
}
if(typeof module==='object'&&module.exports){module.exports={session};return;}
function mount({getGroup,refresh,speak}){
 const $=id=>document.getElementById(id), dialog=$('studyDialog'), body=$('studyBody');let group, groups, selected=0, run=null, hint=0, revealed=false, busy=false, opener;
 const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
 const button=(label,fn,cls='study-btn')=>{const b=make('button',cls,label);b.type='button';b.onclick=fn;return b;};
 const cancelSound=()=>{if('speechSynthesis' in root)root.speechSynthesis.cancel();};
 function error(e){const msg=make('p','study-error','บันทึกหรืออ่านข้อมูลไม่สำเร็จ กรุณาตรวจสอบพื้นที่จัดเก็บแล้วลองใหม่');msg.setAttribute('role','alert');body.prepend(msg);console.warn(e);}
 function live(){const g=getGroup();if(!g||g.id!==group.id)throw Error('Lesson changed');return g.items;}
 function item(){const it=live().find(x=>x.id===run.current());const original=group.items.find(x=>x.id===run.current());if(!it||!original||JSON.stringify([it.hanzi,it.meaning,it.type])!==JSON.stringify([original.hanzi,original.meaning,original.type]))throw Error('Item changed');return it;}
 function bookmark(){if(run.current())root.PjeeLearning.saveLibraryCursor(run.current());}
 function start(i){try{cancelSound();selected=i;run=session(groups[i]);hint=0;revealed=false;draw();try{bookmark();}catch(e){error(e);}}catch(e){error(e);}}
 function chooser(){run=null;body.replaceChildren();body.append(make('h2','study-title','เลือกกลุ่มคำศัพท์'),make('p','study-muted','เรียนทีละ 5 คำ → ลดคำใบ้ → ทดสอบแบบสุ่ม'));const cursor=root.PjeeLearning.state().libraryCursor?.id;groups.forEach((ids,i)=>{const label=`กลุ่ม ${i+1} · ${ids.length} คำ${ids.includes(cursor)?' · จุดเรียนล่าสุด':''}`;body.append(button(label,()=>start(i),'study-group'));});}
 function next(){if(busy)return;try{item();cancelSound();run.advance();hint=0;revealed=false;draw();try{bookmark();}catch(e){error(e);}}catch(e){error(e);}}
 function grade(g){if(busy||!revealed)return;busy=true;try{const it=item();root.PjeeLearning.record({id:it.id,skill:'recall',grade:g,hinted:hint>0});run.answer(g,hint>0);hint=0;revealed=false;cancelSound();try{bookmark();}catch(e){console.warn(e);}draw();}catch(e){error(e);}finally{busy=false;}}
 function draw(){body.replaceChildren();const s=run.info();if(s.stage==='done'){summary(s);return;}const it=item();const labels={learn:'เรียนรู้ · ฟังและพูดตาม',fade:'ลดคำใบ้ · ฝึกพูด',recall:'Review 5 · นึกจากความจำ'};body.append(make('div','study-kicker',labels[s.stage]),make('h2','study-title',s.stage==='recall'?'พูดคำตอบก่อนเปิดเฉลย': 'ฝึกทีละคำ'));
 const progress=make('div','study-progress');const fill=make('div');const total=groups[selected].length;fill.style.width=(s.stage==='recall'?Math.min(100,(total-s.remaining)/total*100):s.index/total*100)+'%';progress.append(fill);body.append(progress,make('p','study-muted',s.stage==='recall'?`เหลือ ${s.remaining} รายการในคิว · ตอบแล้ว ${s.attempts} ครั้ง`:`คำที่ ${s.index+1} / ${total}`));
 const card=make('div','study-word');const show=s.stage!=='recall'||revealed;card.append(make('p','study-muted',s.stage==='recall'?'ความหมายภาษาไทย':'ภาษาจีนกลาง'));
 if(show){const han=make('div','study-hanzi',it.hanzi);han.lang='zh-CN';card.append(han);}if((s.stage==='learn'||revealed||hint>=1)&&it.pinyin)card.append(make('p','study-pinyin',it.pinyin));if((s.stage==='learn'||revealed||hint>=2)&&it.thaiReading)card.append(make('p','study-thai',it.thaiReading));card.append(make('div','study-meaning',it.meaning||'—'));
 if(show)card.append(button('🔊 ฟังเสียงภาษาจีน',()=>{if(!('speechSynthesis' in root)){error(Error('Speech unavailable'));return;}speak(it.hanzi);},'study-audio'));
 if(s.stage==='learn')card.append(make('p','study-muted','ฟังเสียงแล้วพูดตาม 2–3 ครั้งก่อนกดถัดไป'));if(s.stage==='fade')card.append(make('p','study-muted','ลองอ่านและพูดเองก่อนขอคำอ่าน'));body.append(card);
 if(s.stage==='recall'){
  if(!revealed){body.append(button('เปิดเฉลยหลังลองพูดแล้ว',()=>{revealed=true;draw();},'study-btn primary'));if(hint<2)body.append(button(hint===0?'คำใบ้ 1 · พินอิน':'คำใบ้ 2 · คำอ่านไทย',()=>{hint++;draw();}));body.append(button('นึกไม่ออก · ดูเฉลย',()=>{hint=3;revealed=true;draw();}));}
  else{body.append(make('p','study-muted','ประเมินจากคำตอบที่พูดก่อนเปิดเฉลย ไม่ใช่จากการอ่านตาม'+(hint?' · ใช้คำใบ้แล้ว รอบนี้ไม่นับว่าจำได้เอง':'')));const row=make('div','study-ratings');row.append(button('จำไม่ได้',()=>grade('again'),'study-btn again'),button('ลังเล',()=>grade('hard'),'study-btn hard'),button('จำได้เอง',()=>grade('good'),'study-btn good'));body.append(row);}
 }else{if(s.stage==='fade'&&hint<2)body.append(button('ขอคำอ่าน',()=>{hint++;draw();}));body.append(button(s.index===total-1?(s.stage==='learn'?'เริ่มรอบลดคำใบ้':'เริ่ม Review 5'):'คำถัดไป',next,'study-btn primary'));}
 }
 function summary(s){const good=s.results.filter(x=>x[1]==='good').length;body.append(make('div','study-kicker','STUDY COMPLETE · 完成'),make('h2','study-title','สรุปผลการติว'),make('p','study-score',`${good} / ${groups[selected].length}`),make('p','study-muted','นึกได้เองในครั้งล่าสุด · ครั้งแรกจำได้ '+s.first.filter(x=>x[1]==='good').length+' คำ'));for(const [id,g] of s.results){const it=group.items.find(x=>x.id===id);body.append(make('div','study-result '+g,`${it.hanzi} · ${it.meaning} — ${g==='good'?'จำได้เอง':'ควรฝึกต่อ'}`));}body.append(make('p','study-muted','คำที่ยังไม่แม่นถูกจัดไว้ในระบบทบทวนเดิม ฝึกซ้ำในรอบนี้ได้สูงสุด 2 ครั้งต่อคำ'));if(selected+1<groups.length)body.append(button('เรียนกลุ่มถัดไป',()=>start(selected+1),'study-btn primary'));body.append(button('ติวกลุ่มนี้อีกครั้ง',()=>start(selected)),button('กลับไปเลือกกลุ่ม',chooser));}
 $('startStudy').onclick=()=>{try{group=getGroup();if(!group?.items.length)return;root.PjeeLearning.state();groups=root.PjeeLearningCore.groups(group.items.map(x=>x.id));opener=document.activeElement;chooser();dialog.showModal();document.body.classList.add('study-open');}catch(e){if(dialog.open)error(e);else alert('เปิดโหมดติวไม่ได้ กรุณาตรวจสอบข้อมูลบทเรียน');}};
 $('closeStudy').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{cancelSound();document.body.classList.remove('study-open');run=null;refresh();opener?.focus();});root.addEventListener('hashchange',()=>{if(dialog.open)dialog.close();});root.addEventListener('storage',e=>{if(dialog.open&&['pjee_items','pjee_sets','pjee_learning_v33',null].includes(e.key))dialog.close();});
}
root.PjeeStudy={mount};
})(typeof window!=='undefined'?window:globalThis);
