import type { Application } from "@/types/application";
import { strToU8, zipSync } from "fflate";
import installer from "./panel-installer.json";

export async function repairBot(app: Application, progress: (message:string)=>void) {
  const path = "/api/admin/applications/"+encodeURIComponent(app._id);
  const get = async (url:string, init:RequestInit={})=>{
    const r = await fetch(url,{cache:"no-store",redirect:"error",signal:AbortSignal.timeout(45000),...init});
    if (!r.ok) throw new Error("Falha HTTP "+r.status+" ao consultar "+url.split("/").pop()+". Confira o painel e os logs antes de repetir.");
    return r.json();
  };
  progress("Conferindo o cadastro e a instalação na Discloud…");
  const {application,botConfig,discloudInfo}=await get(path);
  const appId=app.hosting?.appId;
  const botID=app.botID;
  const owner=application?.userId?.discordId;
  if (!botID || !/^[a-zA-Z0-9_-]{1,120}$/.test(botID) || !appId ||
      application?._id!==app._id || application?.hosting?.appId!==appId ||
      String(discloudInfo?.id)!==appId || application.botID!==botID ||
      !/^Epro Vendas\b/i.test(application.name) || application.isDeleted || application.isBlocked ||
      botConfig?.botID!==botID || !botConfig.botToken || !owner)
    throw Error("Não foi possível confirmar a instalação do Epro Vendas. Nenhum arquivo enviado.");
  const info=await get("/api/bot/"+botID+"/info",{headers:{Authorization:botConfig.botToken},credentials:"omit"});
  if(info.owner!==owner || !info.token || !info.id || !info.server)
    throw Error("Confira proprietário, bot e servidor no painel Restrito. Nenhum arquivo enviado.");
  const marker=crypto.randomUUID();
  const archive=zipSync({
    "panel_settings.py":strToU8(installer),
    "epro_binding.json":strToU8(JSON.stringify({botID,owner,botToken:botConfig.botToken,marker}))
  });
  const body=new FormData();
  body.append("appId",appId);
  body.append("file",new Blob([new Uint8Array(archive)],{type:"application/zip"}),"vinculo.zip");
  progress("Chave aceita pela API. Enviando a correção para "+appId+"…");
  const result=await get("/api/admin/updates/commit-single",{method:"POST",body});
  if(!result.success || String(result.data?.appId)!==appId)throw Error("A Discloud não confirmou a atualização.");
  progress("Atualização enviada. Aguardando os logs desta inicialização…");
  let readyAt=0;
  for(let n=0;n<12;n++){
    await new Promise(resolve=>setTimeout(resolve,10000));
    const logs=String((await get(path+"/logs")).logs||"");
    const offset=logs.lastIndexOf(marker);
    if(offset<0)continue;
    if(logs.indexOf(marker)!==offset)throw Error("O bot reiniciou novamente. Confira os registros da Discloud.");
    const tail=logs.slice(offset);
    if(/HTTP 401|Acesso recusado|Vínculo recusado|ERRO FATAL|LoginFailure|Banco indisponível/i.test(tail))
      throw Error("O bot encontrou um erro após a atualização. Consulte os logs desta instalação.");
    if(!tail.includes("Vínculo Epro confirmado"))continue;
    if(!tail.includes("[STARTUP] Bot:")){
      progress("API autenticada. Aguardando a conexão com o Discord…");
      continue;
    }
    if(!readyAt)readyAt=Date.now();
    progress("Discord conectado. Conferindo a estabilidade por 40 segundos…");
    if(Date.now()-readyAt>=40000 && tail.indexOf("[STARTUP] Bot:")===tail.lastIndexOf("[STARTUP] Bot:")){
      const latest=await get(path);
      if(latest.application?.hosting?.appId===appId && latest.discloudStatus?.running===true){
        progress("Online na Discloud. Discord conectado e sem erro 401 nos novos logs.");
        return;
      }
    }
  }
  throw Error("Correção enviada. Os logs ainda não confirmam uma conexão estável. Verifique a Discloud.");
}
