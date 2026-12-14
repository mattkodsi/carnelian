// Plus 1 Pathway: how a course from an undergrad term counts toward the BA and toward Baker.
// A grade counts in the GPA of the career its term belongs to, and nowhere else. An undergrad-term
// course reaches Baker in one of three ways: double counted (credits for both degrees), extra
// (credits for Baker only, beyond the BA), or as a waiver (no credits move).
import {test} from 'node:test';import assert from 'node:assert/strict';import {bootApp} from './app-harness.mjs';

const terms=[
 {id:'ug1',name:'Fall 2025',career:'undergrad',starts_on:'2025-08-25',ends_on:'2025-12-19',sort:1},
 {id:'ug2',name:'Fall 2026',career:'undergrad',starts_on:'2026-08-24',ends_on:'2026-12-01',sort:2},
 {id:'g1',name:'Spring 2027 · Baker',career:'grad',starts_on:'2026-12-02',ends_on:'2026-12-10',sort:3},
];
const done={status:'completed',counts_gpa:true};
const enrollments=[
 {id:1,code:'ASX 1000',title:'Plain BA course',credits:3,grade:'A+',term_id:'ug1',in_as:true,...done},
 {id:2,code:'GRD 6205',title:'Double counted course',credits:3,grade:'A+',term_id:'ug1',counts_toward:'both',...done},
 {id:3,code:'GRD 6640',title:'Extra course',credits:3,grade:'A-',term_id:'ug2',counts_toward:'grad',...done},
 {id:4,code:'UGC 4200',title:'Waiver course',credits:3,grade:'A',term_id:'ug1',counts_toward:'waive',...done},
 {id:5,code:'GRD 6000',title:'Baker semester course',credits:3,grade:'B',term_id:'g1',...done},
 {id:6,code:'GRD 7000',title:'Graduate course Baker does not use',credits:3,grade:'A',term_id:'ug1',...done},
 {id:7,code:'GRD 7100',title:'Old "undergrad" setting',credits:3,grade:'A',term_id:'ug1',counts_toward:'undergrad',...done},
];
const core={id:'core',program_id:'baker-mps',name:'Core',sort:1,spec:{need:{type:'credits',n:30},match:{codes:['GRD 6205','GRD 6640','UGC 4200','GRD 6000','GRD 7000','GRD 7100']}}};
const boot=async(extra=[])=>{
 const app=await bootApp({terms,enrollments:[...enrollments,...extra]});
 const DB=app.get('DB');DB.programs.push({id:'baker-mps',name:'Baker MPS',sort:1});DB.requirements.push(core);
 app.get('renderAll')();
 return app;
};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} is not ${b}`);

test('every undergrad-term grade counts in the undergrad GPA, whatever Baker does with the course',async()=>{
 const app=await boot();try{
  const g=app.get('gpa')('undergrad');
  assert.equal(g.credits,18);near(g.gpa,(4.3*3+4.3*3+3.7*3+4*3+4*3+4*3)/18);
 }finally{app.close();}
});

test('the Baker GPA counts only grades from Baker terms',async()=>{
 const app=await boot();try{
  const g=app.get('gpa')('grad');
  assert.equal(g.credits,3);near(g.gpa,3.0);
 }finally{app.close();}
});

test('BA credit leaves out extra courses and keeps double-counted and waiver courses',async()=>{
 const app=await boot();try{
  assert.equal(app.get('creditsScope')('all'),15);   // courses 1, 2, 4, 6, 7
  assert.equal(app.get('creditsScope')('as'),3);
 }finally{app.close();}
});

test('Baker credit comes from Baker terms plus double-counted and extra courses only',async()=>{
 const app=await boot();try{
  assert.equal(app.get('bakerCredits')().earned,9);   // courses 2, 3, 5
  const pr=app.get('reqProgress')(core);
  assert.equal(pr.done,9);
  assert.equal(pr.courses.map(e=>e.id).sort().join(','),'2,3,5');
  assert.equal(app.get('creditsScope')('grad'),9);
 }finally{app.close();}
});

test('the double-counting tally is measured against the 12-credit limit',async()=>{
 const app=await boot();try{
  assert.deepEqual({...app.get('bakerCarry')()},{double:3,extra:3,max:12,over:false});
 }finally{app.close();}
 const over=await boot([{id:8,code:'GRD 8000',title:'Too much',credits:10,grade:'A',term_id:'ug1',counts_toward:'both',...done}]);
 try{assert.deepEqual({...over.get('bakerCarry')()},{double:13,extra:3,max:12,over:true});}finally{over.close();}
});

test('a Baker-term course counts toward Baker whatever its setting says',async()=>{
 const app=await boot([{id:9,code:'GRD 6000',title:'Odd setting',credits:2,grade:'A',term_id:'g1',counts_toward:'waive',...done}]);try{
  assert.equal(app.get('bakerUse')(app.get('DB').enrollments.find(e=>e.id===9)),null);
  assert.equal(app.get('bakerCredits')().earned,11);
  assert.equal(app.get('gpa')('grad').credits,5);
  assert.equal(app.get('creditsScope')('all'),15);
 }finally{app.close();}
});

const transcript=app=>{
 const root=app.w.document.querySelector('#transcript');
 return {root,boxes:Object.fromEntries([...root.querySelectorAll('.tsum .box')].map(b=>[b.querySelector('.k').textContent,b.querySelector('.v').textContent])),
  terms:[...root.querySelectorAll('.tterm')].map(t=>({head:t.querySelector('.th .nm').textContent.trim(),meta:t.querySelector('.th .meta').textContent.trim(),
   rows:[...t.querySelectorAll('.trow')].map(r=>`${r.querySelector('.co').textContent} | ${r.querySelector('.ti').textContent.trim()} | ${r.querySelector('.gr').textContent}`)}))};
};

test('the Baker transcript lists carried-over courses with their route and keeps their grades out of the GPA',async()=>{
 const app=await boot();try{
  app.w.document.querySelector('#transcript [data-tc="grad"]').click();
  const t=transcript(app);
  assert.equal(t.boxes['Baker GPA'],'3.000');
  assert.equal(t.boxes['Earned'],'9 / 30');
  assert.deepEqual(t.terms,[
   {head:'Fall 2025 from undergrad',meta:'3 credits',rows:['GRD 6205 | Double counted course Double counted | A+','UGC 4200 | Waiver course Baker waiver | A']},
   {head:'Fall 2026 from undergrad',meta:'3 credits',rows:['GRD 6640 | Extra course Baker extra | A-']},
   {head:'Spring 2027 · Baker',meta:'3 credits · 3.00',rows:['GRD 6000 | Baker semester course | B']},
  ]);
  assert.match(t.root.textContent,/Grades from undergrad semesters count in the undergrad GPA only\./);
 }finally{app.close();}
});

test('the undergrad transcript shows every undergrad-term course and says which credits go to Baker',async()=>{
 const app=await boot();try{
  app.w.document.querySelector('#transcript [data-tc="undergrad"]').click();
  const t=transcript(app);
  assert.equal(t.boxes['Cum GPA'],((4.3*3+4.3*3+3.7*3+4*3+4*3+4*3)/18).toFixed(3));
  assert.equal(t.boxes['Total'],'15');
  assert.deepEqual(t.terms.map(x=>x.head),['Fall 2025','Fall 2026']);
  assert.deepEqual(t.terms[1].rows,['GRD 6640 | Extra course Baker extra | A-']);
  assert.match(t.root.textContent,/3 more credits go to Baker as extras beyond the BA\./);
 }finally{app.close();}
});

test('the course editor offers the three routes for an undergrad-term course and hides them for a Baker-term course',async()=>{
 const app=await boot();try{
  const $=s=>app.w.document.querySelector(s);
  app.get('openCourse')(2);
  assert.deepEqual([...$('#mCounts').options].map(o=>o.value),['none','both','grad','waive']);
  assert.equal($('#mCounts').value,'both');
  assert.notEqual($('#mCountsFld').style.display,'none');
  app.get('openCourse')(7);
  assert.equal($('#mCounts').value,'none');
  app.get('openCourse')(5);
  assert.equal($('#mCountsFld').style.display,'none');
 }finally{app.close();}
});

test('the Baker requirements note reports double-counted and extra credits',async()=>{
 const app=await boot();try{
  assert.match(app.w.document.querySelector('#requirements .segnote').textContent,/3 of 12 double-counted credits and 3 extra credits beyond the BA/);
 }finally{app.close();}
});
