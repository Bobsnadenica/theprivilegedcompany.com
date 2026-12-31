"""Extract quarterly SEBRA payments. Run with a private work directory outside the web root.
Python >=3.10, curl. The raw files include protected fields. Never deploy them.
No overwriting earlier quarters if requested downloads or consistency checks fail.
"""
import argparse, csv, hashlib, io, json, re, subprocess, zipfile
from pathlib import Path
from decimal import Decimal
from datetime import date, datetime
from collections import Counter

ROOT=Path(__file__).resolve().parents[1]
# Quarter code and CC0 resource IDs from data.egov.bg/data/view/57f1e2e7-b235-45e8-94c4-4d69f0b1a690
RESOURCES={
 '251':'a125a438-138c-4390-a87c-3a9fec30fc16',
 '252':'59954d0b-53c2-4cbc-85fb-e61275865d2b',
 '253':'bc317b52-f225-44d5-a3b2-d7af08f2f228',
 '254':'936bb26b-0120-48b8-ad36-055a2a6d8869', # ZIP, never count the duplicate CSV publication
 '261':'26865a3a-b07f-4024-8faf-0ec8bf9de314',
 '262':'4a7413d6-3ff0-441a-bcdd-ab5f55a5748b',
 '263':'4393887b-171f-4938-beb0-f105956d3c4e',
}
PUBLISHED={
 '251':'2025-05-19','252':'2025-07-31','253':'2025-10-30','254':'2026-01-29',
 '261':'2026-04-24','262':'2026-07-17','263':'2026-11-02'
}
# Includes the header. Check against the original downloads if a resource is replaced.
RECORD_COUNTS={'251':100022,'252':127228,'253':100243,'254':170417,
               '261':112837,'262':122648,'263':97566}
# Confirmed against district directories, including when FIN_CODE is masked.
SCHOOL_URL='https://lyulin.sofia.bg/dokumenti/uchilishta-na-teritoriata-na-rayon-lyulin/'
PRESCHOOL_URL='https://lyulin.sofia.bg/dokumenti/detski-gradini-i-yasli/'
DG122_URL='https://www.sofia.bg/documents/d/guest/2024-02-12-dg-122-aerobika-i-gimnastika#page=1'
SCHOOLS={
 27:(6,'Полк. Никола Попов 4'),33:(3,'309 № 8'),37:(9,'Шабан 1'),40:(9,'Кореняк 17'),
 56:(8,'В. Търново 37'),77:(None,'Трети март 45'),79:(7,'Полк. Стоян Топузов 6'),
 90:(2,'Стефана Клинчарова 3'),96:(4,'Н. Беловеждов 1'),97:(5,'504 № 1'),
 103:(None,''),137:(1,'335-та')
}
PRESCHOOLS={
 22:(3,'210 № 27'),35:(2,'Георги Икономов 6'),57:(5,'501-ва № 1'),73:(8,'Годеч 1'),
 101:(1,'Фортов път 2'),152:(1,'114 № 3'),31:(2,'208 № 17'),47:(6,'Полк. Никола Попов 3'),
 64:(7,'Полк. Стоян Топузов 7'),86:(10,'Тома Давидов 44'),150:(3,'309 № 4'),
 197:(None,'Поручик'),32:(3,'Петър Бонев 3'),55:(4,'Хр. Караминков 8'),
 68:(7,'Иван и Стилияна Параскевови 5'),95:(10,'Тома Давидов 3'),
 139:(10,'Ген. А. Николов 12'),200:(10,'Д. Талев 2'),122:(6,'Полковник Никола Попов 5')
}

NURSERY_URL='https://www.sofia.bg/en/news/-/asset_publisher/1ZlMReQfODHE/content/nov-korpus-k-m-41-sda-v-lulin-se-otvori-mesta-za-ose-4-grupi-deca'
FOOD_URL='https://lyulin.sofia.bg/dokumenti/programa-hrani-i-osnovno-materialno-podpomagane-2021-2027-g/'
CENTRES_URL='https://lyulin.sofia.bg/dokumenti/chitalishta-i-biblioteki/'
CENTRES={
 'ЧИТАЛИЩЕ КОНСТАНТИН ВЕЛИЧКОВ':('3','ул. „Матей Преображенски“ № 11'),
 'ЧИТАЛИЩЕ ПЛАМЪК 1984':('7','бл. 712, вх. В'),
 'ЧИТАЛИЩЕ РОМА-1956':(None,'кв. „Филиповци“'),
 'ЧИТАЛИЩЕ ПРОСВЕТА-1925':(None,'кв. „Филиповци“')
}
SHELTER_URL='https://www.sofia.bg/en/temporary-accommodation-centers/-/asset_publisher/rhFDhXvLbjlg/content/cent-r-za-vremenno-nastanavane-sveti-dimit-r-'
# Sofia's notice lists cadastral identifiers and the area of each land plot.
# Use the exact plot named for expropriation, not the larger original parcel.
# Areas belong to plots, not individual transfers. Never sum them per transfer.
METRO_URL='https://www.sofia.bg/bg/w/5950880'
METRO_PLAN='https://council.sofia.bg/documents/d/guest/r-539#page=1'
METRO_PLOTS={
 '68134.4354.815':365, '68134.4354.817':290, '68134.4354.823':648, '68134.4354.825':131,
 '68134.4356.140':220, '68134.4356.351':44,  '68134.4356.352':386, '68134.4356.355':286,
 '68134.4356.359':1174,'68134.4356.461':261, '68134.4356.530':112, '68134.4356.599':1907,
 '68134.4356.616':694, '68134.4356.678':1861,'68134.4356.679':174, '68134.4356.729':2114,
 '68134.4356.730':1054,'68134.4356.733':723, '68134.4356.770':421, '68134.4356.848':511,
 '68134.4356.927':302, '68134.4356.929':1817,'68134.4356.933':456, '68134.4356.935':876,
 '68134.4356.937':264, '68134.4356.939':675, '68134.4356.941':202, '68134.4356.943':488,
 '68134.4356.945':19,  '68134.4356.947':112, '68134.4356.949':257, '68134.4356.951':65,
 '68134.4356.953':126, '68134.4356.955':153, '68134.4356.957':308, '68134.4356.959':94,
 '68134.4356.961':32,  '68134.4356.968':918, '68134.4361.601':624,
 '68134.4363.9005':132,'68134.4363.9007':352,
}

