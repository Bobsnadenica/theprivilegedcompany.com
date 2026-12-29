#!/usr/bin/env python3
"""Отчет на район „Люлин“, съпоставка с ДВ и МРРБ. Python 3.10+, pypdf, pdfplumber, openpyxl, curl.

python3 tools/report.py                       # прясно изтегляне и проверка
python3 tools/report.py --cache /tmp/lyreport  # ползва локалните копия
python3 tools/report.py --write               # записва data/report.json след проверките

Пътят на кеша трябва да е извън хранилището. За обновяване изберете празен кеш.
Стойностите на с. 31 и прогнозите се извличат от документите. Заглавията и
описанията са редакционни. При смяна на документ прегледайте го отново заедно
с редакционните текстове, номерата на страниците, сумите и контролните стойности.
Непроверени промени във файловете спират обработката.
"""
from argparse import ArgumentParser
from datetime import date
from decimal import Decimal as D
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import quote
from xml.etree import ElementTree
from zipfile import ZipFile
import html
import json
import re
import subprocess

from openpyxl import load_workbook
from pypdf import PdfReader
import pdfplumber

OUT = Path(__file__).resolve().parents[1] / 'data/report.json'
DISTRICT = 'Район „Люлин“'
CITY = 'Столична община'
GOV = 'Министерски съвет'
DV = 'https://dv.parliament.bg/'
LY = 'https://lyulin.sofia.bg/files/'
MFILE = 'https://www.mrrb.bg/static/media/ups/articles/attachments/Приложение 6 - отчет МРРБ_31.12.25_41be072c4c90a7ee70d719c15c0ac79b5311f1dbf6617890adfc1096352b6b3821f8168e530ad2df342a402cc4bf9deb.xlsx'
DOCUMENTS = [
    ('2025', '2025.pdf', DISTRICT, 'Отчет на кмета за 2025 г.', '2026-02-27', 'BGN',
     LY+'2026/02/otchet-georgi-todorov-lyulin-2025-v06.pdf', 'c138408dfcd3b1c64014462e17119c56bb6e2707c0eaeb5bb92cbf40aa4c44bf'),
    ('dv25', '236305.html', 'Народно събрание', 'ДВ, бр. 61 от 2025 г. · Приложение № 3 към чл. 113, ал. 11', '2025-07-29', 'BGN',
     DV+'DVWeb/showMaterialDV.jsp?idMat=236305', None),
    ('mrrb','mr.xlsx','Министерство на регионалното развитие и благоустройството',
     'Отчет за общинските проекти към 31.12.2025 г. · приложение 6', '2026-01-06','BGN',
     quote(MFILE,safe=':/'), 'a471692d183f48e936c025b4100e88b8f3572bceb6143c7ac42ccb88db4b86ae'),
    ('dv26','dv26.pdf',GOV,'ДВ, бр. 75 от 2026 г. · ПМС № 103 от 12 август 2026 г., приложение № 1','2026-08-19','EUR',
     DV+'DVPics/2026/75_26/4508_1.pdf', 'e5e0755c0957560e50b7cfc498f0d52088796fbe1fb046c08e10d50e10ec2352'),
    ('prior','finansovo-schetovoden-otchet.docx',DISTRICT,
     'Финансово-счетоводен доклад за 01.11.2023 – 30.09.2024 г.', '2024-11-27','BGN',
     LY+'2024/11/finansovo-schetovoden-otchet.docx', 'ddcecee2dfc2da14e5fe8f4018515bbba0f993c2d7bbefa236b32d72869de0ca'),
    ('prior-table','godishen-otchet_georgi-todorov-rayon-lyulin-so.xlsx',DISTRICT,
     'Приложение към финансово-счетоводния доклад за 01.11.2023 – 30.09.2024 г.', '2024-11-27','BGN',
     LY+'2024/11/godishen-otchet_georgi-todorov-rayon-lyulin-so.xlsx', 'fa5b46140f89d17eb56d1e37f2e198f3104fd7075368f694d13b16c539847d31'),
]

def require(value, message):
    if not value:
        raise ValueError(message)

