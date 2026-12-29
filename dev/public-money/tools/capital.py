"""Build the visually checked 2025 municipal capital ledger. Amounts in whole BGN."""
from pathlib import Path
import csv, json
root=Path(__file__).resolve().parents[1]
url='https://council.sofia.bg/documents/d/guest/'
sources=[dict(id=f'b-{k}',org='Столичен общински съвет',title=f'Решение № 726 · касово изпълнение за 2025 г. · част {k}, приложение № 5',date='2026-09-24',accessed='2026-12-28',currency='BGN',url=url+'r-726-pr-1-'+str(k)) for k in (1,2,3)]
for key,file,title,date,cur in [
 ('decision','r-726-2026','Решение № 726 · приемане на отчета за 2025 г.','2026-09-24','BGN'),
 ('budget','r-475-2025','Решение № 475 · бюджет на цяла София за 2025 г.','2025-06-26','BGN'),
 ('budget26','r-727-2026','Решение № 727 · бюджет на цяла София за 2026 г.','2026-09-24','EUR')]:
 sources.append(dict(id=key,org='Столичен общински съвет',title=title,date=date,accessed='2026-12-28',currency=cur,url=url+file))
sources.extend([
 dict(id='nsi',org='НСИ',title='Административно-териториално и териториално деление на България · 2025 г.',ref='стр. 10, таблица 3, ред 68134-19 · към 31.12.2025 г.',url='https://www.nsi.bg/file/39475/ATTD_RB_2025.pdf',accessed='2026-12-28',date=None),
 dict(id='ecb',org='Европейска централна банка',title='Въвеждане на еврото в България',date='2026-01-01',accessed='2026-12-28',ref='Курс при приемане на еврото',url='https://www.ecb.europa.eu/press/pr/date/2026/html/ecb.pr260101~c830245e42.en.html')])
categories={'А':'Администрация','Е':'Енергийно обновяване','У':'Улици и терени','С':'Сигурност','Т':'Тротоари','З':'Здравеопазване','Х':'Социални услуги','В':'Социални услуги','И':'Площадки','Б':'Благоустройство','П':'Паркинги','М':'Транспорт'}
rows=[]
for z in csv.DictReader(open(root/'tools/capital.csv')):
 i=int(z['key']);page=int(z['page']);k=(page-1)//100+1
 code=z['code'];title=z['label'];micro=None;address=None
 if code[0].isdigit():
  address=code[:-1]+' '+dict(О='ОУ',С='СУ',Д='ДГ',Я='ДЯ')[code[-1]]
  title=title+' · '+address
  category='Детски градини и ясли' if code[-1] in 'ДЯ' else 'Училища'
 else:
  category=categories[code[0]]
  micro=code[1:] or None
  if code.startswith('Т'):address=title;title='Тротоар · '+title
  if code in ['Х','В']:
   address='Люлин 8, ул. „Крим“ '+('30–30а' if code=='Х' else '26–28')
   title+=' · ЦНСТ '+('„Паисий Хилендарски“' if code=='Х' else '„Софроний Врачански“');micro='8'
  if code=='З':
   address='бул. „Александър Станишев“ 17';title+=' · ДКЦ XII, база 2'
 funding=None
 if i==3 or i in [*range(41,49),*range(50,70),75,76,*range(88,93),95,96,103,104,108,116,117,120,121,122,*range(126,130),*range(174,179)]:
  funding='НПВУ · Училищна STEM среда, BG-RRP-1.015'
 if i in (106,107,140):funding='Програма „Образование“ · Силен старт'
 row=dict(id=f'b{i}',source=f'b-{k}',ref=f'стр. {page}/418 · колони 6 и 7 · ред „{z["label"]}“',year=2025,title=title,category=category,
     plan=int(z['plan']),reported=int(z['reported']),currency='BGN',authority='Столична община · сборен отчет',
     url=sources[k-1]['url']+f'#page={(page-1)%100+1}',status='Годишен отчет към 31.12.2025 г.',
     note='Уточнен план и усвоени средства за годината. Таблицата не посочва получател или банков превод. Конкретният възложител се проверява по договор.',
     address=address,micro=micro,funding=funding)
 if i in (19,21):row['note']+=' Два отделни реда със сходно описание на стр. 110 и 117. Не е установено дали работите се припокриват.'
 rows.append({k:v for k,v in row.items() if v is not None})
data=dict(rows=rows,sources=sources,population=100473)
(root/'data/capital.json').write_text(json.dumps(data,ensure_ascii=False,indent=1)+'\n')
print(len(rows),sum(r['plan'] for r in rows),sum(r['reported'] for r in rows))