def metro_parcel(org,code,kind,reason):
    # Exclude type 88 movements through Sofia's account 1724, even when
    # their reference and value match a capital transfer from the main budget.
    if org!='Столична община - ЦУ' or code!='4220000000' or kind!='50':
        return
    # Several records omit the separator between the plot and „1-ва“.
    m=re.match(r'(?:ПИ|ОТЧ[.]?ИМ[.]?)?(68134[.]\d{4}[.]\d+?)(?:[.]?1-ВА|ЗАП)',reason)
    if m and m[1] in METRO_PLOTS:
        return m[1]

# Exact public legal entities as written in the payment file. No fuzzy matches.
PUBLIC_NAMES={
 'ДИРЕКЦИЯ ОБЩИНСКИ ПРИХОДИ ПОДЕЛЕНИЕ','МИНИСТЕРСТВО НА ФИНАНСИТЕ',
 'ДЕТСКА ГРАДИНА 31 ЛЮЛИН','ТОПЛОФИКАЦИЯ СОФИЯ','ПАНДА ИПЕООД','ДОРОТЕЯ ТУРС 1ЕООД',
 'СДРУЖЕНИЕ БЪЛГАРСКИ О-ЛЕН ЦЕНТЪР 22','ФОЛКЛОРЕН АНСАМБЪЛ ЛЮЛИН СДРУЖЕНИЕ',
}
# The time a municipal fee covers can differ from the date of the transfer.
FEES={
 'p-261-95750':'01.06.–31.08.2024 г.', 'p-262-101008':'април 2026 г.',
 'p-262-101009':'01.09.–31.10.2024 г.', 'p-262-101017':'ноември 2024 г.',
 'p-262-101020':'май 2026 г.', 'p-262-101022':'декември 2024 г.',
 'p-263-77387':'юли 2026 г.', 'p-263-77388':'юни 2026 г.', 'p-263-77389':'01.06.–31.07.2025 г.',
}
# 90 СУ, 04060-2025-0004. Three signed contracts on the same day.
# Payment references use local numbers. The PDF, p. 1 gives that number,
# date and grant, p. 2 gives the contractual ceiling including VAT.
SCHOOL_SIGNED={
 'p-254-145118':(45,214956,48305088,3,'Математика и информатика и ВОСКС','52618.34'),
 'p-254-145119':(44,214953,48304836,2,'Зелени технологии и устойчиво развитие','24276.00'),
 'p-254-145120':(43,214949,48304512,1,'Природни науки','56255.09'),
}
CITY={
 ('Дирекция Култура','АРТЛАБОР.ЛЮЛИН'):('Култура','Арт лаборатория „Люлин“ · първи транш'),
 ('Столичен инспекторат','ВИД.НАБ.РИЛЮЛИН'):('Сигурност','Видеонаблюдение · районен инспекторат „Люлин“'),
 ('Направление Архитектура и градоустройство','ХИДР.ИЗСЛ.ПУП-ЛЮЛИН'):('Устройство на територията','Изследване за подробен устройствен план в „Люлин“')
}

def institution(org):
    if org.startswith('Самостоятелна детска ясла № 41 '):
        return 'Детски ясли',1,'',NURSERY_URL
    kinder=re.match(r'^Детска градина (?:№ )?(\d+)\b',org,re.I)
    school=re.match(r'^(\d+) (?:Средно|Основно) училище\b',org,re.I)
    nursery=org.startswith('Самостоятелна детска ясла № 128 ')
    if nursery:
        return 'Детски ясли',3,'Никола Обретенов 5',PRESCHOOL_URL
    if school and int(school[1]) in SCHOOLS:
        return 'Училища',*SCHOOLS[int(school[1])],SCHOOL_URL
    if kinder and int(kinder[1]) in PRESCHOOLS:
        num=int(kinder[1])
        return 'Детски градини',*PRESCHOOLS[num],DG122_URL if num==122 else PRESCHOOL_URL

BASE='https://data.egov.bg/'
def acquire(work,q):
    uid=RESOURCES[q]
    zipped=q=='254'
    path=work/('payments.zip' if zipped else f'q{q}.csv')
    link=BASE+'resource/download/'+('zip/'+uid if zipped else uid+'/csv')
    if not path.exists():
        part=path.with_suffix('.partial')
        subprocess.run(['curl','-fsSL','--max-time','720','-o',str(part),link],check=True)
        if part.stat().st_size<1000000:raise ValueError('Incomplete export')
        part.replace(path)
    return path,link