def sources(folder):
    files, meta = {}, []
    folder.mkdir(parents=True,exist_ok=True)
    for key,name,org,title,published,currency,url,expected in DOCUMENTS:
        path = folder / name
        if not path.exists():
            tmp = path.with_suffix('.partial')
            subprocess.run(['curl','-fsSL','--max-time','90','--retry','2',url,'-o',str(tmp)],check=True)
            tmp.replace(path)
        digest = sha256(path.read_bytes()).hexdigest()
        if expected:
            require(digest == expected, f'{key}: променен документ. Прегледайте оригинала.')
        files[key] = path
        meta.append(dict(id='r-'+key, org=org, title=title, url=url, currency=currency,
                         date=published, accessed=date.fromtimestamp(path.stat().st_mtime).isoformat(),
                         dateType='Метаданни на файла' if org == DISTRICT else 'Публикация',
                         **({'sha256':digest} if expected else {})))
    return files,meta

EDU='Образователни сгради'
ECO='Екология и благоустройство'
ROAD='Улична мрежа'
REC='Площадки и междублокови пространства'
WATER='ВиК'
CULT='Култура и спорт'
SOC='Социални дейности'
ADM='Администрация'
CAT=[EDU,ECO,ROAD,REC,WATER]

def investments(path):
    pages=[page.extract_text() for page in PdfReader(path).pages]
    require(len(pages)==32,'Брой страници')
    data=[D(x.replace(' ','')) for x in re.findall(r'(\d[\d ]*\.\d\d) лв\.',pages[30])]
    require(data==[3013100,2228411,1122086,314798,61250,D('6650999.13')], 'Сверете визуално с. 31')
    require(sum(data[:-1])-data[-1]==D('88645.87'), 'Разлика в таблицата на с. 31')
    require(all(v in pages[23] for v in ['1 122 086,00','650 000','470 000']), 'Сверете с. 24')
    require(all(v in ' '.join(pages[26].split()) for v in ['1 422 733.66','858 263.92']), 'Сверете с. 27')
    return dict(year=2025,source='r-2025',ref='с. 31',currency='BGN',published=float(data[-1]),sum=int(sum(data[:-1])),
                items=[dict(category=c,reported=int(v)) for c,v in zip(CAT,data)]),pages

