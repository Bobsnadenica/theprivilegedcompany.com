#!/usr/bin/env python3
"""Private, local editor. Polls have no path to publication. No third-party dependencies."""
import argparse
from contextlib import closing
from datetime import date, datetime, timezone
from hashlib import sha256
from html.parser import HTMLParser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import mimetypes
import os
from pathlib import Path
import re
import sqlite3
import sys
import urllib.error
import urllib.parse
import urllib.request
import urllib.robotparser

HOME = Path.home() / 'Library/Application Support/JudicialRadar'
SITE = Path(__file__).resolve().parents[2] / 'judicial-radar'
PUBLIC = ('index.html','app.js','style.css','model.js','courts.json','map.svg','mark.svg','court.svg')
FONTS = ('manrope-latin.woff2','manrope-cyrillic.woff2')
BASE = '/dev/judicial-radar/'
AGENT = 'JudicialRadarReview'
MAX = 2_000_000
# Add a reader only after inspecting a court's public format and terms.
LISTS = {'sofia-as':'18975','sliven-os':'4215','haskovo-os':'4495'}
STAGES = {'prior','hearing','order','reversal','annulment','allegation','charge','conviction','acquittal','dismissal','release','appeal'}
APPROVERS = ('editorial','bulgarian-law','gdpr')
def now():
    return datetime.now(timezone.utc).isoformat(timespec='seconds')

def check(ok,why):
    if not ok:
        raise ValueError(why)

def encoded(data):
    return json.dumps(data,ensure_ascii=False,sort_keys=True,indent=2).encode()+b'\n'

def digest(data):
    return sha256(encoded(data)).hexdigest()

def read(p):
    return json.loads(p.read_bytes())

def init():
    os.umask(0o077)
    for p in (HOME,HOME/'inbox',HOME/'history',HOME/'permissions'):
        p.mkdir(mode=0o700,parents=True,exist_ok=True)
        check(not p.is_symlink() and p.stat().st_uid==os.getuid() and not p.stat().st_mode & 0o077,'Private directory required')

def db():
    con=sqlite3.connect(HOME/'editor.sqlite')
    con.row_factory=sqlite3.Row
    con.executescript('''
    CREATE TABLE IF NOT EXISTS queue (
      id INTEGER PRIMARY KEY, created TEXT, kind TEXT, source TEXT,
      candidate TEXT, facts TEXT, fingerprint TEXT UNIQUE, state TEXT DEFAULT 'pending');
    CREATE TABLE IF NOT EXISTS log (
      id INTEGER PRIMARY KEY, item INTEGER, at TEXT, reviewer TEXT, decision TEXT, reason TEXT);
    CREATE TABLE IF NOT EXISTS runs (at TEXT, imported INTEGER, skipped INTEGER, failed INTEGER);
    CREATE TABLE IF NOT EXISTS seen (source TEXT PRIMARY KEY, hash TEXT, at TEXT);
    CREATE TABLE IF NOT EXISTS imports (fingerprint TEXT PRIMARY KEY, at TEXT);
    ''')
    return con

def valid_source(url):
    u=urllib.parse.urlsplit(url)
    return (u.scheme=='https' and re.fullmatch(r'(?:[a-z0-9-]+\.)?justice\.bg|(?:www\.)?prb\.bg',u.netloc)
            and not re.search(r'[\s\\<>"]',url))

def date_ok(d,month=False):
    return date.fromisoformat(d+'-01' if month and len(d)==7 else d) <= date.today()

