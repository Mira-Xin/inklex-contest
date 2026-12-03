import {useEffect,useMemo,useRef,useState} from 'react';
import {X} from 'lucide-react';
import type {Data} from '../lib/types';
import {EudicError,normalizeEudicToken,planEudicImport,vocabularyKey,type EudicBook,type EudicClient,type EudicWord,type EudicImportOptions,type EudicImportStats,type EudicProgress} from '../lib/eudic-import';
import {readEudicCredential,saveEudicCredential} from '../lib/eudic-credentials';
import './eudic-import.css';
const browserStorage=()=>{try{return window.localStorage;}catch{return undefined;}};
export default function EudicImport({client,accountKey='',data,onClose,onImport}:{client?:EudicClient;accountKey?:string;data:Data;onClose:()=>void;onImport:(rows:EudicWord[],book:EudicBook,options:EudicImportOptions)=>Promise<EudicImportStats|null>}){
 const [initial]=useState(()=>readEudicCredential(browserStorage(),accountKey));
 const [token,setToken]=useState(initial),[remember,setRemember]=useState(!!initial),[connected,setConnected]=useState(''),[books,setBooks]=useState<EudicBook[]>([]),[bookId,setBookId]=useState('');
 const [rows,setRows]=useState<EudicWord[]|null>(null),[selected,setSelected]=useState<Set<string>>(new Set()),[options,setOptions]=useState<EudicImportOptions>({duplicates:'skip',bookAsTheme:false});
 const [working,setWorking]=useState(''),[progress,setProgress]=useState<EudicProgress|null>(null),[error,setError]=useState(''),[storageWarning,setStorageWarning]=useState(''),[result,setResult]=useState<EudicImportStats|null>(null);
 const controller=useRef<AbortController|null>(null),active=useRef(true),running=useRef(false),closeButton=useRef<HTMLButtonElement>(null),dialog=useRef<HTMLElement>(null);
 useEffect(()=>{active.current=true;const previous=document.activeElement;closeButton.current?.focus();return()=>{active.current=false;controller.current?.abort();if(previous instanceof HTMLElement)previous.focus();};},[]);
 const book=books.find(b=>b.id===bookId);
 const selectedRows=useMemo(()=>rows?.filter(row=>selected.has(vocabularyKey(row.word)))||[],[rows,selected]);
 const summary=useMemo(()=>book&&rows?planEudicImport(data,selectedRows,book,options,0,()=> 'preview').stats:null,[data,selectedRows,book,options,rows]);
 const existing=useMemo(()=>new Set(data.entries.filter(e=>!e.deleted&&['单词','词组'].includes(e.type)).map(e=>vocabularyKey(e.en))),[data]);
 function forget(){const ok=saveEudicCredential(browserStorage(),accountKey,'',false);setStorageWarning(ok?'':'浏览器未能清除保存的授权码，请在浏览器的网站数据设置中清除。');setToken('');setRemember(false);setConnected('');setBooks([]);setBookId('');setRows(null);setResult(null);setError('');}
 function handleError(e:unknown){if(!active.current)return;if(e instanceof DOMException&&e.name==='AbortError')setError('读取已取消，未导入任何单词。');else setError(e instanceof EudicError?e.message:'操作未完成，请稍后重试；本次未保存导入内容。');}
 async function connect(){
  if(!client||running.current)return;running.current=true;setWorking('connect');setError('');setRows(null);setResult(null);setBooks([]);setConnected('');setBookId('');
  const control=new AbortController();controller.current=control;
  try{const value=normalizeEudicToken(token),list=await client.books(value,control.signal);if(!active.current||control.signal.aborted)return;
   setConnected(value);setBooks(list);setBookId(list[0]?.id||'');setToken(value);
   if(!saveEudicCredential(browserStorage(),accountKey,value,remember))setStorageWarning(remember?'浏览器未能保存授权码，本次仍可正常导入。':'浏览器未能清除保存的授权码，请在网站数据设置中清除。');else setStorageWarning('');
  }catch(e){handleError(e);}finally{running.current=false;if(active.current)setWorking('');}
 }
 async function read(){
  if(!client||!book||!connected||running.current)return;running.current=true;setWorking('read');setError('');setRows(null);setResult(null);setProgress({pages:0,words:0});
  const control=new AbortController();controller.current=control;
  try{const list=await client.words(connected,book,value=>{if(active.current)setProgress(value);},control.signal);if(!active.current||control.signal.aborted)return;setRows(list);setSelected(new Set(list.map(row=>vocabularyKey(row.word))));}catch(e){handleError(e);}finally{running.current=false;if(active.current)setWorking('');}
 }
 async function confirmImport(){
  if(!book||!selectedRows.length||running.current)return;running.current=true;setWorking('save');setError('');
  try{const stats=await onImport(selectedRows,book,options);if(active.current){if(stats)setResult(stats);else setError('云端保存未成功，预览已保留。请检查网络后重试；如页面提示版本冲突，可关闭窗口、刷新云端内容后重新读取。');}}catch(e){handleError(e);}finally{running.current=false;if(active.current)setWorking('');}
 }
 const disabled=!!working||!!result;
 return <div className="overlay"><section className="modal wide eudic-modal" ref={dialog} role="dialog" aria-modal="true" aria-labelledby="eudic-title" onKeyDown={event=>{
  if(event.key==='Escape'&&working!=='save'){event.preventDefault();onClose();}
  if(event.key==='Tab'){const items=Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),a[href]')||[]);const first=items[0],last=items[items.length-1];if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}}
 }}>
  <div className="modal-head"><h2 id="eudic-title">从欧路词典导入</h2><button ref={closeButton} type="button" disabled={working==='save'} aria-label="关闭欧路导入" onClick={onClose}><X/></button></div>
  <div className="modal-body">
   {!client&&<p role="alert">欧路导入服务尚未连接，请先完成更新包中的配置步骤。</p>}
   <p>连接欧路账号的生词本，先预览，再保存到自己的语料手记。此操作只读取欧路内容。</p>
   <label className="field">欧路 OpenAPI 授权码<input type="password" autoComplete="off" spellCheck={false} value={token} disabled={disabled} placeholder="粘贴欧路授权码" onChange={event=>{setToken(event.target.value);setConnected('');setBooks([]);setRows(null);setBookId('');}}/></label>
   <div className="eudic-connection"><a href="https://my.eudic.net/OpenAPI/Authorization" target="_blank" rel="noreferrer">前往欧路获取授权码 ↗</a><button type="button" className="outline" disabled={!!working||!token} onClick={forget}>忘记授权码</button></div>
   <label className="eudic-check"><input type="checkbox" checked={remember} disabled={disabled||!accountKey} onChange={event=>{const checked=event.target.checked;setRemember(checked);if(!checked||connected){const ok=saveEudicCredential(browserStorage(),accountKey,connected,checked);setStorageWarning(ok?'':'浏览器无法更新授权码设置，请检查网站数据设置。');}}}/>在当前浏览器记住授权码（个人设备使用）</label>
   <p className="muted eudic-hint">授权码经本站导入服务临时转发给欧路，不写入语料或云端备份。默认关闭此窗口后即忘记；请勿在公共设备记住。</p>
   {storageWarning&&<p role="status">{storageWarning}</p>}
   <button type="button" className="primary" disabled={!client||!token.trim()||disabled} onClick={connect}>{working==='connect'?'正在连接…':connected?'重新连接':'连接欧路'}</button>
   {connected&&<section className="eudic-book-section"><label className="field">选择生词本<select value={bookId} disabled={disabled} onChange={event=>{setBookId(event.target.value);setRows(null);setResult(null);setProgress(null);setError('');}}>{books.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>{!books.length?<p>这个账号暂无可读取的英语生词本。</p>:<button type="button" className="outline" disabled={!book||disabled} onClick={read}>{working==='read'?'正在读取…':'读取生词本并预览'}</button>}</section>}
   {working==='read'&&<div className="eudic-progress" role="status">已读取 {progress?.pages||0} 页、{progress?.words||0} 条，读取完成后显示预览。<button type="button" onClick={()=>controller.current?.abort()}>取消读取</button></div>}
   {error&&<p className="eudic-error" role="alert">{error}</p>}
   {rows&&!result&&<section className="eudic-preview"><h3>{book?.name} · 导入预览</h3><p>共 {rows.length} 条不同词条，已选 {selectedRows.length} 条。其中 {selectedRows.filter(row=>!row.exp).length} 条未提供释义，导入后可手动补充。</p>
    <label className="field">遇到已有单词或词组<select value={options.duplicates} disabled={disabled} onChange={event=>setOptions({...options,duplicates:event.target.value as 'skip'|'merge'})}><option value="skip">跳过重复词（默认）</option><option value="merge">补充已有条目，保留原有内容</option></select></label>
    <label className="eudic-check"><input type="checkbox" checked={options.bookAsTheme} disabled={disabled} onChange={event=>setOptions({...options,bookAsTheme:event.target.checked})}/>把生词本名称添加为主题</label>
    <p className="muted">“补充”会追加不同的释义与来源，填补空缺的音标或例句；保留原来的熟悉度、笔记和材料关联。</p>
    <div className="eudic-select-actions"><button type="button" disabled={disabled} onClick={()=>setSelected(new Set(rows.map(row=>vocabularyKey(row.word))))}>全选</button><button type="button" disabled={disabled} onClick={()=>setSelected(new Set())}>取消全选</button></div>
    <div className="eudic-table"><table><thead><tr><th>选择</th><th>单词 / 词组</th><th>释义与语境</th><th>状态</th></tr></thead><tbody>{rows.map(row=>{const key=vocabularyKey(row.word);return <tr key={key}><td><input type="checkbox" aria-label={'导入 '+row.word} checked={selected.has(key)} disabled={disabled} onChange={event=>setSelected(current=>{const next=new Set(current);if(event.target.checked)next.add(key);else next.delete(key);return next;})}/></td><td><strong className="english">{row.word}</strong>{row.phon&&<small>{row.phon}</small>}</td><td><span>{row.exp||'未提供释义'}</span>{row.context&&<small>{row.context}</small>}</td><td>{existing.has(key)?'已有词条':'新增'}</td></tr>;})}</tbody></table></div>
    {summary&&<p aria-live="polite">本次将新增 {summary.added} 条、补充 {summary.updated} 条、跳过 {summary.skipped} 条。</p>}
   </section>}
   {result&&<div className="eudic-success" role="status"><h3>导入完成</h3><p>新增 {result.added} 条，补充 {result.updated} 条，跳过 {result.skipped} 条。已保存到当前账号。</p><button type="button" className="outline" onClick={()=>{setRows(null);setResult(null);setProgress(null);}}>继续导入其他生词本</button></div>}
  </div>
  <div className="modal-foot"><button type="button" disabled={working==='save'} onClick={onClose}>{result?'完成':'关闭'}</button>{rows&&!result&&<button type="button" className="primary" disabled={!!working||!selectedRows.length} onClick={confirmImport}>{working==='save'?'正在保存…':'确认导入所选词条'}</button>}</div>
 </section></div>;
}