# Classify public purposes conservatively. Never emit raw bank fields, free-text
# reason fields, personal IDs, hashes or beneficiary data for natural persons.
PURPOSES=[
 ('ТРАНСФЕРИЗАЦБ','Трансфери','Трансфер за централния бюджет'),
 ('ВЪЗТАНОВЕНАСУМАЗАЗАК[.]НАЖИЛИЩЕ','Жилища','Възстановена сума за закупуване на жилище'),
 ('БИЛЕТАЗАУЧЕНИЦИ','Култура','Билети за ученици за концерт в НДК'),
 ('ЛЯТНОКИНО','Култура','Лятно кино в район „Люлин“'),
 ('АБОН[.]АБСЛ[.]АКСТЪР','Поддръжка','Абонаментно обслужване на „Акстър“'),
 ('ВЪЗН[.]БДСКПОДОГОВОР','Банкови услуги','Възнаграждение на банка по договор'),
 ('СМЯНАЕЛ[.]?ИНСТАЛ|РЕМ[.]?ЕЛ[.]?ИНСТАЛ','Ремонти','Работи по електроинсталацията'),
 ('АВ[.]?РЕМОНТВИ?К','ВиК','Авариен ремонт на ВиК'),
 ('ЕЛ[.]?ПРЕКЪСВАЧ','Ремонти','Авариен ремонт на електрически прекъсвач'),
 ('ДОСТАВКАСТЪКЛА','Материали','Доставка на стъкла'),
 ('ВОДОМЕРИ','ВиК','Водомери'),
 ('УЧЕБНИЦИ.*ПОМАГАЛА','Образование','Учебници и учебни помагала'),
 ('УЧЕБНИЦИ','Образование','Учебници'),
 ('ПОМАГАЛА','Образование','Учебни помагала'),
 ('КЕТЪРИНГ','Хранене','Кетъринг'),
 ('ХРАНИТ[.]?ПРОДУКТИ','Хранене','Хранителни продукти'),
 ('ХРАН[.]?ПР[.]?ИРЕЖИЙНИ','Хранене','Хранителни продукти и режийни разходи'),
 ('ПАРНОЗА|ЗАОТОПЛЕНИЕ','Енергия','Отопление'),
 ('ТОК(?:ЗА|М[.]?|$)','Енергия','Електроенергия'),
 ('ЗАНИМАНИЯПОИНТЕРЕСИ','Образование','Занимания по интереси'),
 ('ОБРАЗОВ(?:АТЕЛНИ|[.])МАРШРУТИ','Образование','Образователни маршрути'),
 ('ЕРАЗЪМ','Образование','Програма „Еразъм“'),
 ('СТЕМ|STEM','Образование','Училищен STEM център'),
 ('БЕЗОПАСНИУСЛОВИЯНАТРУД|ЗЗБУТ','Здраве','Здравословни и безопасни условия на труд'),
 ('ОБЗАВЕЖДАНЕ|МЕБЕЛИ','Оборудване','Мебели и обзавеждане'),
 ('ЩОРИ','Оборудване','Щори'),
 ('ДОГРАМА','Ремонти','Дограма'),
 ('ПРЕГРАДНАСТЕНА','Ремонти','Преградна стена'),
 ('РАДИАТОРИ','Оборудване','Радиатори'),
 ('ДЕТСКИКЪТ','Площадки','Детски кът'),
 ('ЛАГЕРПО','Образование','Лагер'),
 ('ЗАЩИТАНАЛИЧНИДАННИ','Услуги','Защита на лични данни'),
 ('ПРАНЕ.*ГЛАДЕНЕ','Услуги','Пране и гладене'),
 ('ПРОГРАМАЗАКВАЛИФИКАЦИЯ','Обучение','Програма за квалификация'),
 ('ВИРТУАЛНАРАЗХОДКА','Информационни технологии','Виртуална разходка'),
 ('ТЕГЛЕНЕКАСА','Касови операции','Теглене за касата'),
 ('УКРАСА','Култура','Украса'),
 ('МОБ.ТАКСА','Съобщения','Мобилна такса'),
 ('СМР-РЕМ.ТРАФОПОСТ','Строителство','Ремонт на трафопост'),
 ('СМРПЕШЕХОДЕНМОСТ','Строителство','Ремонт на пешеходен мост'),
 ('СМРНАОБЩИНСКОЖИЛИЩЕ','Строителство','Строителни работи в общинско жилище'),
 ('ОБЛАГОРОДЯВАНЕ','Благоустройство','Благоустрояване'),
 ('ЕН.ЕФЕКТИВ','Проектиране','Проект за енергийна ефективност'),
 ('ТРАНСПОРТНАЧЛЕНОВЕТЕНАСИК','Транспорт','Транспорт на членовете на изборни комисии'),
 ('ТРАНСПОРТНАУ-ГА','Транспорт','Транспортна услуга'),
 ('УЕБПЛАТФОРМА','Информационни технологии','Уеб платформа'),
 ('СТУДЕНАВОДА','ВиК','Студена вода'),
 ('ИЗПЪЛНЕНИЕНАИНЖЕНЕРИНГ','Строителство','Инженеринг'),
 ('НОВАЗОНАЗАДЕЦА','Площадки','Нова зона за деца'),
 ('БЕЗОПАСНОСТТАНАДВИЖЕНИЕ','Улици','Устройство за безопасност на движението'),
 ('БЕЗП.НАПЕШЕХОДЦИ','Улици','Устройство за безопасност на пешеходците'),
 ('ПЕШЕХОДНИПЪТЕКИ','Улици','Пешеходни пътеки'),
 ('БЕЗОПАСНОСТТАНАПЕШЕХОДЦИ','Улици','Устройство за безопасност на пешеходците'),
 ('СМЕТОИЗВОЗВАНЕ','Почистване','Сметоизвозване'),
 ('АВТОМОБИЛСКРАН','Транспорт','Автомобил с кран'),
 ('ТОПЪЛОБЯД','Хранене','Топъл обяд'),
 ('ПРАЗНИК(НА)?(РАЙОН)?ЛЮЛИН','Култура','Празник на район „Люлин“'),
 ('ПРАЗН+ИКНАДЕТЕТО','Култура','Празник на детето'),
 ('МИКРОФОНИЗААКТОВАЗАЛА','Оборудване','Микрофони за актова зала'),
 ('ОКАБЕЛЯВАНЕ','Оборудване','Окабеляване'),
 ('КОМП?ЮТЪРНАС-МА','Оборудване','Компютърна система'),
 ('ПОДДРЪЖКАКОМПЮТРИ','Поддръжка','Поддръжка на компютри'),
 ('АБОН.ПОДДРЪЖКА|АБОН.ОБСЛ.|МЕС.АБОНАМ|АБОНАМЕНТНИУ-ГИ','Поддръжка','Абонаментно обслужване'),
 ('ОБСЛУЖВАНЕСТМ','Здраве','Обслужване от служба по трудова медицина'),
 ('КОМУНИК.*КОНСУЛТАЦИИ','Консултации','Комуникационни консултации'),
 ('ЗАСТРАХОВАТЕЛНА.*ПОЛИЦА','Застраховане','Застрахователна полица'),
 ('КАНЦЕЛАРСКИМ(-?ЛИ|АТЕРИАЛИ)','Материали','Канцеларски материали'),
 ('РАНИЦИИБУТИЛКИ','Материали','Раници и бутилки за вода'),
 ('УЧЕБНО-ТРЕНИРОВЪЧЕНЛАГЕР','Спорт','Учебно-тренировъчен лагер'),
 ('ЗАТУРНИР','Спорт','Материали за турнир'),
 ('ГЕОДЕЗИЧЕСКО','Проектиране','Геодезически услуги'),
 ('ОБСЛЕДВАНЕ','Проучвания','Обследване'),
 ('ЛЮЛИНГРАДИНА','Озеленяване','Обект „Люлин градина“'),
 ('ОТПЕЧАТВАНЕНАПРОТОКОЛИ','Материали','Печат на протоколи'),
 ('РЕКЛАМНИМ-ЛИ','Материали','Рекламни материали'),
 ('БАМБУКОВИФАКЛИ','Материали','Бамбукови факли'),
 ('КОНТЕЙНЕР','Оборудване','Контейнер'),
 ('ГЛАВНИЦАИЛИХВАПОЗАВЕДЕНОДЕЛО','Съдебни разходи','Главница и лихва по дело'),
 ('ПОЧИСТ.*ОЗЕЛ|ОЗЕЛ.*ПОЧИСТ','Озеленяване и почистване','Почистване и озеленяване'),
 ('ТРОТОАР','Тротоари','Работи по тротоари'),
 ('ПАРКИНГ','Паркинги','Паркинг'),
 ('УЛИЧНАМРЕЖА','Улици','Улична мрежа'),
 ('ШАХТ','ВиК','Почистване на шахти'),
 ('ЧЕШМ','ВиК','Обществена чешма'),
 ('ОЗЕЛЕН|ЗЕЛ.ПЛОЩ|ЗЕЛЕНИПЛОЩ|ЗЕЛПЛОЩ','Озеленяване','Поддръжка на зелени площи'),
 ('ПОЧИСТ','Почистване','Почистване'),
 ('ПЛОЩАДК','Площадки','Площадка'),
 ('ЕЛ\\.?ЕНЕРГ|ЕЛЕКТРОЕНЕРГ','Енергия','Електроенергия'),
 ('ТОПЛОЕНЕРГ|ТОПЛИННАЕНЕРГ|ТОПЛ[.]ЕНЕРГ','Енергия','Топлинна енергия'),
 ('ЗАКУСКИ|ЗАКУСКА','Хранене','Закуски'),
 ('ОХРАНА','Охрана','Охрана'),
 ('ХРАНИТЕЛН|ХР.ПРОД|(?<!О)ХРАНА','Хранене','Храна и хранителни продукти'),
 ('ОБЛЕКЛО','Облекло','Облекло'),
 ('ЕЛ.ДНЕВНИК','Образование','Електронен дневник'),
 ('ОБУЧЕНИЕ|СЕМИНАР','Обучение','Обучение или семинар'),
 ('СУБСИДИ','Субсидии','Субсидия'),
 ('ПРОЖЕКЦИЯ','Култура','Организация на прожекция'),
 ('КОЛЕД','Култура','Коледни дейности'),
 ('УЛИЧНОИЗКУСТВО|СТЕНОПИС','Култура','Стенопис или улично изкуство'),
 ('ПАРКСВ.КЛИМЕНТ','Паркове','Проект за парк „Св. Климент Охридски“'),
 ('ПОКРИВ','Ремонти','Покрив'),
 ('СМР','Строителство','Строителни и монтажни работи'),
 ('РЕМОНТ','Ремонти','Ремонт'),
 ('ПРОЕКТ','Проектиране','Проект'),
 ('ПРОУЧВАНЕ','Проектиране','Проучване'),
]
def describe(text,code):
    purpose=''.join(text.upper().split())
    if 'ТЕКУЩРЕМОНТНАУЛИЧНАМРЕЖА' in purpose:
        return 'Улици','Текущ ремонт на улична мрежа'
    for pat,cat,title in PURPOSES:
        if re.search(pat,purpose):
            if cat=='Паркинги' and 'ПРОЕКТ' in purpose:title='Проектиране на паркинг'
            if cat=='ВиК' and 'ШАХТ' in purpose and 'ПОЧИСТ' not in purpose:title='Шахти'
            return cat,title
    return 'Други плащания',{'50':'Капиталов разход','10':'Издръжка','30':'Субсидия или трансфер'}.get(code,'Плащане по СЕБРА')

