"use client";

import { CheckCircle2, QrCode } from "lucide-react";

export type PaymentMethod = "pix";

export function PaymentMethodSelector({ value }: {
  value: PaymentMethod;
  onChange: (method: PaymentMethod) => void;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-emerald-300/30 bg-emerald-300/5 p-4">
      <QrCode aria-hidden size={26} className="shrink-0 text-emerald-300" />
      <div className="flex-1">
        <p className="text-sm font-semibold">{value.toUpperCase()} · Bot Solutions Wallet</p>
        <p className="mt-1 text-xs leading-5 text-foreground/70">Pague com o QR Code ou Pix Copia e Cola. A confirmação é automática.</p>
      </div>
      <CheckCircle2 aria-hidden size={20} className="shrink-0 text-emerald-300" />
    </div>
  );
}
