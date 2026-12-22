"use client";

import { useEffect, useMemo, useState } from "react";

export type PaymentStatus = "pending" | "approved" | "cancelled";

export type PaymentData = {
  id: string;
  plan: { id: string; name: string; price: number; months?: number | null };
  coupon: { code: string; discountPercent: number } | null;
  priceFinal: number;
  applicationId?: string;
  status: PaymentStatus;
  qr_code_base64: string;
  qr_code_text: string;
  expiresAt: string;
  createdAt?: string;
};

export function usePayment(paymentId: string) {
  const [data, setData] = useState<PaymentData | null>(null);
  const [status, setStatus] = useState<PaymentStatus>("pending");
  const [expiresAt, setExpiresAt] = useState<number>(Date.now() + 10 * 60 * 1000);
  const [now, setNow] = useState<number>(Date.now());

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  // Time calculations
  const secondsLeft = useMemo(() => {
    const diff = Math.max(0, Math.floor((expiresAt - now) / 1000));
    return diff;
  }, [expiresAt, now]);

  const progress = useMemo(() => {
    const total = 10 * 60; // 10 minutes in seconds
    const clamped = Math.max(0, Math.min(total, secondsLeft));
    return 100 - Math.round((clamped / total) * 100);
  }, [secondsLeft]);

  const imgSrc = useMemo(() => {
    const s = data?.qr_code_base64 || "";
    if (!s) return "";
    return s.startsWith("data:") ? s : `data:image/png;base64,${s}`;
  }, [data?.qr_code_base64]);

  const isExpired = status !== "approved" && secondsLeft <= 0;

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setLoadError(null);
      try {
        const res = await fetch(`/api/payment/${paymentId}/status`, {
          credentials: "include",
          cache: "no-store",
          headers: { accept: "application/json" },
        });
        if (res.status === 404 || res.status === 403) {
          setNotFound(true);
          return;
        }
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.id) throw new Error(json?.error || "Falha ao carregar pagamento");
        if (cancelled) return;
        setData(json as PaymentData);
        setStatus((json as PaymentData).status);
        setExpiresAt(new Date((json as PaymentData).expiresAt).getTime());
      } catch (err: any) {
        if (!cancelled) setLoadError(String(err?.message || "Erro inesperado"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [paymentId]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // Uma consulta por vez. O servidor confirma a aprovação e a expiração.
  useEffect(() => {
    const id = data?.id;
    if (!id || status !== "pending") return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const controller = new AbortController();
    async function poll() {
      try {
        const res = await fetch("/api/payment/" + id + "/status", {
          credentials: "include", cache: "no-store", signal: controller.signal,
        });
        if (res.status === 401 || res.status === 403 || res.status === 404) {
          if (!stopped) setLoadError("Entre novamente para consultar este PIX.");
          return;
        }
        if (!res.ok) throw Error();
        const next: PaymentData = await res.json();
        if (stopped || next.id !== id) return;
        setData(next);
        setStatus(next.status);
        setExpiresAt(new Date(next.expiresAt).getTime());
        if (next.status !== "pending") return;
      } catch {
        if (stopped) return;
      }
      if (!stopped) timer = setTimeout(poll, isExpired ? 15000 : 5000);
    }
    timer = setTimeout(poll, 5000);
    return () => { stopped = true; clearTimeout(timer); controller.abort(); };
  }, [data?.id, status, isExpired]);

  return {
    data,
    status,
    loading,
    loadError,
    notFound,
    secondsLeft,
    progress,
    minutes: Math.floor(secondsLeft / 60),
    seconds: secondsLeft % 60,
    imgSrc,
    isExpired,
  };
}


