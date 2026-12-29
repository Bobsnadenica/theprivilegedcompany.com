"""Offline release checks. Update control totals only after independent source comparison."""
import json,re
from pathlib import Path
from decimal import Decimal as D, ROUND_HALF_UP
from collections import Counter
from urllib.parse import urlparse
from datetime import date

root=Path(__file__).resolve().parents[1]
def read(name):
    return json.loads((root/'data'/f'{name}.json').read_text(),parse_float=D)
capital,report,contracts,payments=[read(k) for k in ('capital','report','contracts','payments')]
places,iso,inboxes=[read(k) for k in ('places','iso-lyulin','inboxes')]
eu,decisions,dossiers=[read(k) for k in ('eu','decisions','dossiers')]
evidence=read('evidence')
allrows=[]
sources={}
def url(s):
    u=urlparse(s)
    assert u.scheme=='https' and u.hostname and not u.username,s
for obj in (capital,report,contracts,payments,eu,decisions,dossiers,evidence,read('permits')):
    for s in obj['sources']:
        assert s['id'] not in sources
        sources[s['id']]=s
        assert s['title'] and s['org'] and date.fromisoformat(s['accessed'])
        if s['date']:assert date.fromisoformat(s['date'])<=date.fromisoformat(s['accessed'])
        url(s['url'])
        if s.get('sha256'):assert re.fullmatch('[a-f0-9]{64}',s['sha256'])
    allrows.extend(obj.get('rows',[]))
assert len(set(r['id'] for r in allrows))==len(allrows)
for r in allrows:
    assert r['source'] in sources and r['ref'] and r['year'] in (2025,2026) and r['title']
    assert r['authority'] and r['category'] and r['status']
    assert r['currency'] in ('BGN','EUR')
    if r.get('micro'): assert 1<=int(r['micro'])<=10
    for key in ('url','orderUrl'):
        if r.get(key):url(r[key])
    for key in ('plan','proposed','increase','decrease','received','agreed','reported','amended','paid','estimate','unitPrice','future','transfer','projectTotal'):
        if key in r:assert D(r[key])>=0 and D(r[key])*100==int(D(r[key])*100),r['id']
for item in read('directory'):
    assert all(item[k] for k in ('question','name','info','example','limit'))
    url(item['url'])
for pt in [*places['sites'].values(),*places['zones'],*[p for blocks in places['blocks'].values() for p in blocks]]:
    assert all(lo<=x<=hi for lo,x,hi in zip(places['bounds'][0],pt,places['bounds'][1]))
url(iso['source'])
assert 'OpenStreetMap' in iso['license'] and 'ODbL' in iso['license']
assert iso['origin']==[D('42.718'),D('23.254')] and date.fromisoformat(iso['timestamp'][:10])
for k,n,minlen in [('blocks',18452,9),('roads',11281,5),('ground',2158,7)]:
    assert len(iso[k])==n and all(len(p)>=minlen and len(p)%2==1 and all(type(v)==int for v in p) for p in iso[k])
assert len(iso['trees'])==2*10811 and all(type(v)==int for v in iso['trees'])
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
for y,count,gross,sub,total in [(2025,1129,'28663810.14',186,'11089839.97'),(2026,676,'10627424.60',97,'2174936.55')]:
    pp=[r for r in pay if r['year']==y and r['scope']!='income']
    assert all(r['currency']==('BGN' if y==2025 else 'EUR') and r['date'].startswith(str(y)) for r in pp)
    assert (len(pp),amount(pp,'paid'))==(count,D(gross))
    district=[r for r in pp if r['scope']=='district']
    assert (len(district),amount(district,'paid'))==(sub,D(total))
    social=[r for r in pp if r['scope']=='social']
    assert (len(social),amount(social,'paid'))=={2025:(40,D('551559.93')),2026:(32,D('213143.94'))}[y]
    other=[r for r in district if r['category']=='Други плащания']
    assert (len(other),amount(other,'paid'))=={2025:(18,D('978417.02')),2026:(8,D('432235.59'))}[y]
    print(y,Counter(r['scope'] for r in pp),total)
