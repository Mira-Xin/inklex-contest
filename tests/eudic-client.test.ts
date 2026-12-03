import {test} from 'node:test';
import assert from 'node:assert/strict';
import type {SupabaseClient} from '@supabase/supabase-js';
import {createSupabaseEudicClient} from '../src/lib/eudic-client';
import {EudicError} from '../src/lib/eudic-import';
test('Supabase adapter invokes the authenticated function with the token only in its body',async()=>{
 let captured:any;const client={functions:{invoke:async(name:string,options:any)=>{captured={name,options};return {data:{data:[{id:'0',name:'默认'}]},error:null};}}} as unknown as SupabaseClient;
 const result=await createSupabaseEudicClient(client).books('NIS example',new AbortController().signal);
 assert.deepEqual(result,[{id:'0',name:'默认'}]);assert.equal(captured.name,'eudic-import');assert.deepEqual(captured.options.body,{action:'books',token:'example'});assert.ok(captured.options.signal instanceof AbortSignal);
});
test('Supabase adapter distinguishes invalid Eudic credentials, expired login and missing function',async()=>{
 for(const [status,payload,code] of [[400,{error:'EUDIC_AUTH'},'EUDIC_AUTH'],[401,{message:'Invalid JWT'},'LOGIN_REQUIRED'],[404,{},'NOT_CONFIGURED']] as const){
  const client={functions:{invoke:async()=>({data:null,error:{context:Response.json(payload,{status})}})}} as unknown as SupabaseClient;
  await assert.rejects(createSupabaseEudicClient(client).books('example',new AbortController().signal),(error:EudicError)=>error.code===code&&!error.message.includes('example'));
 }
});
test('a cancelled request cannot display a late response and rejected transports are sanitized',async()=>{
 const control=new AbortController();const cancelled={functions:{invoke:async()=>{control.abort();return {data:{data:[]},error:null};}}} as unknown as SupabaseClient;
 await assert.rejects(createSupabaseEudicClient(cancelled).books('example',control.signal),{name:'AbortError'});
 const failed={functions:{invoke:async()=>{throw Error('example-token');}}} as unknown as SupabaseClient;
 await assert.rejects(createSupabaseEudicClient(failed).books('example',new AbortController().signal),(error:EudicError)=>error.code==='NETWORK'&&!error.message.includes('example-token'));
});
