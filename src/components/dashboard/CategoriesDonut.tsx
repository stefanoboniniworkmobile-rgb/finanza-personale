"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { CategorySlice } from "@/lib/dashboard";
import { fmtN, fmtPeriodLabel, parsePeriod } from "@/lib/format";

const PALETTE = ["#635bff", "#00a663", "#bf6a02", "#df1b41", "#06b6d4", "#a855f7", "#94a3b8"];

type Mode = "expense" | "income";

/** Link alla pagina Movimenti filtrata per questa voce (categoria + periodo + tipo). */
function sliceHref(s: CategorySlice, mode: Mode, period: string): string {
  const p = new URLSearchParams({ period, tipo: mode });
  if (s.isOther) {
    // "Altre" = tutte le categorie oltre le top 6 → filtra sull'elenco dei loro id.
    if (s.hiddenIds && s.hiddenIds.length > 0) p.set("cats", s.hiddenIds.join(","));
  } else if (s.categoryId) {
    p.set("cat", s.categoryId);
  }
  return `/movimenti?${p.toString()}`;
}

export function CategoriesDonut({
  expenseSlices,
  incomeSlices,
  totalUscite,
  totalEntrate,
  period,
}: {
  expenseSlices: CategorySlice[];
  incomeSlices: CategorySlice[];
  totalUscite: number;
  totalEntrate: number;
  period: string;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("expense");

  const isExpense = mode === "expense";
  const slices = isExpense ? expenseSlices : incomeSlices;
  const total = isExpense ? totalUscite : totalEntrate;
  const centerLabel = isExpense ? "Uscite" : "Entrate";
  const emptyLabel = isExpense ? "Nessuna uscita" : "Nessuna entrata";

  const colored = slices.map((s, i) => ({
    ...s,
    color: s.isOther ? "#94a3b8" : PALETTE[i] ?? "#94a3b8",
  }));

  return (
    <div className="panel p-4 flex flex-col h-full">
      <div className="flex items-start justify-between mb-2 gap-2">
        <div className="min-w-0">
          <div className="font-semibold text-sm">
            Composizione {isExpense ? "uscite" : "entrate"}
          </div>
          <div className="text-xs text-sub">
            {(() => {
              const { from, to } = parsePeriod(period);
              return fmtPeriodLabel(from, to);
            })()}{" "}
            · top 6 categorie
          </div>
        </div>
        {/* Toggle Uscite / Entrate */}
        <div className="seg shrink-0">
          <button
            type="button"
            className={isExpense ? "active" : ""}
            onClick={() => setMode("expense")}
          >
            Uscite
          </button>
          <button
            type="button"
            className={!isExpense ? "active" : ""}
            onClick={() => setMode("income")}
          >
            Entrate
          </button>
        </div>
      </div>

      <div className="flex justify-center">
        <div className="relative" style={{ width: 150, height: 150 }}>
          {total > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={colored}
                  dataKey="amount"
                  nameKey="name"
                  innerRadius={48}
                  outerRadius={72}
                  paddingAngle={1}
                  stroke="#fff"
                  strokeWidth={2}
                  onClick={(d: any) => {
                    const s: CategorySlice = d?.payload?.payload ?? d?.payload ?? d;
                    if (s) router.push(sliceHref(s, mode, period));
                  }}
                  style={{ cursor: "pointer" }}
                >
                  {colored.map((s, i) => (
                    <Cell key={i} fill={s.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: "#fff",
                    border: "1px solid #e3e8ee",
                    borderRadius: 6,
                    fontSize: 12,
                  }}
                  formatter={(value: any) => [fmtN(Number(value)) + " €", ""]}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="absolute inset-0 grid place-items-center text-xs text-sub">
              {emptyLabel}
            </div>
          )}
          <div className="absolute inset-0 grid place-items-center text-center pointer-events-none">
            <div>
              <div className="text-[9px] text-sub uppercase tracking-wider">
                {centerLabel}
              </div>
              <div className="font-semibold num text-sm leading-tight">
                {fmtN(total)} €
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-3 space-y-0.5 text-[11px] flex-1 min-w-0">
        {colored.map((s) => (
          <Link
            key={s.name}
            href={sliceHref(s, mode, period)}
            className={`flex items-center gap-2 min-w-0 rounded px-1 -mx-1 py-0.5 hover:bg-bg transition-colors ${
              s.isOther ? "pt-1 mt-1 border-t border-line2" : ""
            }`}
            title={
              s.isOther
                ? s.hidden?.join(", ")
                : `Vedi i movimenti di "${s.name}"`
            }
          >
            <span
              className="w-2 h-2 rounded-sm shrink-0"
              style={{ background: s.color }}
            />
            <span className={`flex-1 truncate ${s.isOther ? "text-sub italic" : ""}`}>
              {s.name}
            </span>
            <span className="num-mono text-sub shrink-0">{fmtN(s.amount)} €</span>
            <span
              className="num-mono text-ink2 shrink-0 text-right"
              style={{ width: 34 }}
            >
              {(s.pct * 100).toFixed(0)}%
            </span>
          </Link>
        ))}
        {colored.length === 0 && (
          <div className="text-sub text-center py-4">{emptyLabel}</div>
        )}
      </div>
    </div>
  );
}
