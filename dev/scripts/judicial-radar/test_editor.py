from datetime import date
import io
from contextlib import redirect_stdout
import json
from pathlib import Path
import tempfile
import threading
import unittest
from unittest.mock import patch
import urllib.error
import editor as e


def row(day='02.01.2020', ref='1 / 2020', kind='Протоколно определение', file=''):
    return '<tr class="table-data">'+''.join(f'<td>{x}</td>' for x in (
        '1','Въззивно частно наказателно дело',ref,'PRIVATE A','PRIVATE B','NAME',kind,day,file,''))+'</tr>'


def fixture():
    day='2020-01-02'
    return dict(schema=1,version=1,asOf=day,
        cases=[dict(id='case',ref='1/2020',court='sofia-as',opened=day,heard=day,status='test',sources=['src'],updated=day)],
        decisions=[dict(id='act',case='case',date=day,number='1',kind='test',panel='p',previous='custody',measure='house',
                        bail=None,terms=None,reason='test',risk=None,prosecution=None,defence=None,sources=['src'],grounds='src',releasedOn=None)],
        events=[],corrections=[],charges=[],history=[dict(case='case',version=1,date=day,note='test')],
        judges=[dict(id='j',name='test',court='sofia-as')],
        panels=[dict(id='p',court='sofia-as',name='test',members=[dict(judge='j',roles=['reporter'])],sources=['src'])],
        reviews=[dict(id='r',case='case',version=1,scope='test',checked=day,stage='pending')],
        sources=[dict(id='src',label='test',note='test',url='https://ecase.justice.bg/',accessed=day)])


