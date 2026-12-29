import {$,esc,link,jump,load,state,ids,rows,data,sources,page,date,group,num,native,sum,fx} from './model.js'
import {register,currency,filter,detail,letter,download} from './register.js'
import {overview} from './charts.js'

const icons=['M2 7h20v13H2zM3 11h18m-6 5h4M5 7V4h12v3','M2 20h20M4 20V9l8-6 8 6v11m-10 0v-7h4v7','M5 3h14v18H5zM8 8h8M8 12h8M8 16h4','M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20','M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6M7 10l2 2 4-4','M2 5h20v14H2zM2 5l10 8L22 5']
function editorial(){
 const t=data.report.totals[0],diff=(Math.round(t.sum*100)-Math.round(t.published*100))/100
 const awards=rows.filter(r=>r.type==='award')
 const amended=awards.filter(r=>r.amended!=null)
 const lev=x=>native(x,'BGN')
 $('#checks').innerHTML=`<h2>Какво заслужава допълнителна проверка?</h2>
 <p>Проверки за 2025 и 2026 г. по оригиналните документи. Разликата в числа сама по себе си не доказва нарушение.</p>
 <div class="two audit"><div><div class="kicker">Годишен отчет · 2025 г.</div><strong>${lev(diff)}</strong><h3>Разлика на страница 31</h3>
 <p>Петте направления дават по-висок сбор от отпечатаното общо. Проверихме и самата страница. В нея не е обяснено дали перата се застъпват или има корекция.</p>
 ${link(page('r-2025',31),'Сравни с оригинала')}</div>
 <div>${t.items.map(r=>`<div class="pair"><span>${esc(r.category)}</span><b>${lev(r.reported)}</b></div>`).join('')}
 <div class="pair"><b>Нашият сбор</b><b>${lev(t.sum)}</b></div><div class="pair"><b>Отпечатано общо</b><b>${lev(t.published)}</b></div></div></div>
 <details><summary>Как се получава сумата за улиците?</summary><p>На ${link(page('r-2025',24),'с. 24')} са посочени ${jump('r-target','650 000 лв.')} и ${jump('r-loan','470 000 лв.')}. До 1 122 086 лв. на с. 31 остават 2 086 лв. Липсва разбивка, която да покаже дали обхватът съвпада.</p></details>
 <details><summary>Два реда за един тротоар на ул. „Индира Ганди“</summary><p>Един и същ участък е описан на ${jump('b19','с. 110 · 2 500 лв.')} и ${jump('b21','с. 117 · 76 117 лв.')} в столичния отчет. Възможно е да са различни дейности. За сравнение трябват количествени сметки и протоколи за приемане.</p></details>
 <details><summary>Как се променят цените след анекси?</summary>${amended.map(r=>`<p>${jump(r.id,r.title)} · ${native(r.agreed,r.currency)} → ${native(r.amended,r.amendedCurrency)} без ДДС. Изменение от ${num((r.amended/fx(r.agreed,r.currency,r.amendedCurrency)-1)*100)}% спрямо първоначалната цена след превалутиране. ${esc(r.note)}</p>`).join('')}
 <p>${jump('c-195020-context','Доставка на храна')} · индексацията от 2,8% засяга остатъка по договора. Не я прилагаме върху цялата му стойност.</p></details>
 <details><summary>Една оферта, повторни възлагания и валута</summary>
 <p>По една оферта е посочена за ${awards.filter(r=>r.offers===1).map(r=>jump(r.id,r.title)).join(', ')}. Броят не обяснява условията за участие. За самосвала и ${jump('c-546188','игровата зона')} се среща еднакво число за прогнозата в различни валути. Затова не изчисляваме икономия спрямо него.</p>
 <p>${[...group(awards.filter(r=>r.eik),r=>r.eik)].filter(([,rr])=>rr.length>1).map(([eik,rr])=>`${esc(rr[0].company)} (ЕИК ${eik}) · ${rr.length} от ${awards.length} договора с обща цена за двете години. ${rr.map(r=>jump(r.id,r.order)).join(' ')}`).join('<br>')} Отделно има договор без обща цена за ${jump('c-517814','доставка на ток')}. Включително с него районът има 16 установени договора с 14 различни изпълнители по наименование. Това е брой в извадката. Не включва пазарен дял или участия чрез обединения.</p></details>
 <details><summary>Колко струва квадратен метър?</summary><p>${jump('c-546188','Игрова зона')} · 52 663,06 € без ДДС ÷ 100 м² ≈ 526,63 €/м². Средната цена включва целия предмет. За сравнение на настилки трябват еднакви материали и обхват. За ${jump('r-loan','6 700 м² тротоари')} не е доказана точна сума за площта.</p></details>
 <h3>Какво все още не знаем?</h3>
 <p>Няма единна връзка между бюджетен ред, договор, фактура и превод. Затова не можем да изчислим надеждно процент на проследимост или сума без разбивка. Липсват отделни плащания под прага, пълни данни за заплати, гаранции и приемане на обектите. Изтекъл срок без протокол не доказва закъснение. При плащанията без показано име получателят може да е скрит в източника или да липсва разпознаваема правна форма.</p>
 <details id="letter"><summary>Подготви заявление за достъп до обществена информация</summary>
 <p>Провери адресата и редактирай текста. За конкретен разход отвори записа и избери „Поискай информация“. Допълни личните си данни след изтегляне. Тази страница не изпраща и не записва заявлението.</p>
 <textarea id="request" aria-label="Текст на заявлението" rows="12">${esc(letter())}</textarea><button id="save">Изтегли като текст</button></details>`
 $('#save').onclick=()=>download('zayavlenie.txt',$('#request').value)
 $('#sources').innerHTML=`<h2>Откъде да проверя?</h2><p>Избери въпрос за пример и пряк достъп до публичната справка.</p>${[...group(data.directory,d=>d.question)].map(([q,items],i)=>`<details><summary><svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="${icons[i]}"/></svg>${esc(q)}</summary>${items.map(d=>`<article><h3>${link(d.url,d.name)}</h3><div>${esc(d.info)}<p>${esc(d.example)}</p><small>${esc(d.limit)}</small></div></article>`).join('')}</details>`).join('')}`
 const ledger=Object.values(sources)
 $('#method').innerHTML=`<h2>Как събрахме данните?</h2>
 <p>${rows.length} записа · ${ledger.length} източника в описа · версия от 29.12.2026 г. Датата на проверка не е дата на разхода. Извадката не покрива целия бюджет на района.</p>
 <details><summary>Каква е разликата между сумите?</summary><p>Планът показва предвиденото. Прогнозата е очакваната цена при откриване на поръчката. Договорът показва поет ангажимент. Анексът може да го промени. Плащането е превод към получател. Отчетеното изпълнение е запис в отчет, който може да обобщава няколко превода.</p>
 <p>Водещата сума в регистъра е първата налична в този ред — платено, договорено, отчетено, план, прогноза, след анекси, единична цена, обща стойност за проекта, бъдещи години, трансфер. Избери вид стойност за сравними филтри. Празните полета не са нули.</p>
 <p>Събираме в стотинки по валута преди превалутиране при ${link(sources.ecb.url,'1 евро = 1,95583 лв.')}. Сумите в графиките са закръглени след изчислението. В доказателствата и CSV остават оригиналните валути. При 100 лева остатъчните стотинки отиват при най-големите дробни остатъци.</p></details>
 <details><summary>Как избрахме обектите и проверихме отчетите?</summary>
 <p>В приложението към ${link(sources.decision.url,'Решение № 726')} разпознахме текста на сканираните таблици и сверихме визуално редовете за „Люлин“, колони 6 и 7. Изключихме общи стойности за няколко района. За ЦАИС ЕОП отвори досието и потърси номера F в обявленията или C при анексите. Възможни са пропуски при нечетлив текст или обекти без посочен район. Описанията са съкратени. Един обект може да има няколко разхода.</p>
 <p>Картата е от ${link(data.places.source,'OpenStreetMap чрез BBBike')} към ${date(data.places.timestamp.slice(0,10))}. Адресите са по документи и районни справки. Търсенето по улица използва ориентир на един участък. При училища и градини точката е при институцията, не непременно на мястото на доставката.</p>
 ${[...data.report.notes,...data.contracts.notes,...data.payments.notes].map(t=>'<p>'+esc(t.replace('г..','г.'))+'</p>').join('')}</details>
 <details><summary>Опис на първоизточниците (${ledger.length})</summary>${ledger.map(s=>`<article><b>${link(s.url,s.title)}</b><div>${esc(s.org)} · ${esc(s.currency)}<br>Документ · ${date(s.date)} · Проверен на ${date(s.accessed)}<br>${esc(s.ref)}</div></article>`).join('')}</details>
 <details><summary>Данни за изтегляне и история</summary><p>29.12.2026 г. · първа публикация за район „Люлин“. Местоположенията са в отделен слой с лиценз ODbL.</p>
 <div class="links">${Object.entries({capital:'Столична община',payments:'СЕБРА',contracts:'Поръчки',report:'Районен отчет',places:'Карта',directory:'Справки'}).map(([k,t])=>link('data/'+k+'.json',t+' · JSON')).join('')}</div></details>`
}
function refresh(){
 overview()
 for(const b of document.querySelectorAll('[data-year],[data-cur]'))b.setAttribute('aria-pressed',String(b.dataset.year||b.dataset.cur)===String(b.dataset.year?state.year:state.cur))
}
async function start(){
 await load()
 $('#content').hidden=false
 register();refresh();editorial()
 $('#loading').hidden=true
 document.addEventListener('click',e=>{
  const button=e.target.closest('button')
  if(!button)return
  const d=button.dataset
  if(d.id){
   const u=new URL(location.href)
   u.searchParams.set('id',d.id);history.replaceState(null,'',u);detail(d.id)
  }else if(d.filter){
   filter(JSON.parse(d.filter));$('#records').scrollIntoView()
  }else if(d.year){
   state.year=+d.year;state.base=state.year===2025?'capital':'district';refresh();filter()
  }else if(d.cur){
   const old=state.cur;state.cur=d.cur;currency(old);refresh()
  }else if(d.mode){
   state.mode=d.mode;overview();$('button[data-mode="'+d.mode+'"]').focus({preventScroll:true})
  }
 })
 const id=new URL(location.href).searchParams.get('id')
 if(id&&Object.hasOwn(ids,id))detail(id)
 else if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView()
}
start().catch(e=>{console.error(e);$('#loading').hidden=false;$('#loading').innerHTML='Не успяхме да заредим данните. <a href="./">Опитай отново</a>.'})
