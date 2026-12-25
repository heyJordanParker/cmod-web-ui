/** The most a page can store, in characters. The browser's own store holds 5 million, for this app and every page in it. */
const holds = 200_000

/** The page's `localStorage`, which its sandbox refuses it, as a script for the page. It starts with what the page stored before, written as JSON, and tells the app all it holds after each change. */
export const pageStore = (stored: string): string => `(()=>{
let items=new Map(Object.entries(${stored.replaceAll('<', '\\u003c')}));
const keep=(next)=>{
const all=Object.fromEntries(next);
if(JSON.stringify(all).length>${holds})throw new DOMException('A page can store ${holds} characters.','QuotaExceededError');
items=next;
parent.postMessage({type:'artifact.stored',items:all},'*')};
const store={
getItem:(key)=>items.get(String(key))??null,
setItem:(key,value)=>keep(new Map(items).set(String(key),String(value))),
removeItem:(key)=>keep(new Map([...items].filter(([each])=>each!==String(key)))),
clear:()=>keep(new Map()),
key:(index)=>[...items.keys()][index]??null,
get length(){return items.size}};
Object.defineProperty(window,'localStorage',{value:new Proxy(store,{
get:(_,key)=>key in store?store[key]:items.get(key),
set:(_,key,value)=>(store.setItem(key,value),true),
has:(_,key)=>key in store||items.has(key),
deleteProperty:(_,key)=>(store.removeItem(key),true)})})})()`
