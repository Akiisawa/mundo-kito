"use client";
import { useEffect,useState } from "react";
import type { EventInput } from "./service";

export function trackEvent(event:EventInput) {
  void fetch("/api/v1/events",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(event),keepalive:true}).catch(()=>{});
}
export function EventTracker({event}:{event:EventInput}) {
  const serialized=JSON.stringify(event);
  useEffect(()=>{
    const send=()=>trackEvent(JSON.parse(serialized));
    send();
    window.addEventListener("kito-consent-enabled",send);
    return ()=>window.removeEventListener("kito-consent-enabled",send);
  },[serialized]);
  return null;
}
export default function AnalyticsConsent() {
  const [open,setOpen]=useState(false),[enabled,setEnabled]=useState<boolean|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
  async function show() {
    setOpen(true);setError("");setEnabled(null);
    try {
      const res=await fetch("/api/v1/events",{cache:"no-store"});
      if (!res.ok) throw new Error();
      setEnabled((await res.json()).enabled);
    } catch {setError("Não foi possível ler sua preferência.");}
  }
  async function change(value:boolean) {
    setBusy(true);setError("");
    try {
      const res=await fetch("/api/v1/events",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type:"consent",enabled:value})});
      if (!res.ok) throw new Error();
      setEnabled(value);setOpen(false);
      if (value) window.dispatchEvent(new Event("kito-consent-enabled"));
    } catch {setError("Não foi possível salvar sua preferência.");}
    finally {setBusy(false);}
  }
  return <div className="analytics-preferences"><button type="button" aria-expanded={open} onClick={()=>open?setOpen(false):void show()}>Preferências de privacidade</button>
    {open && <section aria-label="Estatísticas de navegação"><p>Permitir estatísticas anônimas sobre peças visitadas, buscas e contatos?</p>
      {enabled!==null && <p>Estatísticas {enabled?"ativadas":"desativadas"}.</p>}
      <button type="button" disabled={busy} onClick={()=>change(true)}>Permitir</button>{" "}
      <button type="button" disabled={busy} onClick={()=>change(false)}>Recusar</button>
      {error && <p role="alert">{error}</p>}
    </section>}</div>;
}
