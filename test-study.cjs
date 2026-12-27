const assert=require('node:assert/strict');global.PjeeLearningCore=require('./learning-core.js');const {session}=require('./study-mode.js');let n=0;function test(name,fn){fn();console.log('PASS '+(++n)+' '+name)}
const ids=['a','b','c','d','e'];function recall(ids= ['a','b','c','d','e']){const s=session(ids,()=>0.999);for(let i=0;i<ids.length*2;i++)s.advance();return s;}
test('group rejects empty, duplicate and over five',()=>{for(const a of [[],['a','a'],[...ids,'f']])assert.throws(()=>session(a))});
test('learn and fade cover all five before review',()=>{const s=session(ids,()=>0.999);for(const stage of ['learn','fade'])for(const id of ids){assert.equal(s.info().stage,stage);assert.equal(s.current(),id);s.advance();}assert.equal(s.info().stage,'recall')});
test('short final group',()=>{const s=recall(['f','g']);s.answer('good');s.answer('good');assert.equal(s.info().stage,'done')});
test('randomized recall',()=>{const s=session(ids,()=>0);for(let i=0;i<10;i++)s.advance();assert.notEqual(s.current(),'a')});
test('wrong word returns after two others',()=>{const s=recall();s.answer('again');assert.equal(s.current(),'b');s.answer('good');s.answer('good');assert.equal(s.current(),'a')});
test('hinted good becomes hard and retries',()=>{const s=recall(['a']);s.answer('good',true);assert.equal(s.info().results[0][1],'hard');assert.equal(s.current(),'a')});
test('retry bounded, unresolved result remains',()=>{const s=recall(['a']);for(let i=0;i<3;i++)s.answer('again');assert.equal(s.info().stage,'done');assert.equal(s.info().attempts,3);assert.equal(s.info().results[0][1],'again')});
test('first result remains separate from latest',()=>{const s=recall(['a']);s.answer('again');s.answer('good');assert.deepEqual(s.info().first,[['a','again']]);assert.deepEqual(s.info().results,[['a','good']])});
test('all good finishes after five answers',()=>{const s=recall();for(let i=0;i<5;i++)s.answer('good');assert.equal(s.info().stage,'done');assert.equal(s.info().results.length,5)});
test('cannot grade before recall or after done',()=>{assert.throws(()=>session(ids).answer('good'));const s=recall(['a']);s.answer('good');assert.throws(()=>s.answer('good'))});
