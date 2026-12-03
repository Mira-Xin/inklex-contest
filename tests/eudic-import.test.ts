import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createEudicClient,EudicError,normalizeEudicToken,parseEudicBooks,parseEudicWords,planEudicImport,type EudicWord} from '../src/lib/eudic-import';
import {normalizeData,type Data} from '../src/lib/types';
import {readEudicCredential,saveEudicCredential} from '../src/lib/eudic-credentials';
const book={id:'book-123',name:'我的生词本'};
const word=(value:string,extra:Partial<EudicWord>={}):EudicWord=>({word:value,phon:'/test/',exp:'释义',context:'例句',addedAt:'2026-12-03',...extra});
const empty=():Data=>normalizeData({entries:[],themes:[],workspace:{materials:[],activity:[]}});
const signal=()=>new AbortController().signal;
const page=(n:number,start=0)=>({data:Array.from({length:n},(_,i)=>({word:'word'+(i+start),exp:'释义',add_time:String(i+start)}))});
test('Eudic parser accepts documented fields and opaque book IDs; renders HTML as plain text',()=>{
 assert.equal(normalizeEudicToken(' NIS example-token '),'example-token');
 assert.throws(()=>normalizeEudicToken('bad\nheader'),EudicError);
 assert.deepEqual(parseEudicBooks({data:[{id:0,name:'默认'},{id:'book-123',name:'<b>学习</b>'}]}),[{id:'0',name:'默认'},{id:'book-123',name:'学习'}]);
 const [row]=parseEudicWords({data:[{word:'hello',exp:'<b>你好</b><br>问候 &amp; 招呼',context_line:'<script>bad()</script><b>Hello</b> &quot;there&quot;',star:5}]});
 assert.equal(row.exp,'你好\n问候 & 招呼');assert.equal(row.context,'Hello "there"');assert.equal(row.phon,'');
 assert.throws(()=>parseEudicWords({data:[{exp:'no word'}]}),EudicError);
 assert.throws(()=>parseEudicBooks({data:[{id:'same',name:'a'},{id:'same',name:'b'}]}),EudicError);
});
test('reads every page, preserving pagination parameters, and deduplicates boundary words',async()=>{
 const calls:Record<string,unknown>[]=[],progress:number[]=[];
 const client=createEudicClient(async body=>{calls.push(body);return body.page===0?page(100):body.page===1?page(100,99):page(2,199);},0);
 const rows=await client.words('test',book,p=>progress.push(p.words),signal());
 assert.equal(rows.length,201);assert.deepEqual(calls.map(c=>c.page),[0,1,2]);assert.ok(calls.every(c=>c.action==='words'&&c.categoryId===book.id&&c.token==='test'));
 assert.deepEqual(progress,[100,200,202]);assert.equal(rows.at(-1)?.word,'word200');
});
test('failed later page and repeated page cannot produce a partial successful import',async()=>{
 const failed=createEudicClient(async body=>{if(body.page===1)throw new EudicError('RATE_LIMIT');return page(100);},0);
 await assert.rejects(failed.words('test',book,()=>{},signal()),(error:EudicError)=>error.code==='RATE_LIMIT');
 let count=0;const repeated=createEudicClient(async()=>{count++;return page(100);},0);
 await assert.rejects(repeated.words('test',book,()=>{},signal()),(error:EudicError)=>error.code==='REPEATED_PAGE');assert.equal(count,2);
});
test('last full API page is rejected instead of silently truncating, and abort prevents a next page',async()=>{
 let pages=0;const client=createEudicClient(async body=>{pages++;return page(100,Number(body.page)*100);},0);
 await assert.rejects(client.words('test',book,()=>{},signal()),(error:EudicError)=>error.code==='PAGE_LIMIT');assert.equal(pages,51);
 const control=new AbortController();let calls=0;const cancelled=createEudicClient(async()=>{calls++;return page(100);},0);
 await assert.rejects(cancelled.words('test',book,()=>control.abort(),control.signal),{name:'AbortError'});assert.equal(calls,1);
});
test('request pacing and cancellation apply to queued requests too',async()=>{
 const starts:number[]=[];const client=createEudicClient(async()=>{starts.push(Date.now());return {data:[]};},30);
 await Promise.all([client.books('test',signal()),client.books('test',signal())]);assert.ok(starts[1]-starts[0]>=25);
 const control=new AbortController(),waiting=client.books('test',control.signal);control.abort();await assert.rejects(waiting,{name:'AbortError'});assert.equal(starts.length,2);
});
test('default skip is case/space insensitive, tracks only new input, and leaves source data untouched',()=>{
 const start=planEudicImport(empty(),[word('Hello')],book,{duplicates:'skip',bookAsTheme:false},100,()=> 'hello').data;
 start.entries[0].status=2;start.entries[0].note='个人笔记';start.entries[0].links=['material'];const before=JSON.stringify(start);
 let id=0;const imported=planEudicImport(start,[word('  HELLO '),word('bridge the gap'),word('BRIDGE  THE GAP')],book,{duplicates:'skip',bookAsTheme:true},200,()=> 'new'+id++);
 assert.deepEqual(imported.stats,{added:1,updated:0,skipped:1});assert.equal(imported.data.entries[0].type,'词组');assert.equal(imported.data.entries[1].note,'个人笔记');
 assert.deepEqual(imported.data.entries[1].links,['material']);assert.equal(imported.data.entries[1].status,2);assert.equal(JSON.stringify(start),before);
 assert.deepEqual(imported.data.workspace?.activity.map(x=>x.count),[1,1]);assert.deepEqual(imported.data.themes,[book.name]);
 assert.doesNotThrow(()=>normalizeData(imported.data));assert.ok(!JSON.stringify(imported.data).includes('token'));
});
test('merge preserves personal data, appends definitions once and is idempotent',()=>{
 const start=planEudicImport(empty(),[word('Hello',{exp:'原来的释义',context:'旧例句'})],book,{duplicates:'skip',bookAsTheme:false},100,()=> 'hello').data;
 const old=start.entries[0];old.note='笔记';old.status=2;old.themes=['我的主题'];old.links=['entry2'];old.collocations='搭配';old.ipa='/mine/';old.ipaSource='https://example.com/';
 const incoming=[word('hello',{exp:'新的释义',context:'新例句',phon:'/new/'})];
 const first=planEudicImport(start,incoming,book,{duplicates:'merge',bookAsTheme:true},200);
 assert.deepEqual(first.stats,{added:0,updated:1,skipped:0});const merged=first.data.entries[0];assert.deepEqual(merged.meanings.map(m=>m.text),['原来的释义','新的释义']);assert.equal(merged.meanings[1].example,'新例句');
 for(const key of ['note','status','links','collocations','ipa','ipaSource','created'] as const)assert.deepEqual(merged[key],old[key]);
 assert.deepEqual(merged.themes,['我的主题',book.name]);assert.equal(merged.updated,200);assert.equal(first.data.workspace?.activity.length,1);
 const repeat=planEudicImport(first.data,incoming,book,{duplicates:'merge',bookAsTheme:true},300);assert.deepEqual(repeat.stats,{added:0,updated:0,skipped:1});assert.deepEqual(repeat.data,first.data);
});
test('matching meanings fill empty examples and protect existing examples; missing definitions and trash can still import',()=>{
 const start=planEudicImport(empty(),[word('Hello',{context:'',phon:''})],book,{duplicates:'skip',bookAsTheme:false},100,()=> 'hello').data;
 const first=planEudicImport(start,[word('hello')],book,{duplicates:'merge',bookAsTheme:false});assert.equal(first.data.entries[0].meanings[0].example,'例句');assert.equal(first.data.entries[0].ipa,'/test/');
 const second=planEudicImport(first.data,[word('hello',{context:'另一个例句\n第二行'})],book,{duplicates:'merge',bookAsTheme:false});assert.equal(second.data.entries[0].meanings[0].example,'例句');assert.equal(second.data.entries[0].note,'欧路语境：另一个例句\n第二行');const repeat=planEudicImport(second.data,[word('hello',{context:'另一个例句\n第二行'})],book,{duplicates:'merge',bookAsTheme:false});assert.equal(repeat.stats.updated,0);
 second.data.entries[0].deleted=150;const third=planEudicImport(second.data,[word('hello',{exp:'',context:'只有语境'})],book,{duplicates:'skip',bookAsTheme:false},200,()=> 'new');assert.equal(third.stats.added,1);assert.equal(third.data.entries[0].meanings.length,0);assert.equal(third.data.entries[0].note,'只有语境');assert.equal(third.data.entries[1].deleted,150);
});
test('remembering is explicit, scoped to account/project, clearable, and storage failures are tolerated',()=>{
 const map=new Map<string,string>(),storage={getItem:(k:string)=>map.get(k)||null,setItem:(k:string,v:string)=>{map.set(k,v);},removeItem:(k:string)=>{map.delete(k);}};
 saveEudicCredential(storage,'project:user1','secret',false);assert.equal(map.size,0);
 assert.equal(saveEudicCredential(storage,'project:user1','secret',true),true);assert.equal(readEudicCredential(storage,'project:user1'),'secret');assert.equal(readEudicCredential(storage,'project:user2'),'');assert.equal(readEudicCredential(storage,'other:user1'),'');
 saveEudicCredential(storage,'project:user1','',false);assert.equal(map.size,0);
 const blocked={getItem:()=>{throw Error();},setItem:()=>{throw Error();},removeItem:()=>{throw Error();}};
 assert.equal(readEudicCredential(blocked,'u'),'');assert.equal(saveEudicCredential(blocked,'u','secret',true),false);assert.equal(saveEudicCredential(undefined,'u','secret',true),false);
});
