// Status mapping helpers
export type HostingStatus = string | null | undefined;

export function getHostingStatusDisplay(status?: HostingStatus): { label: string; dotClass: string; animated?: boolean } {
  const normalized = (status || "").toString().trim().toLowerCase();
  if (!normalized) return { label: "Não encontrado", dotClass: "bg-gray-400" };
  if (["running", "online", "on", "active"].includes(normalized)) {
    return { label: "Online", dotClass: "bg-green-500/80" };
  }
  if (["restarting", "reiniciando"].includes(normalized)) {
    return { label: "Reiniciando", dotClass: "bg-yellow-500/80", animated: true };
  }
  if (["stopped", "offline", "off", "shutdown", "stopping", "erro", "error"].includes(normalized)) {
    return { label: "Offline", dotClass: "bg-red-500/80" };
  }
  return { label: "Não encontrado", dotClass: "bg-gray-400" };
}



export function getBotStatusDisplay(app?: {
  hosting?: { status?: HostingStatus; discordState?: string; lastSeenAt?: string | null };
  bot?: { configured?: boolean; server?: string | null };
} | null): ReturnType<typeof getHostingStatusDisplay> {
  const host = app?.hosting;
  const state = host?.status?.trim().toLowerCase() || "";
  const warn = (label:string) => ({label, dotClass:"bg-amber-400"});
  if (!app) return warn("Verificando");
  if (app.bot?.configured === false) return warn("Sem token");
  if (app.bot?.configured && !app.bot.server) return warn("Sem servidor");
  if (["offline","off","stopped","shutdown","stopping","error","erro"].includes(state)) return getHostingStatusDisplay(state);
  if (["restarting","reiniciando"].includes(state)) return getHostingStatusDisplay(state);
  if (host?.discordState === "offline") return getHostingStatusDisplay("offline");
  if (host?.discordState === "guild_missing") return warn("Fora do servidor");
  const age = Date.now() - Date.parse(host?.lastSeenAt || "");
  if (host?.discordState === "ready" && age >= -15000 && age < 90000) return getHostingStatusDisplay("online");
  if (host?.discordState === "stale" || age >= 90000) return warn("Sem sinal");
  return warn("A confirmar");
}
