import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createEudicHandler} from '../supabase/functions/eudic-import/index';
const origin='https://mira-xin.github.io',config={supabaseUrl:'https://project.supabase.co',anonKey:'anon-key',allowedOrigins:[origin]};
const request=(body:unknown,extra:Record<string,string>={})=>new Request('https://project.supabase.co/functions/v1/eudic-import',{method:'POST',headers:{origin,authorization:'Bearer user-jwt','content-type':'application/json',...extra},body:JSON.stringify(body)});
test('relay rejects untrusted origin, missing session and unsuccessful user verification before contacting Eudic',async()=>{
 let calls=0;const handler=createEudicHandler(config,async()=>{calls++;return Response.json({error:'bad'},{status:401});});
 assert.equal((await handler(request({},{origin:'https://other.example'}))).status,403);assert.equal(calls,0);
 assert.equal((await handler(request({},{authorization:''}))).status,401);assert.equal(calls,0);
 assert.equal((await handler(request({action:'books',token:'secret'}))).status,401);assert.equal(calls,1);
 const preflight=await handler(new Request('https://relay',{method:'OPTIONS',headers:{origin}}));assert.equal(preflight.status,204);assert.equal(preflight.headers.get('access-control-allow-origin'),origin);assert.equal(calls,1);
});
test('relay permits only fixed read endpoints and sanitizes upstream fields',async()=>{
 const calls:{url:string;init?:RequestInit}[]=[];
 const handler=createEudicHandler(config,async(url,init)=>{calls.push({url:String(url),init});return calls.length%2?Response.json({id:'user1'}):Response.json({data:[{word:'hello',exp:'你好',context_line:'<b>Hello</b>',star:3,token:'never-return',private:'never-return'}]});});
 const response=await handler(request({action:'words',token:'NIS secret',categoryId:'book-123',page:2,url:'https://evil.example',method:'DELETE'}));
 assert.equal(response.status,200);assert.equal(calls[0].url,'https://project.supabase.co/auth/v1/user');assert.equal(new Headers(calls[0].init?.headers).get('authorization'),'Bearer user-jwt');
 const upstream=new URL(calls[1].url);assert.equal(upstream.origin,'https://api.frdic.com');assert.equal(upstream.pathname,'/api/open/v1/studylist/words');assert.equal(upstream.searchParams.get('page'),'2');assert.equal(upstream.searchParams.get('page_size'),'100');assert.equal(upstream.searchParams.get('category_id'),'book-123');assert.equal(upstream.searchParams.get('sort'),'asc');
 assert.equal(calls[1].init?.method,'GET');assert.equal(calls[1].init?.redirect,'error');assert.equal(new Headers(calls[1].init?.headers).get('authorization'),'NIS secret');
 const text=await response.text();assert.ok(!text.includes('secret'));assert.ok(!text.includes('never-return'));assert.equal(response.headers.get('cache-control'),'no-store');
});
test('relay rejects malformed action, token and pagination without calling upstream',async()=>{
 for(const body of [{action:'delete',token:'secret'},{action:'books',token:'bad\nheader'},{action:'words',token:'secret',categoryId:3,page:0},{action:'words',token:'secret',categoryId:'a',page:51},{action:'words',token:'secret',categoryId:'a',page:-1}]){
  let calls=0;const handler=createEudicHandler(config,async()=>{calls++;return Response.json({id:'u'});});assert.equal((await handler(request(body))).status,400);assert.equal(calls,1);
 }
});
test('relay reports invalid token and rate limits without leaking upstream error contents',async()=>{
 for(const [status,code] of [[401,'EUDIC_AUTH'],[403,'RATE_LIMIT'],[429,'RATE_LIMIT']] as const){let calls=0;const handler=createEudicHandler(config,async()=>++calls===1?Response.json({id:'u'}):Response.json({message:'secret-token-in-error'},{status}));const response=await handler(request({action:'books',token:'secret-token'}));assert.deepEqual(await response.json(),{error:code});}
});
test('relay rejects incomplete or oversized upstream responses and suppresses transport details',async()=>{
 for(const upstream of [Response.json({message:'no data'}),new Response('{broken json'),new Response('x'.repeat(2*1024*1024+1))]){let calls=0;const handler=createEudicHandler(config,async()=>++calls===1?Response.json({id:'u'}):upstream);assert.deepEqual(await(await handler(request({action:'books',token:'secret'}))).json(),{error:'BAD_RESPONSE'});}
 let calls=0;const handler=createEudicHandler(config,async()=>{if(++calls===1)return Response.json({id:'u'});throw Error('request containing secret');});assert.deepEqual(await(await handler(request({action:'books',token:'secret'}))).json(),{error:'NETWORK'});
});
