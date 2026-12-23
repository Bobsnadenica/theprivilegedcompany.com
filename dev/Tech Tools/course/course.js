import {bench,updateBench} from './lab.js';
import {incident,panel} from './incident.js';
import {certificate} from './certificate.js';
import {tracks,finalIndex,legacyKey,nextIndex,merge,available,stops, chapters, lessonCount, total, key, readProgress, earn, stats, reference, mix} from './path.js';
import {simulation} from './demos.js';
import {icon} from './icons.js';

const main = document.querySelector('#course');
const params = new URL(location.href);
let progress = readProgress(), canSave = true, savedLang;
try {
  savedLang = localStorage.getItem('techbuddy.lang') || localStorage.getItem('tpc-language');
  progress = readProgress(localStorage.getItem(key),localStorage.getItem(legacyKey));
  localStorage.setItem(key, JSON.stringify(progress));
} catch { canSave = false; }

let lang = (params.searchParams.get('lang') || savedLang) === 'bg' ? 'bg' : 'en';
const t = (en, bg) => lang === 'bg' ? bg : en;
const pad = n => String(n).padStart(2,'0');
const text = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const ready = () => nextIndex(progress);
const title = s => s.final ? incident[lang].title : s.mission ? s.mission[lang][0] : s[lang].title;
const library = () => '../index.html?lang='+lang+'#library';
const stopLink = i => '#' + (stops[i]?.id || 'finish');
let active = -1, step = 0, answer = null, order = [], stage = 'map', blocked = false;
let demo, benchState=[], learner='';
const passedStop = s => progress.levels[s.id]===s.limit;
const countLessons = ch => stops.slice(ch.start,ch.end).filter(passedStop).length;
const won = ch => passedStop(stops[ch.end]);
function credit(){
  earn(progress, active, step);
  if (!canSave) return;
  try {
    merge(progress, readProgress(localStorage.getItem(key)));
    localStorage.setItem(key,JSON.stringify(progress));
  } catch { canSave = false; }
}

function frame(){
  document.documentElement.lang = lang;
  const {xp} = stats(progress);
  const name = stage === 'map' ? t('IT for beginners','ИТ за начинаещи') :
    stage === 'finish' ? t('Course complete','Завършен курс') : title(stops[active]);
  document.title = name+' · Tech Buddy';
  document.querySelector('#top').innerHTML = `<div class="wrap bar">
    <a class="brand" href="#overview" aria-label="TechBuddy · ${t('Course map','Карта на курса')}"><span>${icon('bot')}</span>Tech<span>Buddy</span></a>
    <nav><a class="library" aria-label="${t('Guide library','Библиотека')}" href="${library()}">${icon('book')}<span>${t('Guide library','Библиотека')}</span></a>
    <span class="xp">${icon('bolt')}${xp} XP</span>
    <div class="languages" role="group" aria-label="${t('Language','Език')}">
      ${['en','bg'].map(code=>`<button data-lang="${code}" lang="${code}" aria-label="${code==='en'?'EN · English':'BG · Български'}" aria-pressed="${lang===code}">${code.toUpperCase()}</button>`).join('')}
    </div></nav></div>`;
  document.querySelector('#foot').innerHTML = `<a href="${library()}">Tech Tools ${icon('up')}</a>
    <span>${t('A course by The Privileged Company','Курс на The Privileged Company')}</span>`;
}
function storageNote(){
  return canSave ? t('Progress saves in this browser.','Напредъкът се пази в този браузър.') :
    t('Storage is unavailable. Progress lasts until you close or reload this page.','Записването е изключено. Напредъкът се пази до затваряне или презареждане на страницата.');
}
function guideLink(s, compact=false){
  if(!s.file) return compact ? `<a class="guide" href="#read/${s.id}" aria-label="${t('Read','Прочети')} · ${s[lang].title}">${t('Read','Прочети')} ${icon('book')}</a>` : '';
  const enOnly = lang==='bg' && !s.file.endsWith('/') && s.file!=='disaster-recovery.html';
  const label = (compact?t('Guide','Гид'):t('Full guide','Подробно ръководство'))+(enOnly?' EN':'');
  return `<a class="guide" href="${reference(s.file,lang)}" target="_blank" rel="noopener" aria-label="${label} · ${s[lang].title} · ${t('New tab','Нов раздел')}">${compact?'':icon('book')}${label} ${icon('up')}</a>`;
}
function row(s,i,compact=false){
  const passed=passedStop(s), here=available(progress,i)&&!passed, locked=!available(progress,i), mission=!!s.mission;
  const tone = (passed?'passed':here?'here':'locked')+(mission?' challenge':'')+(compact && i===active?' selected':'');
  const side = passed?'check':mission?'flag':here?'play':'lock';
  const inner = `<span class="node">${icon(side)}</span><span>${mission?`<small>${t('Challenge','Задача')}</small>`:''}${title(s)}</span>`;
  return `<li class="${tone}">${locked
    ? `<span class="lesson-link"><span class="sr">${t('Locked','Заключено')} </span>${inner}</span>`
    : `<a class="lesson-link" href="${stopLink(i)}" ${compact&&i===active?'aria-current="step"':''}>${inner}${here&&!compact?icon('arrow'):''}</a>`}
    ${!compact&&!mission?guideLink(s,true):''}</li>`;
}

