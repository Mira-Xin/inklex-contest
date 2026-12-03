import type {Data,Entry,Meaning} from './types';
import {createActivity,emptyWorkspace} from './workspace';

export type EudicBook={id:string;name:string};
export type EudicWord={word:string;phon:string;exp:string;context:string;addedAt:string};
export type EudicImportOptions={duplicates:'skip'|'merge';bookAsTheme:boolean};
export type EudicImportStats={added:number;updated:number;skipped:number};
export type EudicProgress={pages:number;words:number};
export interface EudicClient{
 books(token:string,signal:AbortSignal):Promise<EudicBook[]>;
 words(token:string,book:EudicBook,onProgress:(value:EudicProgress)=>void,signal:AbortSignal):Promise<EudicWord[]>;
}
export class EudicError extends Error{constructor(public code:string){super(eudicErrorMessage(code));}}
export function eudicErrorMessage(code:string):string{
 const messages:Record<string,string>={TOKEN_INVALID:'授权码格式不正确，请重新复制欧路 OpenAPI 授权码。',EUDIC_AUTH:'欧路授权码无效或已失效，请重新获取后连接。',LOGIN_REQUIRED:'译笺登录已失效，请重新登录后连接欧路。',RATE_LIMIT:'欧路请求较频繁，请稍后再试；本次未导入任何单词。',NETWORK:'暂时无法连接欧路，请检查网络后重试。',TIMEOUT:'读取欧路超时，请稍后重试。',BAD_RESPONSE:'欧路返回的数据不完整，本次未导入，请稍后重试。',PAGE_LIMIT:'这个生词本超过了当前接口可确认的分页范围。请在欧路中拆分生词本后重试，避免遗漏单词。',REPEATED_PAGE:'欧路连续返回了相同页面，本次已停止读取，请稍后重试。',ORIGIN_REJECTED:'当前网址尚未加入导入服务的允许来源，请按配置说明检查 EUDIC_ALLOWED_ORIGINS。',NOT_CONFIGURED:'欧路导入服务尚未配置，请先按更新包中的说明部署 eudic-import 函数。',SERVICE:'导入服务暂时不可用，请稍后重试。'};
 return messages[code]||messages.SERVICE;
}
export function normalizeEudicToken(value:string):string{
 const token=value.trim().replace(/^NIS\s+/i,'');
 if(!token||token.length>2048||!/^[-A-Za-z0-9._~+/=]+$/.test(token))throw new EudicError('TOKEN_INVALID');
 return token;
}
export function vocabularyKey(value:string):string{return value.normalize('NFKC').trim().replace(/\s+/g,' ').toLocaleLowerCase('en');}
function plainText(value:unknown):string{
 if(typeof value!=='string')return '';
 return value.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'')
 .replace(/<\s*br\s*\/?\s*>|<\/(?:p|div|li)>/gi,'\n').replace(/<[^>]*>/g,'')
 .replace(/&(?:#(x[\da-f]+|\d+)|([a-z]+));/gi,(whole,num,name)=>{if(num){const n=num[0].toLowerCase()==='x'?parseInt(num.slice(1),16):Number(num);return n>0&&n<=0x10ffff?String.fromCodePoint(n):'';}return ({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '} as Record<string,string>)[name.toLowerCase()]??whole;})
 .replace(/\r\n/g,'\n').trim();
}
function dataArray(payload:unknown):unknown[]{
 if(!payload||typeof payload!=='object'||!Array.isArray((payload as {data:unknown}).data))throw new EudicError('BAD_RESPONSE');
 return (payload as {data:unknown[]}).data;
}
export function parseEudicBooks(payload:unknown):EudicBook[]{
 const seen=new Set<string>();
 return dataArray(payload).map(raw=>{
  if(!raw||typeof raw!=='object')throw new EudicError('BAD_RESPONSE');
  const value=raw as Record<string,unknown>;
  if(typeof value.id==='number'&&!Number.isSafeInteger(value.id))throw new EudicError('BAD_RESPONSE');
  const id=String(value.id??''),name=plainText(value.name);
  if(!id||id.length>200||/[\u0000-\u001f\u007f]/.test(id)||!name||name.length>500||seen.has(id))throw new EudicError('BAD_RESPONSE');
  seen.add(id);return {id,name};
 });
}
export function parseEudicWords(payload:unknown):EudicWord[]{
 const rows=dataArray(payload);if(rows.length>100)throw new EudicError('BAD_RESPONSE');
 return rows.map(raw=>{
  if(!raw||typeof raw!=='object')throw new EudicError('BAD_RESPONSE');
  const value=raw as Record<string,unknown>,word=plainText(value.word);
  if(!word||word.length>500)throw new EudicError('BAD_RESPONSE');
  return {word,phon:plainText(value.phon),exp:plainText(value.exp),context:plainText(value.context_line),addedAt:plainText(value.add_time)};
 });
}
function throwIfAborted(signal:AbortSignal){if(signal.aborted)throw new DOMException('已取消','AbortError');}
function pause(ms:number,signal:AbortSignal):Promise<void>{return new Promise((resolve,reject)=>{
 throwIfAborted(signal);const onAbort=()=>{clearTimeout(timer);reject(new DOMException('已取消','AbortError'));};
 const timer=setTimeout(()=>{signal.removeEventListener('abort',onAbort);resolve();},ms);signal.addEventListener('abort',onAbort,{once:true});
});}
export function createEudicClient(invoke:(body:Record<string,unknown>,signal:AbortSignal)=>Promise<unknown>,paceMs=2200):EudicClient{
 let lastRequest=0,queue:Promise<unknown>=Promise.resolve();
 const request=(body:Record<string,unknown>,signal:AbortSignal)=>{
  const run=queue.catch(()=>{}).then(async()=>{throwIfAborted(signal);const delay=lastRequest+paceMs-Date.now();if(delay>0)await pause(delay,signal);throwIfAborted(signal);lastRequest=Date.now();return invoke(body,signal);});
  queue=run.catch(()=>{});return run;
 };
 return {
  async books(token,signal){return parseEudicBooks(await request({action:'books',token:normalizeEudicToken(token)},signal));},
  async words(token,book,onProgress,signal){
   const authorization=normalizeEudicToken(token),all:EudicWord[]=[],seenPages=new Set<string>();
   for(let page=0;page<=50;page++){
    throwIfAborted(signal);const rows=parseEudicWords(await request({action:'words',token:authorization,categoryId:book.id,page},signal));
    const fingerprint=JSON.stringify(rows.map(row=>[vocabularyKey(row.word),row.addedAt]));
    if(rows.length===100&&seenPages.has(fingerprint))throw new EudicError('REPEATED_PAGE');
    seenPages.add(fingerprint);all.push(...rows);onProgress({pages:page+1,words:all.length});
    if(rows.length<100)return deduplicateEudicWords(all);
   }
   throw new EudicError('PAGE_LIMIT');
  }
 };
}
export function deduplicateEudicWords(rows:EudicWord[]):EudicWord[]{
 const unique=new Map<string,EudicWord>();
 for(const row of rows){const key=vocabularyKey(row.word),old=unique.get(key);unique.set(key,old?{...old,phon:old.phon||row.phon,exp:old.exp||row.exp,context:[...new Set([old.context,row.context].filter(Boolean))].join('\n')}:row);}
 return [...unique.values()];
}
const joinLines=(a:string,b:string)=>[...new Set([...a.split('\n'),...b.split('\n')].map(x=>x.trim()).filter(Boolean))].join('\n');
export function planEudicImport(data:Data,rows:EudicWord[],book:EudicBook,options:EudicImportOptions,now=Date.now(),idFactory:()=>string=()=>crypto.randomUUID()):{data:Data;stats:EudicImportStats}{
 const stats={added:0,updated:0,skipped:0},entries=[...data.entries],index=new Map<string,number>(),themeName=options.bookAsTheme?book.name:'',source=`欧路词典 · ${book.name}（生词本 ${book.id}）`;
 for(let i=0;i<entries.length;i++)if(!entries[i].deleted&&['单词','词组'].includes(entries[i].type)&&!index.has(vocabularyKey(entries[i].en)))index.set(vocabularyKey(entries[i].en),i);
 const fresh:Entry[]=[];
 for(const row of deduplicateEudicWords(rows)){
  const existingIndex=index.get(vocabularyKey(row.word));
  const importedMeaning:Meaning={text:row.exp,example:row.context,source,context:'',label:''};
  if(existingIndex!==undefined){
   if(options.duplicates==='skip'){stats.skipped++;continue;}
   const old=entries[existingIndex],meanings=old.meanings.map(m=>({...m}));
   const same=meanings.find(m=>m.text.trim()===row.exp.trim());
   if(row.exp){if(!same)meanings.push(importedMeaning);else if(!same.example&&row.context)same.example=row.context;}
   const note=row.context&&(!row.exp||same?.example&&same.example!==row.context)?joinLines(old.note,`欧路语境：${row.context}`):old.note;
   const next={...old,meanings,note,ipa:old.ipa||row.phon,ipaSource:old.ipaSource||(!old.ipa&&row.phon?'https://my.eudic.net/':old.ipaSource),source:joinLines(old.source,source),themes:themeName?[...new Set([...old.themes,themeName])]:old.themes};
   if(JSON.stringify(next)===JSON.stringify(old)){stats.skipped++;continue;}
   entries[existingIndex]={...next,updated:now};stats.updated++;continue;
  }
  fresh.push({id:idFactory(),type:/\s/.test(row.word)?'词组':'单词',en:row.word,meanings:row.exp?[importedMeaning]:[],category:'其他实词',themes:themeName?[themeName]:[],note:row.exp?'':row.context,source,ipa:row.phon,ipaSource:row.phon?'https://my.eudic.net/':'',collocations:'',englishExpression:'',englishDefinitions:[],status:0,links:[],created:now,updated:now});stats.added++;
 }
 const workspace=data.workspace||emptyWorkspace();
 return {data:{...data,entries:[...fresh,...entries],themes:themeName&&(stats.added||stats.updated)?[...new Set([...data.themes,themeName])]:data.themes,workspace:stats.added?{...workspace,activity:[...workspace.activity,createActivity('input',stats.added)]}:workspace},stats};
}
