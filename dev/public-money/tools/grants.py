"""Reproduce the reviewed grant snapshot, with no transfer inference.
python3 tools/grants.py /path/to/empty-or-cached-directory
"""
from datetime import datetime
from decimal import Decimal
from pathlib import Path
from urllib.request import urlopen
import json
import re
import sys
from bs4 import BeautifulSoup
from eu import DATA, auth, schools

STEM={27:16131,33:19432,37:19005,40:20240,56:19767,77:16674,
      79:15900,90:20403,96:18365,97:20394,103:20063,137:20276}
CHECKED='2026-12-29'
ORG='OPData · данни от ИСУН, вторичен източник'
def date(value):
    return datetime.strptime(value,'%d/%m/%Y').date().isoformat()
def amount(text):
    return float(Decimal(text.replace(' ','').replace(',','.')))
def text(node):
    return ' '.join(' '.join(node.stripped_strings).split())

def extract(cache,index,number,title):
    path=cache/f'f{index}'
    url=f'https://opdata.eu/evropeyski-proekti/{index}'
    if not path.exists():
        path.write_bytes(urlopen(url,timeout=45).read())
    soup=BeautifulSoup(path.read_bytes(),'html.parser')
    blocks={text(t.h2):t for t in soup.select('.content-card') if t.h2}
    expected=auth[number] if number else '0006963270652'
    assert f'ЕИК {expected} ' in text(blocks['Бенефициент'])+' '
    info=text(blocks['Основна информация'])
    code,fund,start,end=re.search(r'Регистрационен номер (\S+) Източник на финансиране (\S+) Начало (\S+) Край (\S+)',info).groups()
    finance=text(blocks['Финансиране'])
    total=amount(re.search(r'Обща стойност ([\d ,]+) EUR',finance)[1])
    paid=re.search(r'Реално изплатено ([\d ,]+) EUR',finance)
    assert paid or 'Реално изплатено Не е посочена' in finance
    ref=code+' · Основна информация, Финансиране и Бенефициент'
    source=dict(id=f'grant-{index}',org=ORG,title=title,date=None,
                accessed=CHECKED,url=url,ref=ref)
    record=dict(source=source['id'],ref=ref,projectId=code,projectTotal=total,
                funding=fund,start=date(start),end=date(end))
    if paid:
        record['grantPaid']=amount(paid[1])
    # Project subcontracts carry inconsistent currency labels in this secondary
    # feed. Retain the identifiers/dates only. Prices come from signed records.
    deals=[]
    if 'Договори по проекта' in blocks:
        for line in blocks['Договори по проекта'].select('tbody tr'):
            cells=line.select('td')
            if not cells or not cells[0].strong:
                continue
            num=text(cells[0].strong)
            assert num.startswith(code)
            signed=text(cells[1])
            deals.append(dict(code=num,date=date(signed) if '/' in signed else None))
    if deals:
        record['grantContracts']=deals
    return source,record

def build(cache):
    cache.mkdir(parents=True,exist_ok=True)
    records=[]; sources=[]; extra=[]
    for number,index in [*STEM.items(),(33,8593),(40,1401849)]:
        is_stem=STEM[number]==index
        name=str(number)+(' ОУ' if number in (33,77,103) else ' СУ')
        title=name+' · '+('STEM център' if is_stem else ('Училище без насилие' if number==33 else 'На езика на уважението'))
        source,r=extract(cache,index,number,title)
        sources.append(source)
        assert r['projectId'].startswith('BG-RRP-1.015-')==is_stem
        micro,address=schools[number]
        r.update(id=('stem-' if is_stem else 'training-')+str(number),
                 year=min(2026,int(r['end'][:4])),title=title,authority=name,
                 schoolEik=auth[number],address=name+' · '+address,scope='schoolGrant',
                 category='Училища',currency='EUR',status='Финансиране за целия проект',
                 note='Годината в регистъра е последната от разглеждания период, в която попада проектът. Финансирането е за целия срок. Изплатеното по проекта не е сбор от преводите на училището към изпълнители.',
                 exclude=True)
        if micro:
            r['micro']=micro
        records.append(r)
    for index,key,title in [(10046,'eu-p-meal','Топъл обяд · финансиране'),
                            (21275,'eu-p-3001','Бл. 408 · предишна регистрация'),
                            (21276,'eu-p-3032','Бл. 134 · предишна регистрация')]:
        source,r=extract(cache,index,0,title)
        sources.append(source)
        if index!=10046:
            assert r['projectId'].startswith('BG-RRP-4.023-') and r['projectTotal']==0
            assert 'Прекратен' in text(BeautifulSoup((cache/f'f{index}').read_bytes(),'html.parser').h1.find_next())
        extra.append(dict(id=key,**r))
    return dict(sources=sources,rows=records,context=extra)

if __name__=='__main__':
    out=build(Path(sys.argv[1]))
    (DATA/'grants.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
