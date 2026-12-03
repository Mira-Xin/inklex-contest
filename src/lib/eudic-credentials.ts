// Credentials are kept outside notebook data and backups; remembering is opt-in.
export interface CredentialStorage{getItem(key:string):string|null;setItem(key:string,value:string):void;removeItem(key:string):void}
const keyFor=(account:string)=>'inklex:eudic-token:v1:'+encodeURIComponent(account);
export function readEudicCredential(storage:CredentialStorage|undefined,account:string):string{if(!account)return '';try{return storage?.getItem(keyFor(account))||'';}catch{return '';}}
export function saveEudicCredential(storage:CredentialStorage|undefined,account:string,token:string,remember:boolean):boolean{
 if(!account||!storage)return !remember;
 try{if(remember)storage.setItem(keyFor(account),token);else storage.removeItem(keyFor(account));return true;}catch{return false;}
}
