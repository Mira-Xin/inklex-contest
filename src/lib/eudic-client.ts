import type {SupabaseClient} from '@supabase/supabase-js';
import {createEudicClient,EudicError} from './eudic-import';

export function createSupabaseEudicClient(client:SupabaseClient){
 return createEudicClient(async(body,signal)=>{
  const controller=new AbortController(),cancel=()=>controller.abort(signal.reason);
  if(signal.aborted)cancel();else signal.addEventListener('abort',cancel,{once:true});
  const timer=setTimeout(()=>controller.abort(new DOMException('读取超时','TimeoutError')),25000);
  try{
   const {data,error}=await client.functions.invoke('eudic-import',{body,signal:controller.signal});
   if(signal.aborted)throw new DOMException('已取消','AbortError');
   if(controller.signal.aborted)throw new EudicError('TIMEOUT');
   if(error){
    if(error.context instanceof Response){
     let payload:any;try{payload=await error.context.json();}catch{}
     throw new EudicError(payload?.error||([401,403].includes(error.context.status)?'LOGIN_REQUIRED':error.context.status===404?'NOT_CONFIGURED':'SERVICE'));
    }
    throw new EudicError('NOT_CONFIGURED');
   }
   if(data?.error)throw new EudicError(data.error);
   return data;
  }catch(error){if(signal.aborted)throw new DOMException('已取消','AbortError');if(controller.signal.aborted)throw new EudicError('TIMEOUT');if(error instanceof EudicError)throw error;throw new EudicError('NETWORK');}finally{clearTimeout(timer);signal.removeEventListener('abort',cancel);}
 });
}
