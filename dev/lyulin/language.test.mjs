import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {languageFor,latin} from './language.js'
import {english,translate} from './english.js'
import {tours} from './fieldwork.js'

test('Explicit languages override saved choices. New players start in Bulgarian.',()=>{
 assert.equal(languageFor('',null),'bg')
 assert.equal(languageFor('', 'en'),'en')
 assert.equal(languageFor('?src=check&lang=bg&place=block-815','en'),'bg')
 assert.equal(languageFor('?lang=en&records=1','bg'),'en')
 assert.equal(languageFor('?lang=unknown','en'),'en')
 assert.equal(latin('Борис Живков'),'Boris Zhivkov')
 assert.equal(latin('Ясен Юлиян Стоян Люлин Синьо'),'Yasen Yuliyan Stoyan Lyulin Sinyo')
 assert.equal(latin('Й Щ Ъ Ь Ю Я'),'Y Sht A Y Yu Ya')
})

test('All eight investigations and every archived contract or permit have English labels',()=>{
 assert.equal(tours.length,8)
 const file=JSON.parse(readFileSync(new URL('./records.json',import.meta.url)))
 for(const task of tours)for(const key of ['name','topic','lead','prompt','hint']){
  assert.ok(task[key]&&english[task[key]],task[key])
 }
 for(const item of [...file.deals,...file.documents])assert.ok(english[item.title],item.title)
})

test('HUD substitutions preserve identifiers, amount precision and document references',()=>{
 assert.equal(translate('Мисия 3/8 · Люлин градина  ›'),'Mission 3/8 · Lyulin Garden ›')
 assert.equal(translate('До кръга · 138 м'),'To marker · 138 m')
 assert.equal(translate('Договор C109553'),'Contract C109553')
 assert.equal(translate('  1 185 611,38 €  '),'  1 185 611,38 €  ')
 assert.equal(translate('Платено'),'Paid')
 assert.equal(translate('Договорено'),'Agreed')
 assert.equal(translate('Топлофикация София ЕАД'),'Топлофикация София ЕАД')
 assert.equal(translate('https://example.test/record#C109553'),'https://example.test/record#C109553')
})
