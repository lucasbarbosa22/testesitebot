"use client";
import { useParams } from "next/navigation";
import { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Download,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import modules from "@/config/modules.json";

type Value = string | number | boolean | null;
type Values = Record<string, Value>;
type Field = {
  key: string;
  label: string;
  initial: Value;
  min?: number;
  max?: number;
};
type Result = {
  values?: Values;
  metrics?: Values;
  settings?: Record<string, Values>;
  exists?: boolean;
};
function download(data: object, name: string) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function ModulePanel({ section }: { section: keyof typeof modules }) {
  const { id } = useParams<{ id: string }>(),
    base = "/dashboard/app/" + id;
  const spec = modules[section],
    fields: Field[] = spec.fields;
  const [values, setValues] = useState<Values>({}),
    [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const [retry, refresh] = useState(0),
    [offline, setOffline] = useState(false);
  const url = "/api/apps/" + id + "/panel/" + section;
  useEffect(() => {
    const ac = new AbortController();
    setError("");
    setMessage("");
    setOffline(false);
    setResult(null);
    (async () => {
      const r = await fetch(url, { cache: "no-store", signal: ac.signal });
      if (r.status === 404 || r.status === 405) {
        const info = await fetch("/api/apps/" + id + "/info", {
          cache: "no-store",
          signal: ac.signal,
        });
        if (!info.ok)
          throw Error("Confira sua sessão e o acesso a esta aplicação.");
        const { application: app } = await info.json();
        const initial = Object.fromEntries(
          fields.map((f) => [f.key, f.initial]),
        );
        if (ac.signal.aborted) return;
        setOffline(true);
        setResult({
          values: initial,
          settings: {
            aplicacao: {
              nome: app.name,
              plano: app.plan?.name,
              servidor: app.bot?.server,
              bot: app.bot?.id,
            },
          },
        });
        setValues(initial);
        return;
      }
      const data = await r.json().catch(() => ({}));
      if (!r.ok)
        throw Error(data.error || "Serviço indisponível. Tente novamente.");
      if (!ac.signal.aborted) {
        setResult(data);
        setValues(data.values || {});
      }
    })().catch((e) => {
      if (!ac.signal.aborted) setError(e.message);
    });
    return () => ac.abort();
  }, [url, retry, id, fields]);
  const changes = Object.fromEntries(
    Object.entries(values).filter(([k, v]) => result?.values?.[k] !== v),
  );
  async function save() {
    setMessage("");
    setBusy(true);
    try {
      const r = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changes),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok || !data.ok)
        throw Error(data.error || "Não foi possível salvar.");
      setResult({ ...result, values });
      setMessage(
        "Configuração salva. O bot pode levar até 30 segundos para atualizar o cache.",
      );
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Erro ao salvar.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mx-auto max-w-5xl p-5 sm:p-9 lg:p-12">
      <Link
        href={base + "/overview"}
        className="inline-flex items-center gap-2 text-sm text-foreground/65 hover:text-primary"
      >
        <ArrowLeft size={15} /> Visão geral
      </Link>
      <div className="mt-7 flex items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">{spec.title}</h1>
        <button
          title="Atualizar dados"
          aria-label="Atualizar dados"
          disabled={busy}
          onClick={() => {
            if (
              !Object.keys(changes).length ||
              confirm("Descartar as alterações e atualizar?")
            )
              refresh((n) => n + 1);
          }}
          className="rounded-xl p-3 bg-white/5 cursor-pointer"
        >
          <RefreshCw size={16} />
        </button>
      </div>
      <p className="mt-2 text-sm text-foreground/65">{spec.description}</p>
      {error && (
        <p className="mt-6 text-danger" role="alert">
          {error}
        </p>
      )}
      {!result && !error && (
        <p role="status" className="mt-6 text-foreground/60">
          Consultando a aplicação…
        </p>
      )}
      {offline && (
        <div className="flex gap-3 my-6 rounded-xl border border-amber-300/20 bg-amber-300/5 p-4 text-sm text-amber-100">
          <AlertCircle size={18} className="shrink-0" />
          <div>
            <strong>Sincronização pendente</strong>
            <p className="mt-1">
              {fields.length
                ? "Você pode preparar e baixar um modelo. Os campos mostram valores iniciais, sem alterar o bot."
                : section === "backup"
                  ? "A exportação atual inclui apenas os dados básicos da aplicação."
                  : "Os dados ainda não estão disponíveis."}{" "}
              A sincronização requer a nova API na Discloud.
            </p>
          </div>
        </div>
      )}
      {result && fields.length > 0 && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (offline) download({ [section]: values }, "modelo-" + section);
            else save();
          }}
          className="mt-6 rounded-2xl bg-white/[.025] border border-white/10 p-5 md:p-7"
        >
          <fieldset disabled={busy} className="grid sm:grid-cols-2 gap-5">
            {fields.map((f) => (
              <label
                key={f.key}
                className="flex flex-col gap-2 text-sm font-medium"
              >
                {f.label}
                {typeof f.initial === "boolean" ? (
                  <span className="flex items-center gap-3 h-11">
                    <input
                      type="checkbox"
                      className="size-5 accent-primary"
                      checked={values[f.key] === true}
                      onChange={(e) => {
                        setMessage("");
                        setValues({ ...values, [f.key]: e.target.checked });
                      }}
                    />
                    {values[f.key] ? "Ativo" : "Desativado"}
                  </span>
                ) : (
                  <input
                    className="bg-black/30 border border-white/15 rounded-xl p-3 w-full text-sm focus:border-primary"
                    value={String(values[f.key] ?? "")}
                    placeholder={f.initial === null ? "ID do Discord" : f.label}
                    type={typeof f.initial === "number" ? "number" : "text"}
                    min={f.min}
                    max={f.max}
                    maxLength={f.initial === null ? 20 : 1000}
                    inputMode={f.initial === null ? "numeric" : undefined}
                    pattern={f.initial === null ? "[0-9]{17,20}" : undefined}
                    required={f.initial !== null}
                    onChange={(e) => {
                      const v = e.target.value;
                      setMessage("");
                      setValues({
                        ...values,
                        [f.key]: !v
                          ? null
                          : typeof f.initial === "number"
                            ? Number(v)
                            : v,
                      });
                    }}
                  />
                )}
              </label>
            ))}
          </fieldset>
          <div className="mt-7 flex flex-wrap items-center gap-4">
            <button
              disabled={busy || (!offline && !Object.keys(changes).length)}
              className="bs-cta"
            >
              {offline
                ? "Baixar modelo"
                : busy
                  ? "Salvando…"
                  : "Salvar alterações"}
              <ArrowRight size={16} />
            </button>
            <span className="text-sm" role="status">
              {message}
            </span>
          </div>
        </form>
      )}
      {result && section === "backup" && (
        <button
          className="bs-cta mt-6"
          onClick={() => download(result.settings || {}, "bot-solutions-" + id)}
        >
          <Download size={17} />
          {offline ? "Baixar dados básicos" : "Baixar configurações"}
        </button>
      )}
      {result &&
        !offline &&
        !fields.length &&
        section !== "backup" &&
        (result.exists === false ? (
          <p className="mt-7 text-foreground/65">
            O bot ainda não registrou dados nesta seção.
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
            {Object.entries(result.metrics || {}).map(([key, v]) => (
              <div
                key={key}
                className="rounded-2xl border border-white/10 bg-white/[.03] p-5"
              >
                <p className="capitalize text-foreground/60 text-sm">{key}</p>
                <strong className="block mt-2 text-xl">{String(v)}</strong>
              </div>
            ))}
          </div>
        ))}
    </div>
  );
}