class ReviewTest(unittest.TestCase):
    def setUp(self):
        temp=tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        home=patch.object(e,'HOME',Path(temp.name))
        home.start()
        self.addCleanup(home.stop)
        e.init()
        self.d=fixture()
        self.f=e.HOME/'register.json'
        self.save()
        self.con=e.db()
        self.addCleanup(self.con.close)
    def save(self):
        self.f.write_bytes(e.encoded(self.d))
    def validate(self):
        e.validate(self.d,{'sofia-as'})
    def test_extract_strips_parties_and_ignores_similar_refs(self):
        body=row()+row(ref='11/2020')+row().replace('наказателно','гражданско')
        self.assertEqual(e.acts(body,'1/2020'),[dict(date='2020-01-02',kind='Протоколно определение',document=None,reasons=None)])
    def test_reject_interstitial_or_schema_change(self):
        for body in ('<html>Captcha</html>',row().replace('<td>PRIVATE A</td>',''),row(kind='unknown'),row(ref='10/2020')):
            with self.assertRaises(ValueError):e.acts(body,'1/2020')
    def test_queue_repeat_new_act_retraction(self):
        def add(body):
            return e.ingest(self.con,'sofia-as','1/2020',body,self.d['cases'])
        with self.con:
            self.assertEqual(add(row()),1)
            self.assertEqual(add(row()),0)
            self.assertEqual(add(row()+row('05.01.2020')),1)
            self.assertEqual(add(row()),1)
        self.assertEqual([x[0] for x in self.con.execute('SELECT kind FROM queue ORDER BY id')],['baseline','new_act','listing_changed'])
        self.assertEqual(self.f.read_bytes(),e.encoded(self.d))
        self.assertNotIn('PRIVATE',' '.join(self.con.iterdump()))
    def test_review_never_publishes(self):
        with self.con:
            e.ingest(self.con,'sofia-as','1/2020',row(),[])
        e.review(1,'investigate','editor','test')
        self.assertEqual(self.con.execute('SELECT COUNT(*) FROM log').fetchone()[0],1)
        with self.assertRaises(ValueError):e.review(1,'duplicate','editor','test')
        self.assertEqual(self.f.read_bytes(),e.encoded(self.d))
        with self.assertRaises(ValueError):e.export()
    def test_preview_private_review_is_local_only(self):
        with self.con:
            e.ingest(self.con,'sofia-as','1/2020',row(),self.d['cases'])
        server=e.ThreadingHTTPServer(('127.0.0.1',0),e.Preview)
        task=threading.Thread(target=server.serve_forever,daemon=True)
        task.start()
        try:
            origin='http://127.0.0.1:'+str(server.server_port)
            url=origin+e.BASE+'review'
            request=e.urllib.request.Request(url,data=e.encoded(dict(item=1,decision='investigate',reviewer='test',reason='test')),
                headers={'Origin':'https://example.org','Content-Type':'application/json','X-Radar-Review':'1'})
            with self.assertRaises(urllib.error.HTTPError) as denial:
                e.urllib.request.urlopen(request)
            self.assertEqual(denial.exception.code,403)
            denial.exception.close()
            self.assertEqual(e.inbox()['items'][0]['state'],'pending')
            request.add_header('Origin',origin)
            with e.urllib.request.urlopen(request) as response:
                self.assertEqual(response.status,204)
            self.assertEqual(e.inbox()['items'][0]['state'],'investigate')
            self.assertEqual(self.f.read_bytes(),e.encoded(self.d))
        finally:
            server.shutdown()
            task.join()
            server.server_close()
    def test_permissions_required(self):
        with patch.object(e,'fetch') as call,redirect_stdout(io.StringIO()):
            self.assertEqual(e.poll(),0)
            call.assert_not_called()
            self.assertEqual(self.con.execute('SELECT skipped FROM runs').fetchone()[0],1)
    def test_offline_import_is_idempotent(self):
        path=e.HOME/'inbox/sofia-as_1_2020.html'
        path.write_text(row())
        with redirect_stdout(io.StringIO()):
            self.assertEqual(e.poll(),0)
            self.assertEqual(e.poll(),0)
        self.assertEqual(self.con.execute('SELECT COUNT(*) FROM queue').fetchone()[0],1)
    def test_permission_and_robots(self):
        url=e.listing_url('sofia-as','1/2020')
        permission=dict(url=url,approved=True,reference='test',expires=date.today().isoformat())
        with patch.object(e,'fetch',return_value='User-agent: *\nDisallow: /bg/') as call:
            with self.assertRaises(ValueError):e.remote(url,permission)
            self.assertEqual(call.call_count,1)
        with patch.object(e,'fetch',side_effect=['User-agent: *\nAllow: /',row()]):
            self.assertEqual(e.remote(url,permission),row())
        with patch.object(e,'fetch',side_effect=urllib.error.HTTPError(url,404,'',{},None)):
            with self.assertRaises(urllib.error.HTTPError):e.remote(url,permission)
        with patch.object(e,'fetch') as call:
            with self.assertRaises(ValueError):e.remote(url,dict(permission,expires='2020-01-01'))
            call.assert_not_called()
    def test_unverified_links_and_nonfinal_outcomes_block(self):
        self.d['events']=[dict(id='e',case='case',type='acquittal',summary='test',source='src',date='2020-01-02',
                               verified='2020-01-02',link='by_person',final=True)]
        with self.assertRaises(ValueError):self.validate()
        self.d['events'][0].update(link='same_record',final=False)
        with self.assertRaises(ValueError):self.validate()
        self.d['events'][0].update(final=True)
        self.validate()
    def test_ids_sources_and_placeholders(self):
        for url in ('http://ecase.justice.bg','https://justice.bg.example.com/','https://attacker@ecase.justice.bg/','javascript:alert(1)'):
            self.assertFalse(e.valid_source(url))
        for fields in [dict(egn='x'),dict(status='mail@example.org'),dict(sources=[])]:
            with self.assertRaises(ValueError):
                self.d=fixture()
                self.d['cases'][0].update(fields)
                self.validate()
    def test_hash_bound_release(self):
        self.d['reviews'][0]['stage']='approved'
        self.save()
        _,key=e.snapshot()
        for role in e.APPROVERS:
            with self.assertRaises(ValueError):e.export()
            (e.HOME/'permissions'/(key+'.'+role+'.json')).write_text(json.dumps(
                dict(sha256=key,role=role,approved=True,reference='test',scope='anonymized-no-person-linkage',date='2020-01-03',reviewer=role)))
        with redirect_stdout(io.StringIO()):e.export()
        self.assertNotIn('leads',e.read(e.HOME/'history'/(key+'.public.json')))
        self.d['cases'][0]['status']='changed'
        self.save()
        with self.assertRaises(ValueError):e.export()

if __name__=='__main__':
    unittest.main()