function contents(ch,compact=false){
  return `<ol class="rows">${stops.slice(ch.start,ch.end+1).map((s,j)=>row(s,ch.start+j,compact)).join('')}</ol>`;
}
function chapterCard(ch,i){
  const n = countLessons(ch);
  const open = ready()>=ch.start && ready()<=ch.end;
  const earned = won(ch);
  return `<details class="chapter ${earned?'earned':''}" ${open?'open':''}>
    <summary><span class="topic">${icon(ch.icon)}</span><span class="heading"><small>${t('Chapter','Глава')} ${pad(i+1)}</small>${ch[lang]}</span>
    <span class="tally">${earned?icon('medal'):n+' / '+ch.lessons.length}</span>${icon('down')}</summary>
    ${contents(ch)}</details>`;
}

function report(){
  const {badges, lessons, steps} = stats(progress);
  return `<aside class="report panel">
    <h2>${t('Your progress','Напредък')}</h2>
    <div class="figures"><div class="dial" style="--pct:${steps/total*100}%"><strong>${Math.floor(steps/total*100)}%</strong></div>
      <dl>
        <div><dt>${icon('book')}${t('Lessons','Уроци')}</dt><dd>${lessons} / ${lessonCount}</dd></div>
        <div><dt>${icon('flag')}${t('Challenges','Задачи')}</dt><dd>${badges} / ${chapters.length}</dd></div>
      </dl>
    </div>
    <h3>${t('Chapter badges','Значки по глави')}</h3>
    <div class="badges">${chapters.map((ch,i)=>`<span class="${won(ch)?'won':''}" role="img" aria-label="${ch[lang]} · ${won(ch)?t('Earned','Спечелена'):t('Locked','Заключена')}" title="${ch[lang]}">${icon(ch.icon)}</span>`).join('')}</div>
    <p>${t('Earn 10 XP per lesson and 30 XP for each challenge. Repeat any step for practice.','Печелиш 10 XP за урок и 30 XP за всяка задача. Можеш да повториш стъпките за упражнение.')}</p>
    <div class="saved">${icon('screen')}${storageNote()}</div>
  </aside>`;
}
function overview(){
  const {complete:done,steps}=stats(progress), next=stops[ready()];
  const start = done?t('Get certificate','Вземи сертификат'):steps?t('Continue','Продължи'):t('Start lesson 1','Започни урок 1');
  return `<section class="hero">
    <div>
      <p class="eyebrow"><span></span>${t('Beginner course','Курс за начинаещи')}</p>
      <h1>${t('Learn IT <em>from scratch.</em>','Първи стъпки <em>в ИТ.</em>')}</h1>
      <p class="lede">${t('Help a small shop go online. Start with files and apps, build a network, then troubleshoot an AI service in the cloud. Finish the final simulation to earn your certificate.','Помогни на малък магазин да заработи онлайн. Започни с файлове и приложения, изгради мрежа и открий проблем в облачна услуга с ИИ. Завърши финалната симулация и вземи сертификат.')}</p>
      <div class="actions"><a class="primary" href="${stopLink(ready())}">${icon(done?'trophy':'play')}${start}</a>
      <span class="hint">${steps&&next?title(next):done?t('All challenges passed','Всички задачи са решени'):t('Free · No account needed','Безплатно · Без регистрация')}</span></div>
    </div>
    <img alt="" width="640" height="440" src="buddy.svg">
  </section>
  ${blocked?`<p role="status" class="notice">${t('Finish the current step to unlock the next one. You can open any full guide below.','Завърши текущата стъпка, за да отключиш следващата. Можеш да отвориш всяко ръководство по-долу.')}</p>`:''}
  <section class="layout overview">
    <div><div class="map-title"><h2>${t('Course map','Карта на курса')}</h2><span>${chapters.length+t(' chapters · ',' глави · ')+lessonCount+t(' lessons',' урока')}</span></div>
      <p class="map-hint">${t('Pass each step to unlock the next. Open any guide at any time.','Всяка успешна стъпка отключва следващата. Ръководствата са достъпни по всяко време.')}</p>
      ${tracks.map((track,i)=>`<h3 class="track">${pad(i+1)} · ${track[lang]}</h3>
        ${track.chapters.map(ch=>chapterCard(ch,chapters.indexOf(ch))).join('')}`).join('')}
      <section class="panel cap">
        <p class="eyebrow">${icon('trophy')} ${t('Final simulation','Финална симулация')} · 100 XP</p>
        <h3>${incident[lang].title}</h3>
        <p>${incident[lang].brief}</p>
        ${available(progress,finalIndex)?`<a class="primary" href="#incident">${t('Open simulation','Към симулацията')} ${icon('arrow')}</a>`:
          `<p class="saved">${icon('lock')} ${t('Complete all chapters to unlock this simulation and earn a certificate.','Завърши всички глави, за да отключиш симулацията и да получиш сертификат.')}</p>`}
      </section>
    </div>${report()}
  </section>`;
}
function sidebar(ch, index){
  const n = countLessons(ch);
  return `<aside class="outline panel">
    <div class="mini"><span class="topic">${icon(ch.icon)}</span>
      <div><small>${t('Chapter','Глава')} ${pad(index+1)} / ${chapters.length}</small><h2>${ch[lang]}</h2></div>
    </div>
    <progress max="${ch.lessons.length}" value="${n}" aria-label="${t('Lessons passed','Завършени уроци')}"></progress>
    ${contents(ch,true)}
    <div class="saved">${icon('screen')}${storageNote()}</div>
  </aside>`;
}

