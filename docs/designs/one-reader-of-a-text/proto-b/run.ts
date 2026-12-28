import { viaHtml, today } from './dom.ts'
const five = { 'new line': 'one\ntwo', underline: 'a <u>b</u> c', 'star in word': 'no f*cking way, *no* f*cking', 'quote in list': '- > a', 'address in brackets': 'ask [me@example.com] now' }
for (const [k, t] of Object.entries(five)) { const v = viaHtml(t); console.log(k.padEnd(20), JSON.stringify(t), '| html-path:', JSON.stringify(v.out), '| today:', JSON.stringify(today(t))) }