def validate(d,courts):
    check(set(d)=={'schema','asOf','version','cases','judges','panels','charges','decisions','events','sources','reviews','history','corrections'},'Unknown entity')
    check(d['schema']==1 and date_ok(d['asOf']) and type(d['version'])==int and d['version']>0,'Version/date')
    idx={}
    fields={
      'judges':'id name court','cases':'id ref court opened heard status sources updated',
      'panels':'id court name members sources','sources':'id label note url accessed',
      'decisions':'id case date number kind panel previous measure bail terms reason risk prosecution defence sources grounds releasedOn',
      'charges':'id case summary stage source','reviews':'id case stage version checked scope',
      'events':'id case type date summary source link verified final',
      'history':'case version date note','corrections':'case version date note source'}
    for t,keys in fields.items():
        idx[t]={}
        for v in d[t]:
            check(set(v)==set(keys.split()),'Unexpected fields: '+t)
            if 'id' in v:
                check(re.fullmatch('[a-z0-9-]+',v['id']) and v['id'] not in idx[t],'ID: '+t)
                idx[t][v['id']]=v
            for k in ('date','accessed','heard','opened','verified','checked','updated','releasedOn'):
                if v.get(k):
                    check(date_ok(v[k],t=='events') and v[k]<=d['asOf'],'Impossible date: '+t)
    for s in d['sources']:
        check(valid_source(s['url']),'Only vetted official sources')
    for t in fields:
        for v in d[t]:
            if 'sources' in v:
                check(v['sources'] and set(v['sources'])<=set(idx['sources']),'Missing evidence')
            if 'case' in v:
                case=idx['cases'][v['case']]
                if 'source' in v:
                    check(v['source'] in case['sources'],'Evidence not linked')
            if 'court' in v:
                check(v['court'] in courts,'Missing court')
    for p in d['panels']:
        check(p['members'] and len({m['judge'] for m in p['members']})==len(p['members']),'Panel')
        for m in p['members']:
            check(set(m)=={'judge','roles'} and m['roles'] and set(m['roles'])<={'chair','member','reporter'}
                  and idx['judges'][m['judge']]['court']==p['court'],'Judge role/court')
    check(len({(c['court'],c['ref']) for c in d['cases']})==len(d['cases']),'Duplicate docket')
    check(len({(a['case'],a['date'],a['number'],a['kind']) for a in d['decisions']})==len(d['decisions']),'Duplicate act')
    for c in d['cases']:
        check(re.fullmatch(r'\d{1,8}/\d{4}',c['ref']) and c['opened']<=c['heard'],'Case reference')
        check(any(a['case']==c['id'] for a in d['decisions']),'Decision required')
        check(any(a['case']==c['id'] for a in d['history']),'Case history required')
        check(any(a['case']==c['id'] and a['version']==d['version'] for a in d['reviews']),'Review required')
    for a in d['decisions']:
        c=idx['cases'][a['case']]
        panel=idx['panels'][a['panel']]
        check(c['court']==panel['court'] and a['date']>=c['opened'] and a['number'],'Act details')
        check(set(a['sources']+panel['sources'])<=set(c['sources']),'Unlinked act evidence')
        check(not (a['reason'] or a['risk']) or a['grounds'] in a['sources'],'Grounds required')
        check(a['measure'] in ('house','bail','other','unknown','custody') and a['previous'] in ('house','custody','bail','other','unknown'),'Measure')
        b=a['bail']
        check(b is None or (a['measure']=='bail' and set(b)=={'amount','currency'} and type(b['amount'])==int and b['amount']>0 and b['currency'] in ('BGN','EUR')),'Bail')
        check(not a['releasedOn'] or a['date']<=a['releasedOn'],'Release date')
    for a in d['charges']:
        check(a['stage']=='accusation','Charge label')
    for e in d['events']:
        check(e['type'] in STAGES and e['link'] in ('same_record','explicit_court_reference'),'Unverified linkage')
        check(e['final'] is (e['type'] in ('conviction','acquittal','dismissal')),'Final outcome requires confirmed finality')
        check(e['date']<=e['verified'],'Unverified date')
        if e['type']!='prior':
            check(e['date']>=min(a['date'] for a in d['decisions'] if a['case']==e['case']),'Event before decision')
    check(not re.search(r'\b\d{10}\b|[\w.]+@[\w.]+|\+359|(?:ЕГН|ЛНЧ|ж\.к\.|ул\.|бул\.)\s',encoded(d).decode(),re.I),'Possible personal content')
    return d

def snapshot():
    data=validate(read(HOME/'register.json'),{c['id'] for c in read(SITE/'courts.json')})
    key=digest(data)
    destination=HOME/'history'/f'{data["version"]}-{key}.json'
    if not destination.exists():
        destination.write_bytes(encoded(data))
    return data,key