def report_rows():
    rows=[]
    def add(key,p,category,title,address=None,micro=None,quantity=None,note=None,
            status='Отчетена дейност',year=2025,authority=DISTRICT,kind='обект',currency='BGN',**extra):
        r=dict(id='r-'+key,source='r-2025',ref='с. '+str(p),year=year,title=title,category=category,
               authority=authority,address=address,micro=str(micro) if micro else None,
               quantity=quantity,note=note,status=status,currency=currency,
               url=DOCUMENTS[0][6]+'#page='+str(p).split(',')[0].split(' ')[0],kind=kind,**extra)
        rows.append({k:v for k,v in r.items() if v is not None})
    # Площадките в 96 СУ се появяват и на следващата страница. Не въвеждаме втори ремонт.
    interventions=[
        ('Паркинг','Преасфалтиране на паркинг при бул. „Сливница“','бул. „Сливница“, ул. „Годеч“ и ул. „Филиповско шосе“',None,1100),
        ('Спорт','Преасфалтиране на игрища в 96 СУ','96 СУ „Лев Толстой“',None,1000),
        ('Улица','Асфалтиране на тупик при бл. 919А, 919Б и 919В','бл. 919А, 919Б и 919В',9,600),
        ('Улица','Преасфалтиране на ул. „Тани Стоянов“','ул. „Тани Стоянов“, между ул. „Христо Караминков“ и ул. „Сидер Грънчаров“',None,1450),
        ('Улица','Преасфалтиране на ул. „401“','ул. „401“, между ул. „Захари Стоянов“ и ул. „Гене Телийски“',4,1200),
        ('Паркинг','Преасфалтиране на паркинга до бл. 310','до бл. 310',3,560),
        ('Настилка','Ремонт пред Културен център „Люлин“','Културен център „Люлин“',None,250),
        ('Тротоар','Ремонт на тротоара до ДСП','ул. „Матей Преображенски“, до ДСП – Люлин',None,130),
        ('Алея','Ремонт на алея и пространство зад бл. 238','зад бл. 238',2,None),
        ('Паркинг','Преасфалтиране на джоб за паркиране при бл. 408','пред бл. 408',4,180),
        ('Тротоар','Ремонт на тротоара срещу бл. 303','бул. „Царица Йоанна“, срещу бл. 303',3,50)]
    for i,(sub,title,address,micro,area) in enumerate(interventions,1):
        note='Сумата за целеви ремонти обхваща различни обекти. Отчетът не разделя разходите по адрес.'
        if i==2:
            note+=' На с. 25 се споменават и две баскетболни игрища по гражданския бюджет. Не е ясно дали става дума за същия обхват.'
        if i==9:
            note+=' За площта е изписано „250 к.м“. Единицата изисква потвърждение.'
        add('road-'+str(i),'24 · т. '+str(i),ROAD,title,address,micro,f'{area} м²' if area else None,note,
            subcategory=sub,funding='Целеви средства за районни ремонти',status='Отчетен ремонт')
    add('target',24,ROAD,'Целеви средства за районни ремонти',quantity='Улици 3 250 м², паркинги 1 840 м²',
        note='Отчетът посочва тези площи общо за възложеното от района. Не позволява изчисляване на цена на отделен обект.',
        plan=650000,reported=650000,exclude=True,kind='обобщение',funding='Целеви средства')
    add('loan',24,ROAD,'Ремонт на тротоари със заем на общината',reported=470000,exclude=True,
        quantity='6 700 м² тротоари, общо възложени от района',kind='обобщение',funding='Заем на Столична община',
        note='Не е доказано, че заемът покрива точно тази площ. Не изчисляваме цена на квадратен метър.')
    add('sidewalk26','24, 25',ROAD,'Нови тротоари през 2026 г.',plan=2000000,exclude=True,year=2026,kind='обобщение',
        status='Намерение в отчета за 2025 г.',note='Посочената бъдеща инвестиция не доказва одобрен бюджет или сключен договор.')
    for key,name,qty in [('asphalt','Асфалтови кърпежи','9 500 м²'),('stone','Пренареждане на паваж','2 300 м²'),
                         ('paths','Обновяване на тротоари','2 900 м²'),('grates','Ремонт или смяна на решетки на дъждоприемни шахти','65 броя')]:
        add('city-'+key,25,ROAD,name,quantity=qty,authority=CITY,kind='обобщение',status='Отчетено изпълнение',
            note='Възложено от Столична община по предложение на района. Няма разбивка по улици.')
    add('cross',25,'Улично осветление','Осветление и сигнали за безопасно пресичане',funding='Граждански бюджет на София',status='В процес на монтаж',kind='проект')
    add('fountains',25,WATER,'Въвеждане в употреба на обществени чешми',quantity='3 чешми',kind='обобщение',
        note='Няма разбивка по адрес. Не е доказано каква част от сумата за ВиК се отнася до чешмите.')
    add('fitness',25,REC,'Фитнес за възрастни хора и хора с увреждания','бул. „Петър Дертлиев“, при „Западна порта“',status='Изграден според отчета')
    add('football',25,REC,'Ремонт на настилката на футболно игрище','зад бл. 17',1)
    add('playgrounds',25,REC,'Обновяване на съоръжения и паркова мебел',quantity='25 площадки и междублокови пространства',kind='обобщение')
    for key,title,qty,page in [
        ('fell','Премахване на дървета','953 дървета',8),('trim','Кастрене','923 дървета',8),
        ('brush','Премахване на храсти','Над 2 500 м²',8),('mow','Косене на зелени площи','3 обработки',8),
        ('plant','Засаждане на растения','500 дървета, над 200 храста и над 1 000 цветя',9),
        ('dump','Почистване на малки нерегламентирани сметища','Над 100 места',11),
        ('pest','Обработки срещу вредители','2 срещу кърлежи, 2 срещу ларви, 4 срещу гризачи, 1 срещу бълхи и 2 срещу комари',11),
        ('wood','Събиране на клони със Столичния инспекторат','Над 4 тона',11),
        ('irrigate','Поливане и грижи за младите дървета',None,12),
        ('cars','Преместване на излезли от употреба автомобили','Над 100 автомобила',12)]:
        add(key,page,ECO,title,quantity=qty,kind='обобщение',note='Общо за района. Дейности на отделни адреси могат да са включени в този обем.')
    add('waste','12, 31',ECO,'Извънредно сметоизвозване и почистване',kind='обобщение',start='2025-10-04',end='2025-12-10',
        note='Датите са за извънредната ситуация. На с. 31 сумата за екология включва и средства за този период, без отделен размер.')
    add('green-964',10,ECO,'Разчистване и засаждане между блокове','бл. 964, 963, 962, 961 и 959',9,'3 дка разчистени, 30 засадени дървета')
    add('green-517',10,ECO,'Дървета, алеи, площадки и оградата на 97 СУ','бл. 517, 516, 515, 514, 543 и 542, 97 СУ',5,
        'Над 340 окастрени, 229 премахнати и над 20 засадени дървета, над 1 дка разчистена площ',
        'Отчетени са и ремонти на съоръжения и пейки и покриване на пясъчници.')
    add('green-303',10,ECO,'Почистване на сметище до пощата','бул. „Царица Йоанна“, при пощата и бл. 303',3,'100 м² премахнати храсти')
    add('green-959',10,ECO,'Озеленяване, рисунка върху трафопост и пейка','ул. „Николай Масалитинов“, между трафопоста пред бл. 961 и бл. 959',9,'Над 10 засадени дървета')
    add('green-front',10,ECO,'Озеленяване и поливна система пред администрацията','пред районната администрация',quantity='6 парцела')
    add('green-back',11,ECO,'Почистване и засаждане зад администрацията','зад районната администрация',quantity='Над 30 иглолистни дървета')
    add('green-961',11,ECO,'Озеленяване, маса за шах и табла и пейки','бул. „Царица Йоанна“, до бл. 961',9,'Над 20 засадени дървета')
    add('green-metro',11,ECO,'Засаждане на дървета край метрото','бул. „Царица Йоанна“, до входовете на метростанция „Люлин“',quantity='Над 60 дървета')

    pending='Технически проект, очакват се разрешение за строеж и финансиране'
    add('park',27,ECO,'Парк „Св. Климент Охридски“','Люлин център, кв. 10, УПИ II за парк',quantity='Имот от 16 000 м²',status='Идеен проект, отчуждаване в ход')
    add('garden',27,REC,'Цялостен ремонт на „Люлин Градина“','Люлин Градина',6,
        status='Посочен сключен договор в отчета',agreed=1422733.66,currency='EUR',vat='с ДДС',
        company='Софекострой ЕАД',exclude=True,
        note='Стойност с ДДС към съставянето на отчета. В него не е посочена дата на договора. Изключена от сборовете заради възможно застъпване със записа в ЦАИС ЕОП.',
        orderUrl='https://app.eop.bg/today/538268')
    add('play-234',27,REC,'Алеи, озеленяване и детска площадка','до бл. 234 и бл. 235, ПИ 68134.4356.436',2,
        plan=858263.92,currency='EUR',vat='с ДДС',exclude=True,status='Предстоящо подписване според отчета',
        note='В отчета се предвижда договор със „Софекострой“ ЕАД. Сумата е намерение към датата на документа.')
    add('play-812',27,REC,'Озеленяване и настилка в „Индианското“','бл. 812, 813, 814 и 815, ПИ 68134.4358.67',8,status=pending)
    add('90',28,EDU,'Двор на 90 СУ, детска площадка и озеленяване','ул. „Стефана Клинчарова“ № 3, ПИ 68134.4356.424 и 68134.4356.520',2,status=pending)
    add('79',28,EDU,'Реконструкция на двора на 79 СУ','ул. „Полковник Стоян Топузов“ № 6, ПИ 68134.4360.264',7,status=pending)
    add('56',29,EDU,'Обновяване на двора на 56 СУ','ул. „Търново“ № 37, ПИ 68134.4358.62',8,status=pending)
    add('parking-957',29,ROAD,'Паркинг на две нива','ул. „Генерал Казимир Ернрот“, до бл. 957, ПИ 68134.4358.288',9,status=pending)
    add('plan-8',17,'Градоустройство','Промяна в плана на Люлин 8 до бул. „Сливница“','бул. „Сливница“, ул. „Ген. Асен Николов“, ул. „Крим“ и бул. „Панчо Владигеров“',8,status='Проект за обсъждане',kind='проект',authority=CITY)
    add('plan-1',17,'Градоустройство','План за Люлин 1','Люлин 1',1,status='Обявяване на 07.01.2026 г. според отчета',kind='проект',authority=CITY)
    add('plan-rep',17,'Градоустройство','План за улици и публични обекти в кв. „Република“','кв. „Република“',status='Проект за обсъждане',kind='проект',authority=CITY)
    for code,page,category,title,qty in [
        ('spring','3, 4',CULT,'Зимни и пролетни празници, конкурси и изложби',None),
        ('easter','4, 21',CULT,'Великденски работилници и украса','4 места'),
        ('earth','4, 21',CULT,'Работилница за рециклиране с 40 СУ',None),
        ('dance','4, 21',CULT,'Танцово състезание с награди в 90 СУ','190 деца'),
        ('fest','4, 21',CULT,'Програма за празника на района и Деня на Европа','3 дни'),
        ('drawing','4, 5, 21',CULT,'Изложба „Пролет“ и книги за участниците',None),
        ('june','5, 21',CULT,'Празник за Деня на детето на 1 юни',None),
        ('heat',5,SOC,'Раздаване на вода и измерване на кръвно налягане',None),
        ('games','5, 6, 7',CULT,'Ученически турнири в 90, 79, 96 и 27 СУ и награди',None),
        ('autumn','6, 22',SOC,'Здравно образование в 56, 90 и 40 СУ',None),
        ('prevention','20, 22',SOC,'Обучения за безопасност в интернет','12 училища'),
        ('thinking',22,SOC,'Уроци по критично мислене',None),
        ('buditeli','6, 23',CULT,'Факелно шествие с нает автомобил и озвучаване',None),
        ('xmas','7, 23',CULT,'Коледни концерти, работилница и детска програма','17 – 23 декември'),
        ('camp',23,CULT,'Спортен лагер по волейбол','27 – 30 декември'),
        ('grao',13,ADM,'Гражданска регистрация и деловодство','7 служители в ГРАО и 4 в центъра за обслужване'),
        ('home',14,SOC,'Настаняване в общински жилища','34 домакинства'),
        ('control',15,ADM,'Контрол по строителството','2 500 обработени сигнала'),
        ('permits',16,ADM,'Съгласуване на строителни проекти','60 разрешения за строеж'),
        ('business',18,ADM,'Контрол и регистрация на търговската дейност','173 анекса за инфлационна индексация на наеми'),
        ('civil',19,ADM,'Актуализиране на планове за готовност и дежурства',None),
        ('engineering',26,ADM,'Проверки на настилки и зелени площи преди и след строителство','Над 80 констативни протокола')]:
        add(code,page,category,title,quantity=qty,kind='дейност',note='Описана е дейност. Отделна стойност и източник на средства не са потвърдени от тази страница.')
    add('sport',5,CULT,'Дни на спорта в Люлин',quantity='Открити уроци по 7 дейности и 2 лекции',funding='Програма „София спортува“',kind='проект')
    add('museum',21,CULT,'Превоз и храна за посещения в Националния исторически музей',quantity='150 ученици от 40, 90 и 97 СУ',start='2025-04-14',end='2025-04-16',kind='дейност')
    add('theatre',22,CULT,'Театрален фестивал с награди в 96 СУ','96 СУ „Лев Толстой“',start='2025-06-11',end='2025-06-12',kind='дейност')
    add('cinema','5, 22',CULT,'Лятно кино на открито','парк „Люлин-център“, зад плувния басейн',start='2025-08-16',end='2025-09-14',
        note='С. 5 описва 14 прожекции на четири места. За парка на с. 22 са изброени наеми, транспорт, техника и електричество без разбивка на сумите.',
        funding='Местната комисия за превенция сред деца и младежи',kind='дейност')
    add('graffiti','6, 22',CULT,'Фестивал за улично изкуство и стенопис','подлез на метростанция „Западен парк“',
        quantity='Над 600 м²',start='2025-10-20',end='2025-10-30',kind='дейност')
    add('swim','7, 23',CULT,'Турнир по плуване, медали и спортни награди','33 ОУ',quantity='170 ученици',start='2025-12-19',end='2025-12-19',kind='дейност')
    return rows