# Public summaries checked against both purpose columns. Keep private
# fields out of the webroot. A matching supplier is not a contract link.
DISTRICT_DETAILS={
 'p-261-95751':('БЪЛГАРСКИ ПОЩИ ЕАД','ЗАУСЛУГИ','Услуги по фактури без посочен вид'),
 'p-261-95754':('ФОЛКЛОРЕН АНСАМБЪЛ ЛЮЛИН СДРУЖЕНИЕ','ВОЕННААКАДЕМИЯ','Ползване на Военната академия · без уточнена услуга'),
 'p-262-100986':('ТРАВЕЛ ЕНД ХОУМ ЕООД','ВАРНА','МКБППМН · Варна · без уточнена услуга'),
 'p-262-100988':('КОМТЕХСИС ЕООД','ОКАБЕЛЯВАНЕНАСГРАДА','Окабеляване на сграда'),
 'p-262-100998':('КОМТЕХСИС ЕООД','ПОДДРЪЖКАКОМПЮТРИ','Абонаментна поддръжка на компютри'),
 'p-262-101002':('НИВЕЛ СТРОЙ ЕООД','СМРСЪГЛАСНОДОГОВОР','Строителни и монтажни работи по договор · няколко фактури'),
 'p-262-101006':('НОЕЛ ИНЖЕНЕРИНГ ЕООД','ИЗПЪЛНЕНИЕНАИНЖЕНЕРИНГ','Инженеринг по фактура № 132'),
 'p-262-101007':('ХЕПИ УПЛС ЕООД','АВТОРСКИПРОЕКТ','Авторски проект'),
 'p-262-101015':('ТРАВЕЛ ЕНД ХОУМ ЕООД','АХЕЛОЙ','Ахелой · без уточнена услуга'),
 'p-262-101016':('КОЛЕДНА МАГИЯ М ЕООД','Ф.201918','Плащане по фактури без уточнена дейност'),
 'p-262-101028':('ЦЕНТЪР ЗА ПРОФЕСИОНАЛНО ОБУЧЕНИЕ И','СЕМИНАРАЛБЕНА','Участие в семинар в Албена'),
 'p-262-101029':('ТРИКИ ИВЕНТС ЕООД','ТЕХНИЧЕСКООБЕЗПЕЧАВАНЕ','Техническо обезпечаване на празника на „Люлин“'),
 'p-263-77378':('ДДД 1 ООД','Ф.1-305984','Плащане по няколко фактури без посочена дейност'),
 'p-263-77384':('ЦЕНТЪР ЗА ЕНЕРГИЙНО И ТЕХНИЧЕСКО ОБ','ОБСАДРЕС','Капиталов разход · проформа № 872 без уточнена покупка'),
 'p-263-77394':('БУЛАВТО БЪЛГАРИЯ АД','АВТОМОБИЛСКРАНИЩИПКА','Автомобил с кран и щипка'),
 'p-263-77401':('ПРО ЛЕГИС ООД','У-ГИПОДОГОВОР','Услуги по договор без посочен вид'),
 'p-263-77404':('КОМТЕХСИС ЕООД','ОКАБЕЛЯВАНЕНАСГРАДА','Окабеляване на сграда'),
 'p-263-77405':('НИВЕЛ СТРОЙ ЕООД','СМРУЛИЦИИТРОТОАРИ','Строителни работи по улици и тротоари')
}

