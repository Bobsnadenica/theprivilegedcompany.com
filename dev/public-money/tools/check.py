"""Offline release checks. Update control totals only after independent source comparison."""
import json,re
from pathlib import Path
from decimal import Decimal as D
from collections import Counter
from urllib.parse import urlparse
from datetime import date

root=Path(__file__).resolve().parents[1]
def read(name):
    return json.loads((root/'data'/f'{name}.json').read_text(),parse_float=D)
capital,report,contracts,payments=[read(k) for k in ('capital','report','contracts','payments')]
places=read('places')
eu,decisions,dossiers=[read(k) for k in ('eu','decisions','dossiers')]
allrows=[]
sources={}
def url(s):
    u=urlparse(s)
    assert u.scheme=='https' and u.hostname and not u.username,s
for obj in (capital,report,contracts,payments,eu,decisions,dossiers):
    for s in obj['sources']:
        assert s['id'] not in sources
        sources[s['id']]=s
        assert s['title'] and s['org'] and date.fromisoformat(s['accessed'])
        if s['date']:assert date.fromisoformat(s['date'])<=date.fromisoformat(s['accessed'])
        url(s['url'])
    allrows.extend(obj.get('rows',[]))
assert len(set(r['id'] for r in allrows))==len(allrows)
for r in allrows:
    assert r['source'] in sources and r['ref'] and r['year'] in (2025,2026) and r['title']
    assert r['authority'] and r['category'] and r['status']
    assert r['currency'] in ('BGN','EUR')
    if r.get('micro'): assert 1<=int(r['micro'])<=10
    for key in ('url','orderUrl'):
        if r.get(key):url(r[key])
    for key in ('plan','proposed','received','agreed','reported','amended','paid','estimate','unitPrice','future','transfer','projectTotal'):
        if key in r:assert D(r[key])>=0 and D(r[key])*100==int(D(r[key])*100),r['id']
for item in read('directory'):
    assert all(item[k] for k in ('question','name','info','example','limit'))
    url(item['url'])
for pt in [*places['sites'].values(),*places['zones'],*[p for blocks in places['blocks'].values() for p in blocks]]:
    assert all(lo<=x<=hi for lo,x,hi in zip(places['bounds'][0],pt,places['bounds'][1]))
def amount(rr,k):return sum(r[k] for r in rr)
a=capital['rows']
assert (len(a),amount(a,'plan'),amount(a,'reported'))==(172,9142180,8139564)
assert capital['population']==100473
t=report['totals'][0]
assert amount(t['items'],'reported')==t['sum']==6739645
assert t['sum']-t['published']==D('88645.87')
assert len({r['projectId'] for r in report['rows'] if r.get('projectId')})==9
assert sum(r['plan'] for r in report['rows'] if r['year']==2026 and r.get('projectId') and 'plan' in r)==D('662378.63')
awards=[r for r in contracts['rows'] if not r['exclude'] and 'agreed' in r]
assert len(awards)==len(set(r['contract'] for r in awards))==15
assert all(r['vat']=='без ДДС' and r['authority']=='Район „Люлин“' for r in awards)
for r in awards:
    if 'amended' in r:
        assert sources[r['amendedSource']]['currency']==r['amendedCurrency']=='EUR'
        assert r['amendedDate']>=r['date']
        print(r['id'],round((r['amended']*D('1.95583')/r['agreed']-1)*100,2),'%')
for y,c,x in [(2025,'BGN','10744670.94'),(2025,'EUR','1022583.76'),(2026,'EUR','10198117.36')]:
    assert amount([r for r in awards if r['currency']==c and r['year']==y],'agreed')==D(x)
pay=payments['rows']
assert len({(r['source'],r['ref']) for r in pay})==len(pay)
assert len({r['date'][:7] for r in pay})==21
assert not re.search(r'BG\d{2}[A-Z]{4}\d{6}|CLIENT_RECEIVER|REASON[12]|(?:^|\D)\d{10}(?:\D|$)', ' '.join(r.get('company','')+' '+r['title'] for r in pay))
for y,count,gross,sub,total in [(2025,1089,'28112250.21',186,'11089839.97'),(2026,644,'10414280.66',97,'2174936.55')]:
    pp=[r for r in pay if r['year']==y and r['scope']!='income']
    assert all(r['currency']==('BGN' if y==2025 else 'EUR') and r['date'].startswith(str(y)) for r in pp)
    assert (len(pp),amount(pp,'paid'))==(count,D(gross))
    district=[r for r in pp if r['scope']=='district']
    assert (len(district),amount(district,'paid'))==(sub,D(total))
    print(y,Counter(r['scope'] for r in pp),total)
by_id={r['id']:r for r in allrows}
assert len(pay)==1759
for y,n,v in [(2025,16,'13713268.14'),(2026,10,'6607515.38')]:
    income=[r for r in pay if r['year']==y and r['scope']=='income']
    assert all('paid' not in r and r['currency']==('BGN' if y==2025 else 'EUR') for r in income)
    assert (len(income),amount(income,'received'))==(n,D(v))
assert sum(r.get('projectId')=='BG05SFPR003-1.001-0188' for r in pay)==5
assert sum('детска ясла № 41' in r['authority'] for r in pay)==24
school=[r for r in eu['rows'] if r['scope']=='school']
assert len(school)==len(set(r['contract'] for r in school))==131
assert len(set(r['order'] for r in school))==46 and len(set(r['authority'] for r in school))==11
assert len(set(r['projectId'] for r in eu['rows'] if r['scope']=='project'))==4
for year,currency,n,v in [(2025,'BGN',65,'3450798.37'),(2025,'EUR',1,'33576.03'),(2026,'EUR',64,'1459136.79')]:
    part=[r for r in school if r['year']==year and r['currency']==currency and 'agreed' in r]
    assert (len(part),amount(part,'agreed'))==(n,D(v))
assert all(r['exclude'] and 'paid' not in r for r in eu['rows']+decisions['rows'])
assert sum('amended' in r for r in school)==3
assert by_id['d-306-committee']['proposed']==by_id['d-306']['plan']
assert by_id['d-306-request']['estimate']-by_id['d-306']['plan']==429470
sites=[by_id[f'd-306-{i}'] for i in range(1,15)]
assert all(r['address'] and r['micro'] and 'plan' not in r for r in sites)
assert len(dossiers['links'])==len({r['id'] for r in dossiers['links']})==19
matched=[];conflicts=[]
for d in dossiers['links']:
    assert d['source'] in sources and d['id'] in by_id and d['ref'] and d['note']
    for k in d['payments']+d['conflicts']:
        entry=by_id[k]
        assert entry['scope']=='district' and 'paid' in entry
        assert (entry['contract']==d['local'])==(k in d['payments'])
    matched.extend(d['payments']);conflicts.extend(d['conflicts'])
assert len(set(matched))==len(matched)==3 and len(set(conflicts))==2
assert not set(matched).intersection(conflicts)
assert all(by_id[k]['category']=='Озеленяване' for k in matched)
assert by_id['p-253-80370']['category']=='Данъци'
assert sum(r.get('url')==sources['d-src-49']['url'] for r in pay)==4
assert sum(by_id[i]['paid'] for i in matched)==D('199674.08')
assert all(pt[2].startswith(('w','n')) for pt in places['sites'].values())
print('OK',len(allrows),'записа',len(sources),'източника')