# Последните два кода са на общ ред в районния отчет. ДВ и МРРБ ги отделят.
# суфикс на OP-24.001, PDF страница за 2026 г., категория, заглавие, адрес, район, етап
PROJECTS = [
    ('1287',146,REC,'Пространството пред бл. 549','бл. 549, откъм бул. „Панчо Владигеров“','5','Изпълнено според районния отчет'),
    ('3017',152,ADM,'Сграда на районната администрация','до метростанция „Люлин“, ПИ 68134.4360.976',None,'Подготовка на задание'),
    ('3016',152,CULT,'Концертна зала','до метростанция „Люлин“, ПИ 68134.4360.976',None,'Подготовка на задание'),
    ('3009',152,REC,'Обновяване на три междублокови пространства','до бл. 543, бл. 31 и бл. 983',None,'Подготовка на задание'),
    ('1266',146,ADM,'Достъпен вход и асансьор','сграда на районна администрация и НАП',None,'Идеен проект'),
    ('2604',150,REC,'Обновяване зад бл. 430 – 433','зад бл. 430, 431, 432 и 433','4','Подготовка на задание'),
    ('1278',146,ROAD,'Пешеходен мост към Западен парк','р. Суходолска, Люлин 10','10','Технически проект за съгласуване'),
    ('1282',146,ROAD,'Проектиране на ремонт на бул. „Петър Дертлиев“','бул. „Петър Дертлиев“',None,'Подготвени документи за поръчка'),
    ('1292',147,ROAD,'Проектиране на ремонт на бул. „Добринова скала“','бул. „Добринова скала“',None,'Подготвени документи за поръчка'),
]

