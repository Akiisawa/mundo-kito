"use client";
import { createContext, useContext, useEffect, useState } from "react";
export type Api=(path:string,method?:string,body?:unknown)=>Promise<unknown>;
export const ApiContext=createContext<Api>(async()=>null);
export const useApi=()=>useContext(ApiContext);
export function useLoad<T>(path:string) {
  const api=useApi();
  const [data,setData]=useState<T|null>(null),[error,setError]=useState(""),[version,setVersion]=useState(0);
  useEffect(()=>{let live=true;setError("");setData(null);
    api(path).then(value=>{if(live)setData(value as T);}).catch(e=>{if(live)setError(e.message);});
    return ()=>{live=false;};
  },[path,api,version]);
  return {data,error,reload:()=>setVersion(v=>v+1)};
}
export function Feedback({error,children}:{error?:string;children?:React.ReactNode}) {
 return error?<p role="alert" className="ka-error">{error}</p>:children?<p role="status" className="ka-notice">{children}</p>:null;
}
export function LoadState({error,reload}:{error:string;reload:()=>void}) {
 return error?<><Feedback error={error}/><button onClick={reload}>Tentar novamente</button></>:<p role="status">Carregando…</p>;
}
export function useSubmit() {
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 async function run(fn:()=>Promise<void>,message=""){if(busy)return;setBusy(true);setError("");setNotice("");try{await fn();setNotice(message);}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 return {busy,run,feedback:<Feedback error={error}>{notice}</Feedback>};
}
export const states:Record<string,string>={draft:"Rascunho",published:"Publicado",archived:"Arquivado"};
export const avail:Record<string,string>={inquire:"Sob consulta",ready:"Pronta entrega",made_to_order:"Sob encomenda",unavailable:"Temporariamente indisponível",discontinued:"Descontinuado"};
export type FormValue=string|boolean|number|null;
export type Fields=Record<string,FormValue>;
export type FieldSpec={key:string;label:string;type?:"area"|"number"|"currency"|"check"|"select"|"color"|"password"|"email";required?:boolean;options?:Record<string,string>;full?:boolean};
export function Field({field,value,onChange}:{field:FieldSpec;value:FormValue|undefined;onChange:(v:FormValue)=>void}) {
 const {label,type,required,options}=field;
 if(type==="check")return <label className="ka-check"><input type="checkbox" checked={value===true} onChange={e=>onChange(e.target.checked)}/>{label}</label>;
 const common={required:!!required,value:String(value??""),onChange:(e:React.ChangeEvent<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>)=>onChange(e.target.value)};
 return <label className={field.full||type==="area"?"ka-wide":""}>{label}{required?" *":""}
 {type==="area"?<textarea rows={3} {...common}/>:type==="select"?<select {...common}>{Object.entries(options||{}).map(([k,t])=><option key={k} value={k}>{t}</option>)}</select>:type==="number"||type==="currency"?
 <input type="number" min="0" step={type==="currency"?"0.01":"1"} value={value==null?"":type==="currency"?Number(value)/100:Number(value)} onChange={e=>onChange(e.target.value===""?null:Math.round(Number(e.target.value)*(type==="currency"?100:1)))}/>
 :<input type={type||"text"} {...common} autoComplete={type==="password"?"new-password":undefined}/>}</label>;
}
export function FieldGrid({specs,value,change}:{specs:FieldSpec[];value:Fields;change:(k:string,v:FormValue)=>void}) {
 return <div className="ka-grid">{specs.map(f=><Field key={f.key} field={f} value={value[f.key]} onChange={v=>change(f.key,v)}/>)}</div>;
}
export function Panel({title,children,open=false}:{title:string;children:React.ReactNode;open?:boolean}) {
 return <details open={open||undefined} className="ka-fold"><summary>{title}</summary><div>{children}</div></details>;
}
export const simple=(key:string,label:string,type?:FieldSpec["type"]):FieldSpec=>({key,label,type});
export function Pagination({page,total,size,onChange}:{page:number;total:number;size:number;onChange:(page:number)=>void}) {
 return <div className="ka-pager"><p>{total} registro{total===1?"":"s"} · Página {page} de {Math.max(1,Math.ceil(total/size))}</p><button type="button" disabled={page<=1} onClick={()=>onChange(page-1)}>Anterior</button><button type="button" disabled={page*size>=total} onClick={()=>onChange(page+1)}>Próxima</button></div>;
}
export function FormActions({busy,cancel}:{busy:boolean;cancel:()=>void}) {return <div className="ka-actions"><button className="ka-primary" type="submit" disabled={busy}>{busy?"Salvando…":"Salvar"}</button><button type="button" onClick={cancel}>Voltar</button></div>;}
export function Upload({onUpload}:{onUpload:(url:string)=>void}) {
 const api=useApi(),submit=useSubmit();
 return <div><label>Enviar foto (até 5 MB)<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={submit.busy} onChange={e=>{const f=e.target.files?.[0];e.target.value="";if(f)void submit.run(async()=>{const r=await api("media","POST",f) as {url:string};onUpload(r.url);},"Foto carregada. Salve o cadastro para aplicar.");}}/></label>{submit.feedback}</div>;
}
