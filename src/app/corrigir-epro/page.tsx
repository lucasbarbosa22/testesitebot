"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import type { Application } from "@/types/application";
import { repairBot } from "../dashboard/admin/sections/aplicacoes/repair";

export default function RepairEproPage() {
  const [busy,setBusy]=useState(false);
  const [login,setLogin]=useState(false);
  const [message,setMessage]=useState("");
  async function start(){
    if(busy)return;
    setBusy(true);
    setLogin(false);
    setMessage("Localizando o Epro Vendas na conta de administrador…");
    try{
      const res=await fetch("/api/admin/applications?search=Epro%20Vendas&limit=100",{cache:"no-store"});
      if(res.status===401 || res.status===403){
        setLogin(true);
        setMessage("Entre com a conta administradora no mesmo navegador. Depois, volte a esta página e tente de novo.");
        return;
      }
      if(!res.ok)throw Error("Não foi possível consultar as aplicações. HTTP "+res.status);
      const data=await res.json();
      const matches:Application[]=data.applications.filter((a:Application)=>/^Epro Vendas\b/i.test(a.name));
      if(matches.length!==1 || data.pagination?.totalPages>1)throw Error("Foram encontradas "+matches.length+" aplicações compatíveis. Selecione a instalação no painel administrativo.");
      await repairBot(matches[0],setMessage);
    }catch(error){
      setMessage(error instanceof Error?error.message:"Não foi possível verificar a instalação.");
    }finally{setBusy(false);}
  }
  return <section className="mx-auto max-w-xl py-12">
    <div className="rounded-3xl border border-white/10 bg-[#0b1010] p-6 sm:p-9">
      <ShieldCheck className="mb-6 text-emerald-300" size={36}/>
      <p className="text-xs font-semibold uppercase tracking-widest text-emerald-300">Bot Solutions · Administração</p>
      <h1 className="mt-2 text-3xl font-bold">Epro Vendas</h1>
      <p className="mt-4 text-sm leading-6 text-zinc-300">Valide a conexão com a API e aplique a correção na Discloud. O bot pode reiniciar e enviar um aviso com @everyone no canal de logs. Mantenha esta aba aberta durante o teste.</p>
      <button type="button" disabled={busy} onClick={start} className="mt-6 w-full rounded-xl bg-emerald-300 px-4 py-3 font-semibold text-black disabled:opacity-60">{busy?"Verificando…":"Corrigir conexão 401"}</button>
      <p role="status" className="mt-4 text-sm leading-6 text-zinc-200">{message}</p>
      {login && <a className="mt-3 block text-emerald-300 underline" href="/login" target="_blank" rel="noopener noreferrer">Entrar na conta administradora</a>}
    </div>
  </section>;
}