function reading(s) {
  const page = s[lang];
  return `<h1>${page.title}</h1>
    <p class="body">${text(page.concept)}</p>
    <div class="example">
      <h2>${icon('bulb')} ${t('Example','Пример')}</h2>
      <p>${text(page.example)}</p>
      ${simulation(s.id,lang,demo)}${bench(s.id,lang,benchState)}
    </div>
    <div class="try"><h2>${t('Try it','Опитай сам')}</h2><p>${text(page.task)}</p>
      <details class="solution"><summary>${t("Check your thinking","Провери отговора си")} ${icon("down")}</summary><p>${text(page.solution)}</p></details>
    </div>
    <div class="actions">${stage==='read'?`<a class="primary" href="${available(progress,active)?stopLink(active):'#overview'}">${t('Back to course','Към курса')}</a>`:`<button class="primary" data-next>${t('Take the quiz','Към теста')} ${icon('arrow')}</button>`}
      ${guideLink(s)}
    </div>`;
}
function question(s){
  const mission = s.mission?.[lang];
  const q = s.final ? incident[lang].jobs[step] : mission ? mission[step+2] : s[lang].quiz[step-1];
  const correct = mission ? step : 0;
  const right=answer===correct, wrong=answer!==null&&!right;
  const options = mission ? mission.slice(2).map(m=>m[1]) : q.slice(1,4);
  if (!order.length) order=mix(options);
  return `${mission?`<h1>${mission[0]}</h1><p class="body">${mission[1]}</p>
    <div class="slots">${mission.slice(2).map((item,i)=>`<span class="${i<step||i===step&&right?'filled':i===step?'target':''}">${i<step||i===step&&right?icon('check')+text(item[1]):pad(i+1)}</span>`).join('')}</div>`
    : s.final ? panel(lang,step) : `<p class="sub">${title(s)}</p>`}
    <${mission||s.final?'h2':'h1'} class="question">${text(q[0])}</${mission||s.final?'h2':'h1'}>
    <div class="choices">${order.map((id,j)=>`<button data-answer="${id}" ${wrong&&answer===id?'aria-describedby="answer-result"':''} class="choice ${answer===id?(right?'right':'wrong'):''}" ${right?'disabled':''}>
      <span>${right&&id===correct?icon('check'):String.fromCharCode(65+j)}</span> ${text(options[id])}</button>`).join('')}</div>
    <div id="answer-result" class="feedback ${right?'positive':wrong?'negative':''}" role="status" tabindex="-1">
      ${right?`<strong>${t('Correct!','Точно така!')}</strong> ${text(q.at(-1))}`:wrong?`<strong>${t('Try again.','Опитай отново.')}</strong> ${mission?t('That choice fits a different task. ','Този избор е за друга стъпка. ')+text(mission[answer+2][0]):text(q.at(-1))}`:''}
    </div>
    <div class="actions">
      ${right?`<button class="primary" data-next>${step===s.limit-1?t('See results','Виж резултата'):t('Next','Напред')} ${icon('arrow')}</button>`:''}
      ${!mission&&!s.final?`<button class="quiet" data-read>${icon('back')} ${t('Review lesson','Преговор')}</button>`:''}
    </div>`;
}
function result(s){
  const nextId=available(progress,active+1)?active+1:ready();
  const next=stops[nextId], ch=chapters[s.chapter];
  return `<div class="success">
    <span class="prize">${icon(s.mission?ch.icon:'check')}</span>
    <p class="eyebrow">${s.mission?t('Chapter badge earned','Спечелена значка'):t('2 of 2 correct','2 от 2 верни')}</p>
    <h1>${s.mission?ch[lang]:t('Lesson complete','Урокът е завършен')}</h1>
    <p>${title(s)} · ${s.mission?30:10} XP</p>
    <div class="actions"><a class="primary" href="${stopLink(nextId)}">${!next?t('See course results','Виж резултатите'):next.final?t('Start final simulation','Към финалната симулация'):next.mission?t('Start challenge','Към задачата'):t('Next lesson','Следващ урок')} ${icon('arrow')}</a></div>
    ${next?`<p class="hint">${title(next)}</p>`:''}
    <button class="quiet" data-review>${t('Practise again','Упражни отново')}</button>
  </div>`;
}
function lesson(){
  const s=stops[active], ch=chapters[s.chapter];
  if(s.final) return `<div class="crumb"><a href="#overview">${icon('back')} ${t('Course map','Карта на курса')}</a></div>
    <article class="panel stage incident">
      <p class="eyebrow">${t('Final simulation','Финална симулация')} · ${step+1} / ${s.limit}</p>
      <h1>${title(s)}</h1><p class="body">${incident[lang].brief}</p>
      ${question(s)}
    </article>`;
  const label = s.mission?t('Challenge','Задача'):t('Lesson ','Урок ')+pad(s.number);
  const sub = s.mission?t('Step ','Стъпка ')+(step+1)+'/3':step?t('Question ','Въпрос ')+step+'/2':t('Learn','Теория');
  return `<div class="crumb"><a href="#overview">${icon('back')}${t('Course map','Карта на курса')}</a><span>${ch[lang]}</span></div>
    <section class="layout study">
      <article class="panel stage">
        ${stage==='result'?result(s):`<div class="steps"><strong>${label}</strong> <span>${sub}</span>
          <div>${[0,1,2].map(n=>`<b class="${n<=step?'on':''}"></b>`).join('')}</div></div>
        ${!s.mission&&!step?reading(s):question(s)}`}
      </article>
      ${stage==='read'?'':sidebar(ch,s.chapter)}
    </section>`;
}

