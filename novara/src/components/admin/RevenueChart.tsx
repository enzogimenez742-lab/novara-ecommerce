import { useState } from 'react';
import { currency } from '@/lib/money';
import type { DayPoint } from '@/lib/analytics';

/** Gráfico de barras en SVG con tooltip accesible. Sin dependencias externas. */
export function RevenueChart({ data }: { data: DayPoint[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.revenue));
  const width = 720;
  const height = 220;
  const pad = 28;
  const barW = (width - pad * 2) / data.length;
  const total = data.reduce((s, d) => s + d.revenue, 0);

  if (total === 0) {
    return (
      <div className="flex h-56 items-center justify-center rounded-2xl border border-dashed border-neutral-300 text-sm text-ink-500">
        Todavía no hay ventas en este período.
      </div>
    );
  }

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Facturación de los últimos ${data.length} días`} className="h-auto w-full">
        <line x1={pad} x2={width - pad} y1={height - pad} y2={height - pad} className="stroke-neutral-200" />
        {data.map((d, i) => {
          const h = ((height - pad * 2) * d.revenue) / max;
          const x = pad + i * barW + barW * 0.15;
          const y = height - pad - h;
          return (
            <g key={d.date} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onPointerDown={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={0} aria-label={`${d.date}: ${currency.format(d.revenue)}, ${d.orders} pedidos`}>
              <rect x={pad + i * barW} y={pad} width={barW} height={height - pad * 2} fill="transparent" />
              <rect
                x={x}
                y={y}
                width={barW * 0.7}
                height={Math.max(h, d.revenue > 0 ? 2 : 0)}
                rx={4}
                className={hover === i ? 'fill-violet-700 transition-colors' : 'fill-violet-400 transition-colors'}
              />
            </g>
          );
        })}
      </svg>
      {hover !== null && (
        <div className="pointer-events-none absolute right-2 top-2 rounded-xl bg-ink-900 px-3 py-2 text-xs text-white shadow-lift">
          <p className="font-semibold">{currency.format(data[hover].revenue)}</p>
          <p className="text-white/70">{data[hover].date} · {data[hover].orders} pedidos</p>
        </div>
      )}
    </div>
  );
}
