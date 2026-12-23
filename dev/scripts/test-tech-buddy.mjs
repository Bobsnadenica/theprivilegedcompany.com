import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, statSync} from 'node:fs';
import {incident,panel} from '../Tech Tools/course/incident.js';
import {labIds,bench} from '../Tech Tools/course/lab.js';
import {finalIndex,nextIndex,available,merge,chapters, stops, lessonCount, total, earn, stats, readProgress, reference, mix} from '../Tech Tools/course/path.js';
import {simulation} from '../Tech Tools/course/demos.js';

const root = new URL('../Tech Tools/course/', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const lessons = stops.filter(s=>!s.final&&!s.mission);
const guides = lessons.filter(s=>s.file);
const languages = ['en','bg'];

test('the path covers every distinct public guide exactly once, with working standalone links',()=>{
  const html = read('../index.html');
  const links = [...html.matchAll(/class="topic-card" href="([^"]+)"/g)].map(m=>m[1]);
  assert.match(html,/href="course\/"/);
  assert.match(html,/href="course\/\?lang=bg"/);
  assert.equal(links.length,44);
  assert.equal(lessonCount,83);
  assert.equal(lessons.length,lessonCount);
  lessons.forEach((s,i)=>assert.equal(s.number,i+1));
  assert.deepEqual(guides.map(l=>l.file).sort(),[...new Set(links)].sort());
  assert.equal(new Set(stops.map(s=>s.id)).size,stops.length);
  for(const s of guides)for(const lang of languages){
    const target = new URL(reference(s.file,lang),root);
    assert.ok(target.href.startsWith(new URL('../',root).href));
    const page = target.pathname.endsWith('/') ? new URL('index.html',target) : target;
    assert.ok(statSync(page).size > 0);
    if(lang==='bg' && s.file.endsWith('/')) assert.match(read(page),/<html lang="bg"/);
  }
  assert.match(read('../disaster-recovery.html'),/<title>Disaster recovery/);
  assert.match(read('../kubernetes.html'),/kubernetes-simulator.html#simulator/);
  assert.match(read('../kubernetes-simulator.html'),/id="simulator"/);
});

test('each bilingual lesson teaches a concept, demonstrates it, gives a worked exercise and two distinct checks',()=>{
  for(const lang of languages){
    let labs=0;
    const questions=new Set();
    for(const s of lessons){
      const page=s[lang];
      for(const field of ['title','concept','example','task','solution']){
        assert.ok(page[field].trim().length>4,s.id+' '+field);
        if(lang==='bg')assert.match(page[field],/[а-я]/i,s.id+' '+field);
      }
      assert.equal(page.quiz.length,2);
      for(const q of page.quiz){
        assert.equal(q.length,5,s.id);
        assert.equal(new Set(q.slice(1,4)).size,3);
        assert.ok(q.every(value=>typeof value==='string' && value.trim()));
        assert.ok(!questions.has(q[0]));
        questions.add(q[0]);
      }
      const demo=simulation(s.id,lang,0);
      if(demo){
        labs++;
        assert.ok(demo.includes('data-demo="1"'));
        assert.notEqual(demo,simulation(s.id,lang,1));
      }
    }
    assert.equal(labs,8);
    assert.equal(questions.size,166);
  }
});

test('chapter checkpoints have three jobs each, with all choices reachable in any order',()=>{
  assert.equal(chapters.length,15);
  for(const ch of chapters){
    const mission=stops[ch.end].mission;
    assert.equal(ch.end-ch.start,ch.lessons.length);
    for(const lang of languages){
      const jobs=mission[lang].slice(2);
      assert.equal(jobs.length,3);
      assert.equal(new Set(jobs.map(q=>q[1])).size,3);
      for(const q of jobs)assert.ok(q.length===3&&q.every(s=>s.trim().length));
      assert.deepEqual(mix(jobs).sort(),[0,1,2]);
    }
  }
});

test('progress resumes at the next step, with no credit for skipping, replays or duplicate submissions',()=>{
  const progress=readProgress();
  for(const [i,s] of stops.entries()){
    for(let step=0;step<s.limit;step++){
      const before=stats(progress).steps;
      assert.equal(nextIndex(progress),i);
      earn(progress,i+1,0);
      assert.equal(stats(progress).steps,before);
      earn(progress,i,step);
      earn(progress,i,step);
      assert.equal(stats(progress).steps,before+1);
      assert.deepEqual(readProgress(JSON.stringify(progress)),progress);
    }
    if(s.mission)assert.equal(stats(progress).badges,s.chapter+1);
  }
  assert.equal(total,300);
  assert.deepEqual(stats(progress),{steps:300,badges:15,lessons:83,xp:1380,complete:true});
  assert.match(progress.completed,/^\d{4}-\d{2}-\d{2}$/);
  for(const v of [null,undefined,'broken',-1,2.1,Infinity,total+1])assert.deepEqual(readProgress(v),{levels:{}});
});

test('older passes survive the new prerequisites without unlocking the final',()=>{
  const old=readProgress(null,'147');
  assert.equal(stats(old).lessons,41);
  assert.equal(stats(old).badges,8);
  assert.ok(guides.every(s=>old.levels[s.id]===3));
  assert.equal(nextIndex(old),0);
  assert.equal(available(old,finalIndex),false);
  assert.equal(readProgress('{"levels":{"incident":6}}').levels.incident,undefined);
  const recent=readProgress();
  earn(recent,0,0);
  merge(recent,old);
  assert.equal(recent.levels[stops[0].id],1);
  assert.equal(stats(recent).steps,148);
});

test('all interactive workbenches and final decisions render in both languages',()=>{
  assert.equal(new Set(labIds).size,24);
  for(const lang of languages){
    for(const id of labIds){
      assert.ok(lessons.some(s=>s.id===id));
      const html=bench(id,lang,[]);
      assert.match(html,/workbench/);
      assert.doesNotMatch(html,/undefined|NaN|Infinity/);
    }
    assert.equal(incident[lang].jobs.length,6);
    for(const [i,q] of incident[lang].jobs.entries()){
      assert.equal(q.length,5);
      assert.equal(new Set(q.slice(1,4)).size,3);
      assert.match(panel(lang,i),/evidence/);
    }
  }
});