def payment(q,i,r):
    code=r['FIN_CODE'].strip()
    primary=r['PRIMARY_ORG_CODE'].strip()
    if primary not in ('422','015','987'):return
    org=' '.join(r['ORGANIZATION'].split())
    full=r['REASON1']+' '+r['REASON2']
    reason=''.join(full.upper().split())
    who=' '.join(r['CLIENT_RECEIVER_NAME'].split()).upper()
    service=next((v for (k,phrase),v in CITY.items() if k==org and phrase in reason),None)
    parcel=metro_parcel(org,code,r['SEBRA_PAY_CODE'],reason)
    if primary in ('015','987'):
        if who!='СО РАЙОН ЛЮЛИН' or r['SEBRA_PAY_CODE']!='60':return
        if org=='АСП - ЦУ' and 'ЛИЧНАПОМОЩ' in reason:
            authority,scope='Агенция за социално подпомагане','income'
        elif org=='АСП - ЕСФ+ ПХОМП' and '1.001ДОГ.0188' in reason:
            authority,scope='Агенция за социално подпомагане · ЕСФ+','income'
        else:return
    elif parcel:
        authority,scope='Столична община','city'
    elif service:
        authority,scope=org,'city'
    elif code=='4221002120':
        authority,scope='Район „Люлин“','district'
    elif org=='Център за временно настаняване Свети Димитър' and code=='4225003130':
        authority,scope=org,'social'
    elif institution(org):
        authority,scope=org,'school'
    elif code=='4224003012' and 'ЛЮЛИН' in org.upper():
        authority,scope=org,'other'
    elif code=='4220000000' and 'ЛЮЛИН' in reason and 'Р-НИ' not in reason and (
        'ПОЧИСТ' in reason or 'ПОЧИР-НЛЮЛИН' in reason or 'КОНСУЛТ.УСЛУГАДЯ41ЛЮЛИН' in reason):
        authority,scope='Столична община','city'
    else:return
    day=datetime.strptime(r['SETTLEMENT_DATE'].strip(),'%d.%m.%Y').date()
    if q!=f'{day.year%100}{1+(day.month-1)//3}':raise ValueError((q,day))
    amount=Decimal(r['AMOUNT'].strip().replace(',','.'))
    if amount<=0 or amount.quantize(Decimal('.01'))!=amount:raise ValueError((q,i,amount))
    if r['CURRENCY'].strip()!=('BGN' if q.startswith('25') else 'EUR'):raise ValueError((q,i))
    category,title=describe(full,r['SEBRA_PAY_CODE'])
    if scope=='city':
        if parcel:category,title='Метро','Отчуждаване за метрото · ПИ '+parcel
        elif service:category,title=service
        elif 'ДЯ41ЛЮЛИН' in reason:category,title='Консултации','Консултантска услуга за ДЯ 41 в Люлин'
        else:category,title='Почистване','Почистване на район „Люлин“'
    if scope=='social':
        if category=='Други плащания':title='Издръжка на център „Свети Димитър“'
    if scope=='school':
        if re.search('СТЕМ|STEM',reason):
            for pat,specific in [
                ('СМР|СТРОИТЕЛНОМОНТАЖНИ','Строителни работи'),
                ('МЕБЕЛИ|ОБЗАВЕЖДАНЕ','Обзавеждане'),
                ('ОБОРУДВАНЕ','Оборудване'),
                ('СОФТУЕР','Софтуер'),('ПРОЕКТИРАНЕ','Проектиране'),
                ('ЗАВЕСИ','Завеси'),('ГАРАНЦИЯ','Гаранция')]:
                if re.search(pat,reason):
                    title=specific+' за STEM център'
                    break
        category,micro,street,url=institution(org)
        title=title+' · '+org
    if scope=='other':title=title+' · '+org
    if scope=='income':
        category='Лична помощ' if primary=='015' else 'Топъл обяд'
        title='Получен трансфер · '+category
    payer='наредител '+code if code.isdigit() else 'код на наредител, скрит в източника'
    result=dict(id=f'p-{q}-{i}',source=f'p-{q}',scope=scope,year=day.year,date=day.isoformat(),
       title=title,category=category,authority=authority,currency=r['CURRENCY'].strip(),paid=float(amount),
       ref=f'CSV · запис {i} (заглавията са № 1) · {payer} · вид {r["SEBRA_PAY_CODE"]}',
       status='Платено')
    note=[]
    if parcel:
        result.update(metroParcel=parcel,metroArea=METRO_PLOTS[parcel],
                      address='ПИ '+parcel+' · бул. „Царица Йоанна“',url=METRO_URL,orderUrl=METRO_PLAN)
        note.append('Отклонение от метростанция „Люлин“ до Околовръстния път с две нови станции. '
                    f'ПИ {parcel} фигурира в основанието и в общинското обявление за отчуждаване. '
                    f'Площта от {METRO_PLOTS[parcel]} м² е за целия посочен имот. Преводът може да е само за дял от него.')
        act=re.search(r'СОА25-?РД40-?(\d{1,2})(?:/|ОТ|(?=070325))',reason)
        if act:note.append(f'В основанието е посочена заповед СОА25-РД40-{act[1]}.')
        if who=='СТОЛИЧНА ОБЩИНА':
            result['metroInternal']=True
            note.append('Вътрешен превод. Получател е самата община. Липсва потвърждение за изплащане на крайния получател.')
        if result['id']=='p-263-76353':
            note.append('Основанието споменава и решение на АССГ. Този превод и преводът от 22.08.2025 г. са за един имот. Размерът на окончателното обезщетение се проверява отделно.')
        if result['id']=='p-254-141688':
            note.append('За същия имот има и отделен запис по сметка 1724, вид 88, ред 148897 от същия файл. Той е извън сбора.')
    if scope=='social':
        result.update(micro='4',address='Люлин 4, бл. 464, вх. А',url=SHELTER_URL)
        note.append('Адрес на общинския център по справката на Столична община. Преводите са на центъра и се показват отделно от плащанията на района.')
    if result['id'] in FEES:
        assert 'ПЛАТЕНОТБООТЛИ' in reason and who=='ДИРЕКЦИЯ ОБЩИНСКИ ПРИХОДИ ПОДЕЛЕНИЕ'
        category='Такса за битови отпадъци'
        result.update(category=category,title='Такса за битови отпадъци · '+FEES[result['id']])
        note.append('В основанието е посочено „ТБО“. Периодът е на таксата. Плащането е към общинска дирекция, без разбивка по имоти.')
    if scope=='district' and '150БИЛЕТАЗАУЧЕНИЦИ' in reason:
        result.update(quantity='150 билета',unitPrice=float(amount/150))
        note.append('Единичната цена е средна за билет. Делим превода на броя билети в основанието.')
    if scope=='district' and 'РЛН24-РД61-21' in reason:
        note.append('В платежния запис е посочен акт РЛН24-РД61-21 от 10.10.2024 г.')
    if scope=='income':
        result['received']=result.pop('paid')
        result.update(company='СО район „Люлин“',status='Получено от района')
        note.append('Входящ трансфер към района. Не показва колко е похарчено или каква сума е достигнала до отделен човек.')
        if primary=='987':
            result.update(projectId='BG05SFPR003-1.001-0188',url=FOOD_URL,funding='ЕСФ+ · Храни и основно материално подпомагане')
            note.append('В основанието са посочени операция 1.001 и договор 0188. Районът публикува пълния номер на договора за „Топъл обяд“.')
        result['note']=' '.join(note)
        return result
    if scope=='district' and result['id']=='p-254-142764' and 'ХОРИЗОНТАЛЕНСТЕНОИС96-ТОСОУ' in reason:
        result.update(category='Култура',title='Аванс за хоризонтален стенопис',micro='4')
    if scope=='city' and service and 'СОА25-ДГ56-772' in reason:result['contract']='СОА25-ДГ56-772'
    centre=who
    if scope=='district' and category=='Субсидии':
        centre={'ЧИТАЛИЩЕ ПЛАМЪК':'ЧИТАЛИЩЕ ПЛАМЪК 1984',
                'ЧИТАЛИЩЕ ПРОСВЕТА':'ЧИТАЛИЩЕ ПРОСВЕТА-1925'}.get(who,who)
    if scope=='district' and centre in CENTRES:
        zone,location=CENTRES[centre]
        if zone:result['micro']=zone
        if centre=='ЧИТАЛИЩЕ ПРОСВЕТА-1925':
            location='кв. „Филиповци“, ул. „3-ти март“ № 58'
        result.update(address=location,url=CENTRES_URL,recipientSite=centre)
        if centre!=who:note.append('Съкратено име в СЕБРА. Ориентир по районния справочник за '+centre+'.')
        note.append('Посочен е адресът на читалището. Субсидията може да покрива дейности и на други места.')
    if scope=='district' and result['id'] in DISTRICT_DETAILS:
        expected,part,title=DISTRICT_DETAILS[result['id']]
        assert who==expected and part in reason, result['id']
        result['title']=title
    if result['id'] in {'p-262-101005','p-262-101027','p-263-77382'}:
        assert who=='СЪНИ ГРУП-ЖАН ЕООД' and 'Ф.32/31.10.2025' in reason and 'РЕМОНТНАНАСТИЛКАЖК.ФИЛИПОВЦИ' in reason
        phase='Окончателно' if 'ОКОНЧАТЕЛНО' in reason else 'Частично'
        result.update(title=phase+' плащане за ремонт на настилка в кв. „Филиповци“',address='кв. „Филиповци“')
        note.append('Фактура № 32 от 31.10.2025 г. Не са посочени улица или отсечка.')
    contract=re.search(r'РЛН\d{2}-ДГ55-\d{1,4}\b',reason)
    if scope=='district' and not contract:
        # Keep a word separator before the following Cyrillic description.
        contract=re.search(r'РЛН\d{2}-ДГ55-\d{1,4}\b',full.upper())
    if scope=='district' and contract:
        result['contract']=contract[0]
        if category=='Други плащания':result['title']='Плащане по договор '+contract[0]
    if scope=='school':
        prefix=f'Люлин {micro}' if micro else 'кв. Филиповци'
        result.update(address=', '.join(filter(None,[prefix,'ул. '+street if street else ''])),url=url)
        if micro:result['micro']=str(micro)
        note.append('Адресът е на институцията. Мястото на изпълнение може да е друго.')
    if scope=='school':
        grant=re.search(r'BG-RRP-1[.]015-\d{4}',reason)
        if grant:result.update(projectId=grant[0])
        if result['id']=='p-262-102342':
            assert org.startswith('40 Средно') and 'RRP-1.015-1620-C01' in reason
            result.update(projectId='BG-RRP-1.015-1620',orderUrl='https://app.eop.bg/today/557413')
            note.append('В основанието е изписано RRP-1.015-1620-C01. Същият проект е посочен в ЦАИС, договор C240835, PDF 53437583, с. 1.')
        if result['id'] in SCHOOL_SIGNED:
            local,caid,pdf,lot,room,price=SCHOOL_SIGNED[result['id']]
            if who!='КООПЕРАЦИЯ ПАНДА' or not org.startswith('90 Средно') or f'ДОГОВОР{local}/01.09.2025' not in reason:
                raise ValueError(f'Check contract C{caid} again')
            result.update(title=f'STEM · {room} · 90 СУ',
                          projectId='BG-RRP-1.015-2037',contract=f'№ {local} от 01.09.2025 г.',
                          order='04060-2025-0004',eik='000885099',orderUrl='https://app.eop.bg/today/505669')
            note.append(f'ЦАИС C{caid}, позиция {lot}. Договори → Публикувани документи → PDF {pdf}, с. 1–2. Номерът, датата и изпълнителят съвпадат с превода. Проектът е BG-RRP-1.015-2037-C01.')
            if amount==Decimal(price):
                note.append('Преводът съвпада с цената с ДДС в чл. 2.1.')
            else:
                note.append('Преводът е по-малък от цената с ДДС в чл. 2.1. Сам по себе си не доказва окончателно плащане или непогасен остатък.')
        # These separately reviewed entries mention STEM or its programme
        # but do not establish which grant financed the purchase.
        if (match:=re.match(r'^(\d+) (?:Средно|Основно) училище\b',org)) and 'projectId' not in result:
            if re.search(r'(?<!СИ)СТЕМ|STEM|RRP-1[.]015',reason):
                result['stemSchool']=int(match[1])
                note.append('В основанието се посочва STEM или програмата за училищна STEM среда. Връзката с конкретния проект за финансиране не е потвърдена.')
        if org.startswith('40 Средно') and who=='БАРИОНИКС ЕООД':
            if result['id'] in ('p-261-96712','p-262-102356','p-262-102357'):
                assert 'ДОГ.349/' in reason
                result['contract']='№ 349 от 10.03.2026 г.' if '349/10.03.2026' in reason else '№ 349'
                result['title']={'p-261-96712':'Аванс от 50%','p-262-102356':'Превод с № 349','p-262-102357':'Ремонт на тоалетни'}[result['id']]+' · 40 СУ'
            if result['id']=='p-261-96708':
                assert 'ВЪЗСТАНОВЯВАНЕНАСТЕНИИТАВАН' in reason
                result['title']='Възстановяване на стени и таван след течове · 40 СУ'
    # Include the invoice date when it follows a clear printed abbreviation.
    invoice_number=None
    invoice=re.search(r'(?<![А-Я])(?:Ф[.-]?РА|Ф[.]|ФАКТУРА|ФАКТ[.])\s*[№ ]?(?P<number>[\d -]+)/\s*(\d{2})[ .]\s*(\d{2})[ .]\s*(\d{4}|\d{2})(?!\d)',full.upper())
    if invoice and not re.search('ПРОФ|ПР[.]',full.upper()):
        try:
            dd,mm,year=map(int,invoice.groups()[1:])
            docday=date(2000+year if year<100 else year,mm,dd)
        except ValueError:
            docday=None
        if docday and date(2020,1,1)<=docday<=day:
            result['invoiceDate']=docday.isoformat()
            invoice_number=invoice['number'].strip()
            note.append(f'Дата на фактура в основанието — {docday:%d.%m.%Y} г.')
    # Use the signed dossier only for the three checked payment references.
    if q=='253' and i in (80378,80381,80389):
        assert contract and contract[0]=='РЛН25-ДГ55-10' and '04.03.2025' in reason and who=='ДДД-1 ООД'
        category='Озеленяване'
        result.update(category=category,title='Зелени площи и междублокови пространства · РЛН25-ДГ55-10',
                      url='https://app.eop.bg/today/388081')
        note.append('Дейността е по предмета на договор C186275 в ЦАИС. Конкретна площ не е посочена.')
    if scope=='district' and 'СОС49ОТ28.03.2024' in reason:
        month=re.search(r'М\.(\d{2})\.(\d{4})',reason)
        result.update(title=f'Фактура за {month[1]}.{month[2]} г. · Решение № 49 от 28.03.2024 г.',
                      url='https://council.sofia.bg/documents/d/guest/r-49-2024')
        note.append('В основанието се цитира решението за бюджета на София за 2024 г. Без посочена точка не е установено за коя дейност или институция е преводът.')
    if result.get('metroInternal'):
        result['company']='Столична община'
    elif who=='СО ДИРЕКЦИЯ ПАМД-РАЙОН ЛЮЛИН':
        result['company']=who
        if 'ДАНЪКНЕДВИЖИМИИМОТИЗАПЕРИОД2018-2025' in reason:
            category='Данъци'
            result.update(category=category,title='Данък върху недвижими имоти за 2018–2025 г.')
            note.append('Превод към общинска структура. В СЕБРА няма разбивка по години или имоти. Възможен вътрешен превод.')
    elif who in PUBLIC_NAMES:
        result['company']=who
        if who=='ДЕТСКА ГРАДИНА 31 ЛЮЛИН' and '31' in authority:
            note.append('Възможен вътрешен превод в детска градина № 31.')
    elif who=='КДХ РАЙОН ЛЮЛИН':
        result['company']=who
        note.append('Получателят е посочен като КДХ район Люлин. Възможен вътрешен превод.')
    elif (re.search(r'\b(Е?ООД|Е?АД|ДЗЗД|СД|КООПЕРАЦИЯ|ЧИТАЛИЩЕ|КУЛТУРЕН ЦЕНТЪР|ФОНДАЦИЯ|ДГ|СУ|УЧИЛИЩЕ)\b',who)
        and not re.search(r'ЕТ |ФИЗИЧЕСКО|\d{8}',who)):
        if scope=='school' and re.search(r'\b(ДГ|СУ|ОУ|УЧИЛИЩЕ)\b',who):
            number=re.search(r'\d+',authority)
            if number and re.search(r'\b'+number[0]+r'\b',who):
                note.append('Номерът на институцията съвпада при наредителя и получателя. Възможен вътрешен превод.')
        result['company']=who
    elif result['id'] in {'p-262-101028','p-263-77384'}:
        # Preserve these two verified public organisation prefixes only.
        assert who==DISTRICT_DETAILS[result['id']][0]
        result.update(company=who+'…',partialName=True)
        note.append('В СЕБРА името на организацията е прекъснато. Не са установени пълното име и ЕИК.')
    else:note.append('Името на получателя е скрито или правната му форма не е установена.')
    # Only printed invoice numbers immediately followed by a validated
    # date, for named legal entities. Do not recover masked or split digits.
    if ('company' in result and not result.get('partialName') and invoice_number
        and re.fullmatch(r'\d{1,10}|\d{1,3}-\d{1,6}',invoice_number)
        and not re.search(r'ЕГН|ЕИК|БУЛСТАТ|ФИЗИЧЕСКО|ТЕЛЕФОН|АДРЕС|ЛНЧ|BG\d{2}[A-Z]{4}',full.upper())
        and not re.fullmatch(r'0[89]\d{8}',invoice_number)):
        result['invoice']=invoice_number
        note.append(f'Посочена фактура № {invoice_number}.')
    obj=re.search(r'(?<!\d)([1-9]\d{0,2})(?:-?(?:ТО|МО|ТА|О))?\s*(СУ|ОУ|ДГ|СОУ)\b',full.upper())
    if obj and scope=='district' and ('РЛН' not in reason or obj[0]=='56 СУ'):result['title']+=f' · {obj[1]} {obj[2]}'
    if category=='Други плащания' and not result.get('url'):note.append('Не е установена достатъчно конкретна дейност.')
    if note:result['note']=' '.join(note)
    return result