def export():
    d,key=snapshot()
    # Full-release gate. Any change to the data invalidates all three attestations.
    check(len(d['cases']) and all(a['stage']=='approved' for a in d['reviews'] if a['version']==d['version']),'Unreviewed records')
    check(not any(a['measure']=='unknown' for a in d['decisions']),'Unconfirmed decision')
    attestations=[]
    for role in APPROVERS:
        f=HOME/'permissions'/(key+'.'+role+'.json')
        check(f.is_file() and not f.is_symlink(),'Missing '+role+' sign-off')
        a=read(f)
        check(a.get('sha256')==key and a.get('scope')=='anonymized-no-person-linkage'
              and a.get('role')==role and a.get('approved') is True and a.get('reference')
              and a.get('reviewer') and date_ok(a['date']) and a['date']>=d['asOf'],'Invalid sign-off')
        attestations.append(a['reviewer'])
    check(len(set(attestations))>=2,'Independent sign-off required')
    dest=HOME/'history'/(key+'.public.json')
    dest.write_bytes(encoded(dict(**{k:v for k,v in d.items() if k!='reviews'},
                                  reviews=[r for r in d['reviews'] if r['version']==d['version']])))
    print(dest)

class Listing(HTMLParser):
    """Keep only procedural columns. Never store names, party columns, pleadings or free text."""
    def __init__(self):
        super().__init__()
        self.rows=[]
        self.row=None
        self.cell=False
    def handle_starttag(self,tag,attrs):
        if tag=='tr' and 'table-data' in dict(attrs).get('class','').split():
            self.row=[]
        if self.row is None:
            return
        if tag=='td':
            self.row.append('')
            self.cell=True
        if tag=='a' and len(self.row) in (9,10):
            href=dict(attrs).get('href','')
            if re.fullmatch(r'https://ecase\.justice\.bg/act/getactpublicfile\?guid=[0-9a-f-]{36}',href,re.I):
                self.row[-1]=href
    def handle_data(self,value):
        if self.cell and len(self.row) in (2,3,7,8):
            self.row[-1]+=value
    def handle_endtag(self,tag):
        if tag=='td':
            self.cell=False
        if tag=='tr' and self.row is not None:
            self.rows.append([' '.join(t.split()) for t in self.row])
            self.row=None
            self.cell=False

def acts(body,ref):
    p=Listing()
    p.feed(body)
    p.close()
    check(p.rows,'Missing rows or protected page')
    result=[]
    for row in p.rows:
        check(len(row)==10,'Unrecognized court layout')
        if row[1].casefold()!='въззивно частно наказателно дело' or row[2].replace(' ','')!=ref:
            continue
        check(row[6] in ('Определение','Протокол','Протоколно определение','Решение','Разпореждане','Присъда'),'Unrecognized act')
        day=datetime.strptime(row[7],'%d.%m.%Y').date().isoformat()
        result.append(dict(date=day,kind=row[6],document=row[8] or None,reasons=row[9] or None))
    check(result,'No matching criminal record')
    return result

def listing_url(court,ref):
    n,y=ref.split('/')
    check(court in LISTS and re.fullmatch(r'\d{1,8}/\d{4}',ref),'Unapproved query')
    return f'https://{court}.justice.bg/bg/{LISTS[court]}?casenumber={n}&caseyear={y}'

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):
        return None

def fetch(url,types):
    request=urllib.request.Request(url,headers={'User-Agent':AGENT+'/1.0 (+https://www.theprivilegedcompany.com/contact)'})
    with urllib.request.build_opener(NoRedirect).open(request,timeout=12) as res:
        check(res.status==200 and res.geturl()==url and res.headers.get_content_type() in types,'Invalid response')
        body=res.read(MAX+1)
        check(len(body)<=MAX,'Response too large')
        return body.decode('utf-8-sig')

def remote(url,permission):
    check(permission.get('url')==url and permission.get('approved') is True
          and permission.get('reference') and date.fromisoformat(permission['expires'])>=date.today(),'No permission')
    rules=urllib.robotparser.RobotFileParser()
    robots=url.split('/bg/')[0]+'/robots.txt'
    try:
        lines=fetch(robots,('text/plain',)).splitlines()
        check(any(l.strip().lower().startswith('user-agent:') for l in lines),'No robot policy')
        rules.parse(lines)
        check(rules.can_fetch(AGENT,url) and not rules.crawl_delay(AGENT) and not rules.request_rate(AGENT),'Restricted')
    except urllib.error.HTTPError as response:
        response.close()
        if response.code!=404 or permission.get('explicitWithoutRobots') is not True:
            raise
    return fetch(url,('text/html',))