by_id={r['id']:r for r in allrows}
assert len(pay)==1831
assert sum('Дата на фактура в основанието' in r.get('note','') for r in pay)==739
fees=[r for r in pay if r['category']=='Такса за битови отпадъци']
assert len(fees)==9 and amount(fees,'paid')==D('54128.28')
assert all(r['scope']=='district' and r['currency']=='EUR' for r in fees)
road=next(x['reported'] for x in t['items'] if x['category']=='Улична мрежа')
assert road-by_id['r-target']['reported']-by_id['r-loan']['reported']==2086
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
for pno,cno,local,pdf,actual in [
    (145118,214956,45,48305088,'52618.34'),
    (145119,214953,44,48304836,'24276.00'),
    (145120,214949,43,48304512,'27646.69')
]:
    p,c=by_id[f'p-254-{pno}'],by_id[f'eu-c{cno}']
    assert p['order']==c['order']=='04060-2025-0004' and p['eik']==c['eik']=='000885099'
    assert p['contract']==f'№ {local} от 01.09.2025 г.' and c['date']=='2025-09-01'
    assert f'PDF {pdf}' in p['note'] and p['paid']==D(actual)
    gross=(c['agreed']*D('1.20')).quantize(D('.01'),rounding=ROUND_HALF_UP)
    assert p['paid']<gross if local==43 else p['paid']==gross

def institution_key(name):
    match=re.match(r'(\d+) (С|О)',name)
    if match:return ''.join(match.groups())
    return re.search(r'\d+',name)[0]+('Я' if 'ясла' in name else 'Д')
expected={institution_key(r['authority']) for r in pay if r['scope']=='school'}|{'КДХ','social'}
assert {institution_key(r['title']) for r in school}<=expected
assert {x['match'] for x in inboxes}==expected and len(inboxes)==len(expected)==35
assert {x['match'] for x in inboxes if x['email'] is None}=={'41Я','128Я','social'}
for x in inboxes:
    url(x['url'])
    assert x['name']
    if x['email'] is not None:assert re.fullmatch(r'[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]+',x['email'])

assert len(decisions['rows'])==40 and len(decisions['sources'])==18
assert all(not ('increase' in r and 'decrease' in r) for r in decisions['rows'])
assert amount([r for r in decisions['rows'] if r['id'].startswith('d-828-')],'increase')==305641
assert by_id['d-129-96']['year']==2025 and by_id['d-129-96']['increase']==22231
assert by_id['d-727']['increase']==by_id['d-952-parking']['decrease']==155000
changes=[r for r in decisions['rows'] if r['id'].startswith('d-952-')]
assert all(r['currency']=='EUR' and r['year']==2026 for r in changes)
assert sum(r.get('increase',0) for r in changes)==399477
assert sum(r.get('decrease',0) for r in changes)==320000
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
# A detailed bill, its summary and the contract describe the same goods.
# Reconcile them, never add them together as new payments.
bills=evidence['items']
assert len(bills)==20 and len(evidence['sources'])==6
assert {b['source'] for b in bills}=={s['id'] for s in evidence['sources']}
for b in bills:
    src=sources[b['source']]
    assert b['ids'] and b['title'] and b['note'] and b['ref'].startswith(src['ref']) and src['sha256']
    for k in b['ids']:assert 'C'+by_id[k]['contract']+' ' in b['ref']
    assert all(x['label'] and x['eur']>=0 and x['eur']*100==int(x['eur']*100) for x in b['lines'])
    if 'total' in b:
        # Unit prices, lines and totals have been converted separately.
        assert abs(amount(b['lines'],'eur')-b['total'])<=D('.005')*(1+len(b['lines']))
    else:
        assert b['ids']==['c-554972'] and [x['eur'] for x in b['lines']]==[D('5.40'),46310]
for k,n,value in [
    ('c-478421',374,'762505.57'),('c-317967-context',616,'3009437.25'),
    ('c-388081',62,'1431612.15'),('c-563218',70,'1998895.00'),('c-538788',2,'1145280')
]:
    overview,*parts=[b for b in bills if k in b['ids']]
    assert overview['total']==D(value)
    if parts:
        assert [x['total'] for x in parts]==[v['eur'] for v in overview['lines'][:-1]]
    assert sum(len(x['lines']) for x in parts or [overview])==n
assert all(pt[2].startswith(('w','n')) for pt in places['sites'].values())
for permit in read('permits')['sources']:
    assert all(k in by_id for k in permit['ids'])
    url(permit['secondary'])
    assert permit['secondary'].endswith(permit['url'].split('url=')[-1])
    if 'landmark' in permit:
        lat,lon,key,place,zone=permit['landmark']
        assert key.split('-')[1] in permit['ref'] and zone=='6'
        assert all(lo<x<hi for lo,x,hi in zip(places['bounds'][0],[lat,lon],places['bounds'][1]))
print('OK',len(allrows),'записа',len(sources),'източника')