def dv_rows(files,pages):
    raw=files['dv25'].read_text(encoding='utf-8')
    law=[' '.join(html.unescape(re.sub(r'<[^>]+>', '', tag)).split()) for tag in re.split('</tr>',raw,flags=re.I)]
    book=load_workbook(files['mrrb'],read_only=True,data_only=True)
    records={row[1]:(i,row) for i,row in enumerate(book['Отчет'].values,1) if isinstance(row[1],str) and row[1].startswith('OP-')}
    book.close()
    reader=PdfReader(files['dv26'])
    # При текстово извличане празните клетки изчезват. Възстановяваме
    # таблицата по разграфяването, за да запазим разликата между двете колони.
    page26={}
    with pdfplumber.open(files['dv26'],pages=sorted({1,*(v[1] for v in PROJECTS)})) as doc:
        for page in doc.pages:
            for table in page.extract_tables():
                for cells in table:
                    if page.page_number==1 and 'Номер' in (cells[0] or ''):
                        require('2026' in cells[-2] and 'бъдещ' in cells[-1], 'Колони за 2026 г.')
                    if (cells[0] or '').startswith('OP-'):
                        page26[page.page_number,cells[0]]=cells
    require('31.07.2026' in reader.pages[-1].extract_text(),'Проверете периода на прогнозата.')
    results=[]
    for short,page,category,title,address,micro,stage in PROJECTS:
        code='OP-24.001-'+short
        i,line=records[code]
        annual,total=[int(D(str(v))*1000) for v in line[3:5]]
        require(line[6] is None and line[20]==line[21]==0, f'{code}: нови данни за споразумение или трансфери')
        require(short in pages[29] and f'{total:,}'.replace(',',' ') in pages[29],f'{code}: сверете с. 30')
        values=' '.join(f'{v/1000:,.1f}'.replace(',',' ').replace('.',',') for v in [annual,total])
        require(any(row.startswith(code+' ') and values+' Столична община' in row for row in law),f'{code}: несъответствие с ДВ')
        cells=page26[page,code]
        annual26,future=cells[-2:]
        require(bool(annual26)!=bool(future) and cells[-4:-2]==['- €','- €'],f'{code}: нови данни за 2026 г.')
        amount=D((annual26 or future).replace('€','').replace(' ','').replace(',','.'))
        common=dict(title=title,category=category,address=address,micro=micro,projectId=code,kind='проект',
                    funding='Инвестиционна програма за общински проекти',exclude=True,authority=CITY)
        n=('Отговорната институция е Столична община. Обща прогнозна стойност '+f'{total:,}'.replace(',',' ')+
           ' лв. с ДДС според с. 30 от районния отчет. Годишната прогноза е отделна. '+
           f'В отчета на МРРБ, лист „Отчет“, ред {i}, колони U и V са посочени нулеви трансфери по програмата. Това не доказва липса на общински плащания.')
        results.append(dict(id='r-op25-'+short,source='r-dv25',ref='Приложение 3 · '+code+' · хил. лв. × 1 000',year=2025,
            plan=annual,projectTotal=total,transfer=0,currency='BGN',vat='с ДДС' if annual else None,
            status=stage, note=n, url=DOCUMENTS[0][6]+'#page=30', mrrbRow=i,
            **({'order':'01263-2024-0004'} if short=='1287' else {}),**common))
        if annual26:
            detail=dict(plan=float(amount),status='Прогнозен бюджет към 19.08.2026 г.',
                note='Прогнозата изключва плащанията до 31.07.2026 г. Отговорната община е Столична община. Сумата не удостоверява разход. Проектът фигурира и в програмата от 2025 г.')
        else:
            amount_bg=f'{amount:,.2f}'.replace(',',' ').replace('.',',')
            detail=dict(future=float(amount),status='За бъдещ период според ДВ от 19.08.2026 г.',
                note=f'В последната колона за бъдещ период са посочени {amount_bg} евро. Клетката за прогнозен бюджет за 2026 г. е празна. Проектът фигурира и в програмата от 2025 г.')
        results.append(dict(id='r-op26-'+short,source='r-dv26',ref=f'PDF с. {page} · {code} · бележка с. 178',year=2026,
            currency='EUR',url=DOCUMENTS[3][6]+'#page='+str(page),**detail,**common))
    require(sum(v['projectTotal'] for v in results[::2])==12718500,'Прегледайте общата прогноза.')
    require(sum(v['plan'] for v in results[::2])==197500,'Прегледайте прогнозата за 2025 г.')
    require(sum(D(str(v['plan'])) for v in results[1::2] if 'plan' in v)==D('662378.63'),'Прегледайте прогнозата за 2026 г.')
    require(sum(D(str(v['future'])) for v in results[1::2] if 'future' in v)==D('5840487.16'),'Прегледайте бъдещите периоди.')
    return results