def ingest(con,court,ref,body,cases):
    url=listing_url(court,ref)
    rows=acts(body,ref)
    candidate=next((c['id'] for c in cases if (c['court'],c['ref'])==(court,ref)),None)
    prev=con.execute('SELECT hash FROM seen WHERE source=?',(url,)).fetchone()
    count=0
    for row in rows:
        kind='new_act' if prev else 'baseline' if candidate else 'new_case'
        key=digest([url,row])
        count+=con.execute('INSERT OR IGNORE INTO queue(created,kind,source,candidate,facts,fingerprint) VALUES(?,?,?,?,?,?)',
                           (now(),kind,url,candidate,json.dumps(row,ensure_ascii=False),key)).rowcount
    current=digest(sorted(digest(row) for row in rows))
    if prev and current!=prev['hash'] and not count:
        # A disappearance or a reversion never silently edits a published decision.
        count+=con.execute('INSERT INTO queue(created,kind,source,candidate,facts,fingerprint) VALUES(?,?,?,?,?,?)',
                           (now(),'listing_changed',url,candidate,'{}',digest([url,current,prev['hash'],now()]))).rowcount
    con.execute('INSERT OR REPLACE INTO seen VALUES(?,?,?)',(url,current,now()))
    return count

def poll():
    cases=read(HOME/'register.json')['cases']
    with closing(db()) as con:
        return process_inputs(con,cases)

def process_inputs(con,cases):
    count=skipped=failed=0
    tasks=[]
    for f in sorted((HOME/'inbox').glob('*.html')):
        match=re.fullmatch(r'([a-z-]+)_(\d{1,8})_(\d{4})\.html',f.name)
        if not match or f.is_symlink() or f.stat().st_size>MAX:
            failed+=1
            continue
        court,n,y=match.groups()
        tasks.append((court,n+'/'+y,f))
    for c in cases:
        f=HOME/'permissions'/(c['id']+'.fetch.json')
        if f.is_file() and not f.is_symlink():
            tasks.append((c['court'],c['ref'],None))
        else:
            skipped+=1
    used=set()
    for court,ref,file in tasks:
        try:
            url=listing_url(court,ref)
            if file:
                body=file.read_text(encoding='utf-8-sig')
                checksum=digest([url,body])
                if con.execute('SELECT 1 FROM imports WHERE fingerprint=?',(checksum,)).fetchone():
                    continue
            else:
                if court in used:
                    skipped+=1
                    continue
                used.add(court)
                cid=next(c['id'] for c in cases if (c['court'],c['ref'])==(court,ref))
                body=remote(url,read(HOME/'permissions'/(cid+'.fetch.json')))
            with con:
                count+=ingest(con,court,ref,body,cases)
                if file:
                    con.execute('INSERT INTO imports VALUES(?,?)',(checksum,now()))
        except (ValueError,KeyError,OSError,TimeoutError,TypeError):
            failed+=1
    with con:
        con.execute('INSERT INTO runs VALUES(?,?,?,?)',(now(),count,skipped,failed))
    print(f'Queued {count}, remote checks skipped {skipped}, errors {failed}')
    return 1 if failed else 0


def review(item,decision,reviewer,reason):
    check(type(item)==int and decision in ('investigate','duplicate','dismiss'),'Unknown action')
    check(re.fullmatch(r'[\w-]{2,36}',reviewer) and 2<=len(reason.strip())<=200,'Reviewer and audit reason required')
    with closing(db()) as con, con:
        check(con.execute("UPDATE queue SET state=? WHERE id=? AND state='pending'",(decision,item)).rowcount==1,'Not pending')
        con.execute('INSERT INTO log(item,at,reviewer,decision,reason) VALUES(?,?,?,?,?)',(item,now(),reviewer,decision,reason))

def inbox():
    with closing(db()) as con:
        rows=con.execute("""SELECT q.id,q.created,q.kind,q.source,q.candidate,q.facts,q.state,l.at,l.decision
          FROM queue q LEFT JOIN log l ON q.id=l.item ORDER BY (q.state='pending') DESC,q.id DESC""")
        run=con.execute('SELECT * FROM runs ORDER BY rowid DESC LIMIT 1').fetchone()
        return {'items':[{**dict(r),'facts':json.loads(r['facts'])} for r in rows],'run':dict(run) if run else None}

