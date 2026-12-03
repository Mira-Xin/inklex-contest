// A read-only, authenticated relay. No Eudic token is logged or persisted.
// This file is self-contained for deployment through the Supabase Dashboard editor.
declare const Deno:{env:{get(name:string):string|undefined};serve(handler:(request:Request)=>Promise<Response>):void};
type Config={supabaseUrl:string;anonKey:string;allowedOrigins:string[]};
const codes:Record<number,string>={401:'EUDIC_AUTH',403:'RATE_LIMIT',429:'RATE_LIMIT'};
async function boundedText(response:Response,limit:number):Promise<string>{
 const reader=response.body?.getReader();if(!reader)return '';
 let size=0;const parts:Uint8Array[]=[];
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();throw Error('LIMIT');}parts.push(value);}}
 finally{reader.releaseLock();}
 const bytes=new Uint8Array(size);let offset=0;for(const part of parts){bytes.set(part,offset);offset+=part.length;}return new TextDecoder().decode(bytes);
}
export function createEudicHandler(config:Config,fetcher:typeof fetch=fetch){
 return async(request:Request):Promise<Response>=>{
  const origin=request.headers.get('origin')||'',allowed=!origin||config.allowedOrigins.includes(origin);
  const headers:Record<string,string>={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Vary':'Origin','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS'};
  if(origin&&allowed)headers['Access-Control-Allow-Origin']=origin;
  const reply=(status:number,error:string)=>new Response(JSON.stringify({error}),{status,headers});
  if(!allowed)return reply(403,'ORIGIN_REJECTED');
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(request.method!=='POST')return reply(405,'METHOD_NOT_ALLOWED');
  if(!config.supabaseUrl)return reply(503,'NOT_CONFIGURED');
  const authorization=request.headers.get('authorization')||'';
  if(!/^Bearer\s+\S+$/i.test(authorization))return reply(401,'LOGIN_REQUIRED');
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
  try{
   const key=config.anonKey||request.headers.get('apikey')||'';
   const auth=await fetcher(`${config.supabaseUrl.replace(/\/$/,'')}/auth/v1/user`,{headers:{Authorization:authorization,apikey:key},signal:controller.signal});
   if(!auth.ok)return reply(401,'LOGIN_REQUIRED');
   const user=JSON.parse(await boundedText(auth,65536));if(!user?.id)return reply(401,'LOGIN_REQUIRED');
   let input:any;try{input=JSON.parse(await boundedText(new Response(request.body),8192));}catch{return reply(400,'BAD_REQUEST');}
   if(!['books','words'].includes(input?.action))return reply(400,'BAD_REQUEST');
   const token=typeof input.token==='string'?input.token.trim().replace(/^NIS\s+/i,''):'';
   if(!token||token.length>2048||!/^[-A-Za-z0-9._~+/=]+$/.test(token))return reply(400,'TOKEN_INVALID');
   const upstream=new URL('https://api.frdic.com/api/open/v1/studylist/'+(input.action==='books'?'category':'words'));
   upstream.searchParams.set('language','en');
   if(input.action==='words'){
    if(typeof input.categoryId!=='string'||!input.categoryId||input.categoryId.length>200||/[\u0000-\u001f\u007f]/.test(input.categoryId)||!Number.isInteger(input.page)||input.page<0||input.page>50)return reply(400,'BAD_REQUEST');
    upstream.searchParams.set('category_id',input.categoryId);upstream.searchParams.set('page',String(input.page));upstream.searchParams.set('page_size','100');upstream.searchParams.set('sort','asc');
   }
   const response=await fetcher(upstream,{method:'GET',headers:{Authorization:`NIS ${token}`,Accept:'application/json'},signal:controller.signal,redirect:'error'});
   if(!response.ok)return reply(response.status===401?400:response.status===403||response.status===429?429:502,codes[response.status]||'SERVICE');
   let payload:any;try{payload=JSON.parse(await boundedText(response,2*1024*1024));}catch{return reply(502,'BAD_RESPONSE');}
   if(!payload||!Array.isArray(payload.data))return reply(502,'BAD_RESPONSE');
   // Only return the documented fields, never upstream errors or credentials.
   const data=payload.data.map((item:any)=>input.action==='books'?{id:item?.id,name:item?.name}:{word:item?.word,phon:item?.phon,exp:item?.exp,context_line:item?.context_line,add_time:item?.add_time});
   return new Response(JSON.stringify({data}),{status:200,headers});
  }catch{return reply(502,controller.signal.aborted?'TIMEOUT':'NETWORK');}
  finally{clearTimeout(timer);}
 };
}
if(typeof Deno!=='undefined')Deno.serve(createEudicHandler({supabaseUrl:Deno.env.get('SUPABASE_URL')||'',anonKey:Deno.env.get('SUPABASE_ANON_KEY')||'',allowedOrigins:(Deno.env.get('EUDIC_ALLOWED_ORIGINS')||'').split(',').map(value=>value.trim()).filter(Boolean)}));