def earlier(files):
    with ZipFile(files['prior']) as file:
        body=''.join(ElementTree.fromstring(file.read('word/document.xml')).itertext())
        require('01.11.2023г. – 30.09.2024г.' in body, 'Несъпоставим период')
    book=load_workbook(files['prior-table'],read_only=True,data_only=True)
    tab=list(book.active.values)
    book.close()
    require(D(str(tab[33][1]))==D('18196931.12'), 'Предходен период · проверете ред 34')
    return dict(source='r-prior-table',periodSource='r-prior',start='2023-11-01',end='2024-09-30',
        ref='Лист „Район Люлин“, ред 34 · период от уводния абзац на доклада',currency='BGN',
        reported=tab[33][1],exclude=True,note='Разходи за единадесет месеца от две години с различен обхват. Не са база за годишно сравнение.')

def build(folder):
    files,meta=sources(folder)
    summary,pages=investments(files['2025'])
    rows=report_rows()+dv_rows(files,pages)
    require(len(rows)==len({r['id'] for r in rows}), 'Повторени идентификатори')
    return dict(sources=meta,rows=rows,totals=[summary],prior=earlier(files),notes=[
        'Прегледани са 32 страници. Сумите на с. 31 са отчетени инвестиции по направления. Те не са пълен бюджет или платежен регистър.',
        'На с. 24 са посочени два източника за уличната мрежа. Разликата спрямо общата стойност е 2 086 лв. Не е посочено отделно перо за нея.',
        'На с. 18 са описани приходи от наеми и такси. Те не са включени в разходите. Даренията също не се броят за публичен разход.',
        'На с. 30 от районния отчет са дадени общи прогнози. По идентификаторите на проектите е сверена отделно годишната прогноза в Държавен вестник и в таблицата на МРРБ.',
        'По деветте проекта на с. 30 МРРБ отчита нулеви трансфери към общината по тази програма към 31.12.2025 г. Това не е справка за плащанията на общината към фирми.',
        'За дейностите от районния отчет е посочена отчитащата администрация. За инвестиционната програма е посочена отговорната община. Договорният възложител се установява от документацията по всяка поръчка.',
        'Публикацията от ноември 2024 г. обхваща 01.11.2023 – 30.09.2024 г. Различният период и обхват не позволяват коректна годишна съпоставка.'
    ])

if __name__=='__main__':
    cli=ArgumentParser(description=__doc__)
    cli.add_argument('--cache',type=Path)
    cli.add_argument('--write',action='store_true')
    args=cli.parse_args()
    with TemporaryDirectory() as tmp:
        result=build(args.cache or Path(tmp))
    if args.write:
        OUT.parent.mkdir(exist_ok=True)
        OUT.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    else:
        existing=json.loads(OUT.read_text(encoding='utf-8'))
        for data in [existing,result]:
            for src in data['sources']:
                src.pop('accessed',None)
        require(result==existing, 'Промени след последния запис. Прегледайте преди --write.')
    print('Проверени документи:',len(result['sources']),'Записи:',len(result['rows']))