class Preview(BaseHTTPRequestHandler):
    def log_message(self,*args):
        pass
    def do_POST(self):
        authority=f'127.0.0.1:{self.server.server_port}'
        if not (self.path==BASE+'review' and self.headers.get('Host')==authority
                and self.headers.get('Origin')=='http://'+authority
                and self.headers.get('X-Radar-Review')=='1'
                and self.headers.get('Content-Type')=='application/json'):
            return self.send_error(403)
        try:
            length=int(self.headers.get('Content-Length','0'))
            check(0<length<2048,'Invalid input')
            review(**json.loads(self.rfile.read(length)))
        except (ValueError,TypeError,AttributeError,sqlite3.Error):
            return self.send_error(409)
        self.send_response(204)
        self.end_headers()
    def do_GET(self):
        if self.headers.get('Host')!=f'127.0.0.1:{self.server.server_port}' or self.headers.get('Sec-Fetch-Site')=='cross-site' and self.headers.get('Sec-Fetch-Dest')!='document':
            return self.send_error(403)
        target=urllib.parse.urlsplit(self.path).path
        if target in ('/',BASE[:-1]):
            self.send_response(302)
            self.send_header('Location',BASE)
            self.end_headers()
            return
        if target.startswith(BASE) and (target[len(BASE):] or 'index.html') in PUBLIC:
            file=SITE/(target[len(BASE):] or 'index.html')
        elif target.startswith('/assets/fonts/') and target[14:] in FONTS:
            file=SITE.parents[1]/'assets/fonts'/target[14:]
        elif target in (BASE+'register.json',BASE+'queue.json'):
            if self.headers.get('Sec-Fetch-Site','same-origin')!='same-origin':
                return self.send_error(403)
            file=None
        else:
            return self.send_error(404)
        try:
            if file:
                body=file.read_bytes()
                if file.name=='index.html':
                    body=body.replace(b'data-edition="overview"',b'data-edition="review"')
                mime=mimetypes.guess_type(file)[0] or 'application/octet-stream'
            elif target==BASE+'queue.json':
                body=encoded(inbox())
                mime='application/json'
            else:
                d,_=snapshot()
                body=encoded(dict(**d,preview=True,leads=read(HOME/'leads.json')))
                mime='application/json'
        except (ValueError,TypeError,OSError,KeyError):
            return self.send_error(503)
        self.send_response(200)
        for key,val in {'Content-Type':mime,'Content-Length':len(body),'Cache-Control':'no-store',
                        'Referrer-Policy':'no-referrer','Cross-Origin-Resource-Policy':'same-origin',
                        'Content-Security-Policy':"frame-ancestors 'none'","X-Robots-Tag":"noindex, nofollow",
                        'X-Content-Type-Options':'nosniff'}.items():
            self.send_header(key,str(val))
        self.end_headers()
        self.wfile.write(body)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    cmd=parser.add_subparsers(dest='cmd',required=True)
    for name in ('snapshot','export','poll','queue'):
        cmd.add_parser(name)
    cmd.add_parser('preview').add_argument('--port',type=int,default=5528)
    r=cmd.add_parser('review')
    r.add_argument('id',type=int)
    r.add_argument('decision',choices=['investigate','dismiss','duplicate'])
    r.add_argument('--reviewer',required=True)
    r.add_argument('--reason',required=True)
    a=parser.parse_args()
    init()
    if a.cmd=='snapshot':
        print(snapshot()[1])
    elif a.cmd=='preview':
        snapshot()
        print('Local review at http://127.0.0.1:'+str(a.port)+BASE,flush=True)
        ThreadingHTTPServer(('127.0.0.1',a.port),Preview).serve_forever()
    elif a.cmd=='export':
        export()
    elif a.cmd=='poll':
        return poll()
    elif a.cmd=='review':
        review(a.id,a.decision,a.reviewer,a.reason)
    elif a.cmd=='queue':
        with closing(db()) as conn:
            for row in conn.execute("SELECT id,created,kind,source,candidate,facts FROM queue WHERE state='pending' ORDER BY id"):
                print(*row)
            for row in conn.execute("SELECT * FROM runs ORDER BY rowid DESC LIMIT 1"):
                print('Last run',*row)

if __name__=='__main__':
    try:
        sys.exit(main())
    except (ValueError,KeyError,TypeError,OSError) as exc:
        sys.exit('Radar: '+(str(exc) if type(exc)==ValueError else type(exc).__name__))
