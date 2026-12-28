import { today } from './dom.ts'
for (const t of ['* a\n* b', 'Hi @dent and /review #proposal', '![p](attachment:9)', 'one\ntwo', 'no f*cking way, *no* f*cking']) console.log(JSON.stringify(t), '->', JSON.stringify(today(t)))
