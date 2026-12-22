import Link from "next/link";
import {
  ArrowRight,
  Check,
  ShoppingBag,
  Headphones,
  ShieldCheck,
} from "lucide-react";

export function Hero() {
  return (
    <section className="bs-hero">
      <div className="relative">
        <Link href="/modules" className="bs-badge">
          <span /> Automação para Discord <ArrowRight size={14} />
        </Link>
        <h1>
          Sua loja no Discord.
          <br />
          <em>No seu controle.</em>
        </h1>
        <p>
          Venda produtos, acompanhe pedidos e atenda sua comunidade. Gerencie
          seus bots em um só painel.
        </p>
        <div className="flex gap-3 flex-wrap mt-8">
          <Link className="bs-cta" href="/dashboard">
            Abrir painel <ArrowRight size={18} />
          </Link>
          <Link className="bs-cta secondary" href="/pricing">
            Ver planos
          </Link>
        </div>
      </div>
      <div className="bs-demo" aria-label="Exemplo de uma venda automática">
        <div className="flex items-center gap-3">
          <img src="/brand.svg" width="38" height="38" alt="" />
          <div>
            <strong>Bot Solutions</strong>
            <div className="text-xs text-white/55">Exemplo de automação</div>
          </div>
          <span className="ml-auto text-xs text-primary"># vendas</span>
        </div>
        <div className="bs-receipt">
          <div className="flex items-center gap-2 text-primary text-sm font-semibold">
            <Check size={17} /> Pagamento aprovado
          </div>
          <div className="flex justify-between items-center mt-5">
            <div>
              <strong>Plano Pro</strong>
              <p className="text-xs mt-1 text-white/55">Acesso por 30 dias</p>
            </div>
            <ShoppingBag size={28} className="text-white/70" />
          </div>
          <div className="bs-flow">
            {["Pedido", "Pagamento", "Entrega"].map((x) => (
              <span key={x}>
                <Check size={14} />
                {x}
              </span>
            ))}
          </div>
        </div>
        <div className="flex justify-between gap-2 text-xs text-white/65 px-1">
          <span className="inline-flex gap-2 items-center">
            <ShieldCheck size={16} /> Entrega automática
          </span>
          <span className="inline-flex gap-2 items-center">
            <Headphones size={16} /> Suporte por ticket
          </span>
        </div>
      </div>
    </section>
  );
}
