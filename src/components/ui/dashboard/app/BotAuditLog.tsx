"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { History } from "lucide-react";
const actions: Record<string, string> = {
  start: "Início",
  stop: "Parada",
  restart: "Reinício",
  bot: "Dados do bot",
  settings: "Hospedagem",
  customization: "Personalização",
  panel: "Configuração",
  "transfer-owner": "Proprietário",
};
type Event = {
  _id: string;
  createdAt: string;
  action: string;
  actorId: string;
  metadata?: { section?: string; fields?: string[] };
};
export function BotAuditLog() {
  const { id } = useParams<{ id: string }>();
  const [rows, setRows] = useState<Event[]>([]);
  const [note, setNote] = useState("Consultando histórico…");
  useEffect(() => {
    const ac = new AbortController();
    fetch("/api/apps/" + id + "/panel/audit", {
      signal: ac.signal,
      cache: "no-store",
    })
      .then(async (r) => {
        if (!r.ok)
          throw Error(
            r.status === 404
              ? "O histórico ficará disponível após a atualização da API."
              : r.status === 403
                ? "Histórico disponível apenas ao proprietário."
                : "Histórico indisponível.",
          );
        const { events } = await r.json();
        if (!ac.signal.aborted) {
          setRows(events);
          setNote(events.length ? "" : "Nenhuma alteração registrada.");
        }
      })
      .catch((e) => {
        if (!ac.signal.aborted) setNote(e.message);
      });
    return () => ac.abort();
  }, [id]);
  return (
    <section>
      <h2 className="font-semibold flex items-center gap-2">
        <History size={17} className="text-primary" />
        Registro de auditoria
      </h2>
      <p className="text-xs mt-2 text-foreground/60">
        {note || "Últimas 30 ações registradas nesta aplicação"}
      </p>
      <ul className="divide-y divide-white/10 max-h-80 overflow-auto">
        {rows.map((e) => (
          <li
            key={e._id}
            className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm"
          >
            <div>
              {e.metadata?.section || actions[e.action] || e.action}
              <small className="block text-foreground/60">
                Conta {e.actorId}
              </small>
            </div>
            <time className="text-foreground/60">
              {new Date(e.createdAt).toLocaleString("pt-BR")}
            </time>
          </li>
        ))}
      </ul>
    </section>
  );
}