function finish(){
  return `<section class="layout finish"><div class="award panel stage">
    <p class="eyebrow">${icon('trophy')} ${t('Course complete','Курсът е завършен')}</p>
    <h1>${t('Your certificate','Твоят сертификат')}</h1>
    <p>${t('You restored checkout and passed every chapter. Enter your name to download a certificate of completion. Your name stays on this device.','Възстанови плащанията и завърши всички глави. Въведи името си за сертификат за завършен курс. Името остава на това устройство.')}</p>
    <label>${t('Name on certificate','Име за сертификата')}<input id="learner" autocomplete="off" maxlength="70"></label>
    <canvas width="2100" height="1485" role="img" aria-label="${t('Certificate preview','Преглед на сертификата')}"></canvas>
    <div class="actions">
      <button class="primary" id="pdf" disabled>${icon('download')} ${t('Download PDF','Изтегли PDF')}</button>
      <button class="quiet" id="print" disabled>${icon('print')} ${t('Print','Печат')}</button>
    </div>
    <p class="hint">${t('This records course completion. It is not a professional qualification.','Сертификатът удостоверява завършен курс и не дава професионална квалификация.')}</p>
    <a class="guide" href="#overview">${icon('list')} ${t('Review course','Преговор')}</a>
  </div>${report()}</section>`;
}
function draw(focus='h1'){
  frame();
  main.innerHTML = stage==='map'?overview():stage==='finish'?finish():lesson();
  if(stage==='finish')certificate(main,lang,progress.completed,learner,value=>learner=value);
  if (focus==='h1') window.scrollTo(0,0);
  const target=document.querySelector(focus);
  if (!target) return;
  if (focus==='h1') target.tabIndex=-1;
  target.focus({preventScroll:true});
  if (focus!== 'h1') target.scrollIntoView({block:'nearest'});
}
function route(){
  const hash=location.hash.slice(1);
  const id=hash.replace(/^read\//,'');
  active=stops.findIndex(s=>s.id===id);
  const s=stops[active];
  const readOnly=hash!==id && s && !s.final && !s.mission;
  blocked=(active>=0&&!readOnly&&!available(progress,active))||(id==='finish'&&!stats(progress).complete);
  stage = blocked?'map':readOnly?'read':active>=0?'learn':id==='finish'?'finish':'map';
  if (blocked) { active=-1; history.replaceState(null,'','#overview'); }
  step=active>=0&&!readOnly?(progress.levels[id]||0)%s.limit:0;
  answer=null; order=[]; benchState=[]; demo=s?.id==='first_setup'?undefined:0;
  draw();
}
main.addEventListener('input',e=>{
  if(e.target.matches('.workbench input'))updateBench(e.target,stops[active].id,lang,benchState);
});
document.addEventListener('click',e=>{
  if (e.target.closest('a[aria-current="step"]') && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
    e.preventDefault();
    // Selecting the current row should reopen the lesson, even on the same URL.
    step=0; stage='learn'; answer=null; order=[]; draw();
    return;
  }
  const button=e.target.closest('button');
  if (!button||button.disabled) return;
  const data=button.dataset;
  if (data.lang){
    lang=data.lang;
    const url=new URL(location.href);
    url.searchParams.set('lang',lang);
    history.replaceState(null,'',url);
    try { localStorage.setItem('techbuddy.lang',lang); } catch {}
    const open=Array.from(main.querySelectorAll('details'),d=>d.open);
    draw(`[data-lang="${lang}"]`);
    main.querySelectorAll('details').forEach((d,i)=>d.open=open[i]);
    return;
  }
  if (stage==='map'||stage==='finish') return;
  const s=stops[active];
  if ('case' in data) return updateBench(button,s.id,lang,benchState);
  if (data.demo){
    demo=Number(data.demo);
    const panel=document.querySelector('.terminal');
    panel.outerHTML=simulation(s.id,lang,demo);
    document.querySelector('[data-demo="'+demo+'"]').focus({preventScroll:true});
    return;
  }
  if ('review' in data || 'read' in data) {
    step=0; stage='learn'; answer=null;order=[]; draw();
  } else if ('answer' in data) {
    answer=Number(data.answer);
    const correct=answer===(s.mission?step:0);
    if (correct) credit();
    draw(correct?'.feedback':'[data-answer="'+answer+'"]');
    if (!correct) {
      document.querySelector('.feedback').scrollIntoView({block:'nearest'});
    }
  } else if ('next' in data) {
    if (!s.final && !s.mission && step===0) {
      credit();
      step=progress.levels[s.id]%s.limit||1;
    } else if(step===s.limit-1) {
      if(s.final) { location.hash='finish'; return; }
      stage='result';
    }
    else step++;
    answer=null;order=[];draw();
  }
});
window.addEventListener('storage',e=>{
  if(e.key!==key) return;
  merge(progress,readProgress(e.newValue));
  if (stage==='map') draw();
});
window.addEventListener('hashchange',route);
route();