def extract(work,q):
    path,link=acquire(work,q)
    data=path.read_bytes()
    source=dict(id=f'p-{q}',title=f'СЕБРА · индивидуални плащания · {q[-1]} тримесечие 20{q[:2]} г.',
        org='Министерство на иновациите и дигиталната трансформация',
        url=BASE+'data/resourceView/'+RESOURCES[q],download=link,date=PUBLISHED.get(q),
        accessed=date.fromtimestamp(path.stat().st_mtime).isoformat(),
        currency='BGN' if q.startswith('25') else 'EUR',sha256=hashlib.sha256(data).hexdigest())
    if path.suffix=='.zip':
        with zipfile.ZipFile(path) as z:
            fn,=z.namelist()
            data=z.read(fn)
    reader=csv.DictReader(io.TextIOWrapper(io.BytesIO(data),encoding='utf-8-sig',newline=''))
    rows=[]
    seen=set()
    for i,r in enumerate(reader,2):
        item=payment(q,i,r)
        if item:
            floor=Decimal('5000') if q.startswith('25') else Decimal('2556.46')
            if Decimal(str(item.get('paid',item.get('received'))))<floor:raise ValueError((q,i,'Unexpected publication threshold'))
            record=tuple(r.values())
            if record in seen: raise ValueError(f'Проверете еднаквите записи в {q}, ред {i}')
            seen.add(record)
            rows.append(item)
    expected={f'20{q[:2]}-{month:02d}' for month in range(3*int(q[-1])-2,3*int(q[-1])+1)}
    if not rows or i!=RECORD_COUNTS[q] or {r['date'][:7] for r in rows}!=expected:
        raise ValueError(f'Incomplete or changed quarter {q}. Review source before updating.')
    print(q,i,len(rows),Counter(row['scope'] for row in rows))
    return source, rows

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('private_directory',type=Path)
    parser.add_argument('quarters',nargs='*')
    args=parser.parse_args()
    work=args.private_directory.resolve()
    if work.is_relative_to(ROOT.parents[1]):raise ValueError('Use a directory outside the repository')
    work.mkdir(parents=True,exist_ok=True)
    target=ROOT/'data/payments.json'
    obj=json.loads(target.read_text()) if target.exists() else dict(rows=[],sources=[])
    for q in args.quarters or RESOURCES:
        source,rows=extract(work,q)
        obj['sources']=[s for s in obj['sources'] if s['id']!=source['id']]+[source]
        obj['rows']=[r for r in obj['rows'] if r['source']!=source['id']]+rows
    obj['sources'].sort(key=lambda s:s['id'])
    obj['rows'].sort(key=lambda r:(r['date'],r['id']))
    assert len({r['id'] for r in obj['rows']})==len(obj['rows'])
    obj['notes']=[
      'Проверени са '+', '.join(s['title'].split(' · ')[-1] for s in obj['sources']).rstrip('.')+'. Извън тях сумите са неизвестни.',
      'Порталът за отворени данни посочва кодове 10–90 и праг 5 000 лв. Най-малката сума във файловете за 2026 г. е 2 556,46 евро. Липсват малките плащания и ведомостите за заплати. Използвана е датата на сетълмент.',
      'Код 4221002120 е районната администрация. Училищата, градините, яслите и комплексът за детско хранене са отделни наредители. При скрит код в група 422 се използват видът и номерът на институцията. За Столична община са включени само изрично обозначени преводи за Люлин. Изключени са общи преводи за няколко района без разбивка, например запис 100100 от второто тримесечие на 2026 г.',
      'За отклонението на метрото са сверени идентификаторите на 41 имота с обявлението на Столична община и плана по Решение № 539 от 29.06.2023 г. Включени са преводи с вид 50 от централното управление. При 12 от тях получател е самата община. За да избегнем двойно броене, отделяме от сбора движенията по сметка 1724, вид 88, от 2025 г. (III тримесечие, редове 84019, 84020 и 84022, IV тримесечие, ред 148897).',
      'Наредител 4225003130 е общинският център за временно настаняване „Свети Димитър“ в Люлин 4. Отделните преводи са на центъра. Те не се събират с разчетите по решенията на СОС за социалното общежитие.',
      'Входящите трансфери са с код 60 от АСП до СО район Люлин. Отделяме ги от изходящите плащания. Не приписваме на района средства само по сходно име на фирма или обслужваща дирекция.',
      'Категориите са по наредител и ключови думи от основанието. Един превод може да покрива няколко обекта. Сумите са брутни преводи, включително между институции. Получателите са по изписване. Във файловете няма отделно поле за ЕИК.',
      'Всеки запис се намира по поредния номер в CSV с включен заглавен ред. Сметки, свободен текст и лични данни не се препубликуват. Платените суми не се събират със стойности от договори и отчети.'
    ]
    target.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n')

if __name__=='__main__':main()
