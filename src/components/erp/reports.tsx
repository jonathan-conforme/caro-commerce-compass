import { useMemo, useState } from "react";
import {
  FileText,
  Download,
  Printer,
  DollarSign,
  ShoppingBag,
  Receipt,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Choice, PageHeading, Empty } from "./shared";
import { useData } from "./provider";
import { money } from "@/lib/erp-data";
import { BRANCHES, payrollStore, useStore } from "@/lib/demo-store";
import {
  CHANNELS,
  ORDER_STATUSES,
  buildReport,
  downloadCsv,
  reportBranchIds,
  reportCsv,
  type BranchReport,
  type ReportFilters,
} from "@/lib/reports";

const initialFilters: ReportFilters = {
  from: "2026-12-01",
  to: "2026-12-31",
  branch: "all",
  channel: "all",
  status: "all",
};
const fmtDate = (iso: string) =>
  iso
    ? new Date(iso + "T12:00:00").toLocaleDateString("es-EC", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

export function ReportsPage() {
  const data = useData();
  const payroll = useStore(payrollStore);
  const [f, setF] = useState<ReportFilters>(initialFilters);
  const [open, setOpen] = useState<string | null>(null);
  const set = (patch: Partial<ReportFilters>) => setF((prev) => ({ ...prev, ...patch }));

  const reports = useMemo(
    () => reportBranchIds(f).map((id) => buildReport(data, payroll, f, id)),
    [data, payroll, f],
  );
  const total = useMemo(() => buildReport(data, payroll, f, "all"), [data, payroll, f]);
  const openReport = useMemo(
    () => (open ? buildReport(data, payroll, f, open) : null),
    [open, data, payroll, f],
  );
  const rangeInvalid = Boolean(f.from && f.to && f.from > f.to);

  const channelRows = reports.flatMap((r) => r.channels.map((c) => ({ branch: r.name, ...c })));

  return (
    <>
      <PageHeading
        title="Reportes"
        description="Compara el desempeño de cada sucursal y comparte un reporte limpio en segundos."
        action="Abrir reporte"
        onAction={() => setOpen(f.branch)}
      />
      <section className="panel report-filters">
        <label className="form-field">
          Desde
          <input
            type="date"
            value={f.from}
            max={f.to || undefined}
            onChange={(e) => set({ from: e.target.value })}
          />
        </label>
        <label className="form-field">
          Hasta
          <input
            type="date"
            value={f.to}
            min={f.from || undefined}
            onChange={(e) => set({ to: e.target.value })}
          />
        </label>
        <label className="form-field">
          Sucursal
          <Choice
            value={f.branch}
            onChange={(v) => set({ branch: v })}
            options={[
              { value: "all", label: "Todas" },
              ...BRANCHES.map((b) => ({ value: b.id, label: b.name })),
            ]}
            label="Sucursal"
          />
        </label>
        <label className="form-field">
          Canal
          <Choice
            value={f.channel}
            onChange={(v) => set({ channel: v })}
            options={[
              { value: "all", label: "Todos" },
              ...CHANNELS.map((c) => ({ value: c, label: c })),
            ]}
            label="Canal"
          />
        </label>
        <label className="form-field">
          Estado
          <Choice
            value={f.status}
            onChange={(v) => set({ status: v })}
            options={[
              { value: "all", label: "Todos" },
              ...ORDER_STATUSES.map((s) => ({ value: s, label: s })),
            ]}
            label="Estado"
          />
        </label>
        <button className="btn" onClick={() => setF(initialFilters)}>
          Limpiar filtros
        </button>
      </section>
      {rangeInvalid && (
        <p className="form-note report-warning">
          La fecha inicial es posterior a la final; ajusta el rango para ver resultados.
        </p>
      )}

      <div className="report-cards">
        {reports.map((r) => (
          <article className="panel report-card" key={r.branchId}>
            <div className="report-card-head">
              <h2>{r.name}</h2>
              <button className="btn" onClick={() => setOpen(r.branchId)}>
                <FileText size={14} />
                Ver reporte
              </button>
            </div>
            <dl>
              <div>
                <dt>Ventas totales</dt>
                <dd>{money(r.sales)}</dd>
              </div>
              <div>
                <dt>Pedidos</dt>
                <dd>{r.orders}</dd>
              </div>
              <div>
                <dt>Ticket promedio</dt>
                <dd>{money(r.ticket)}</dd>
              </div>
              <div>
                <dt>Gastos / nómina</dt>
                <dd>{money(r.totalExpenses)}</dd>
              </div>
            </dl>
            <div className={"report-margin " + (r.margin < 0 ? "negative" : "")}>
              <span>Margen estimado</span>
              <strong>{money(r.margin)}</strong>
              <small>{r.marginPct}% de las ventas</small>
            </div>
          </article>
        ))}
      </div>

      <section className="panel listing-panel no-top-margin">
        <div className="panel-title">
          <div>
            <h2>Resumen por sucursal y canal</h2>
            <p>Ventas consideradas: pedidos pagados y entregados.</p>
          </div>
          <span className="result-count">{total.orders} pedidos en el período</span>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {["Sucursal", "Canal", "Pedidos", "Ventas", "Ticket promedio", "% de ventas"].map(
                  (h) => (
                    <th key={h}>{h}</th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {channelRows.map((r) => (
                <tr key={r.branch + r.channel}>
                  <td>
                    <strong>{r.branch}</strong>
                  </td>
                  <td>{r.channel}</td>
                  <td>{r.orders}</td>
                  <td>
                    <strong>{money(r.sales)}</strong>
                  </td>
                  <td>{money(r.ticket)}</td>
                  <td>{r.share}%</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={2}>
                  <strong>Total consolidado</strong>
                </td>
                <td>
                  <strong>{total.orders}</strong>
                </td>
                <td>
                  <strong>{money(total.sales)}</strong>
                </td>
                <td>
                  <strong>{money(total.ticket)}</strong>
                </td>
                <td>—</td>
              </tr>
            </tfoot>
          </table>
        </div>
        {!channelRows.length && <Empty text="No hay datos para estos filtros." />}
      </section>

      <Sheet open={Boolean(open)} onOpenChange={(v) => !v && setOpen(null)}>
        <SheetContent side="right" className="drawer report-print sm:max-w-2xl">
          {openReport && <ReportPreview report={openReport} filters={f} />}
        </SheetContent>
      </Sheet>
    </>
  );
}

function ReportPreview({
  report: r,
  filters: f,
}: {
  report: BranchReport;
  filters: ReportFilters;
}) {
  const kpis = [
    { label: "Ventas totales", value: money(r.sales), icon: DollarSign },
    { label: "Pedidos", value: String(r.orders), icon: ShoppingBag },
    { label: "Ticket promedio", value: money(r.ticket), icon: Receipt },
    { label: "Gastos operativos", value: money(r.operatingExpenses), icon: Wallet },
    { label: "Nómina pagada", value: money(r.payroll), icon: Wallet },
    { label: "Margen estimado", value: money(r.margin), icon: TrendingUp },
  ];
  const maxExpense = Math.max(1, ...r.expensesByCategory.map((c) => c.amount));
  const generated = new Date().toLocaleString("es-EC", { dateStyle: "long", timeStyle: "short" });

  function exportCsv() {
    const slug = r.branchId === "all" ? "todas" : r.name.toLowerCase().replaceAll(" ", "-");
    downloadCsv(
      `reporte-caroby-${slug}-${f.from || "inicio"}_${f.to || "hoy"}.csv`,
      reportCsv(r, f),
    );
    toast.success("Reporte CSV descargado.");
  }

  return (
    <>
      <SheetHeader className="report-head">
        <div className="eyebrow">CARO BY</div>
        <SheetTitle>Caro by — Reporte de Sucursal</SheetTitle>
        <SheetDescription>
          {r.name} · {fmtDate(f.from)} al {fmtDate(f.to)} · Canal:{" "}
          {f.channel === "all" ? "Todos" : f.channel} · Estado:{" "}
          {f.status === "all" ? "Todos" : f.status}
        </SheetDescription>
      </SheetHeader>

      <div className="report-actions no-print">
        <button className="btn" onClick={exportCsv}>
          <Download size={15} />
          Exportar CSV
        </button>
        <button className="btn primary" onClick={() => window.print()}>
          <Printer size={15} />
          Imprimir / Guardar PDF
        </button>
      </div>

      <div className="report-kpis">
        {kpis.map(({ label, value, icon: Icon }) => (
          <div key={label} className="report-kpi">
            <span>
              <Icon size={14} />
              {label}
            </span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <div className={"report-margin " + (r.margin < 0 ? "negative" : "")}>
        <span>Margen estimado</span>
        <strong>{money(r.margin)}</strong>
        <small>{r.marginPct}% de las ventas · ventas − gastos operativos − nómina</small>
      </div>

      <h3 className="report-h">Ventas por canal</h3>
      <table className="report-table">
        <thead>
          <tr>
            <th>Canal</th>
            <th>Pedidos</th>
            <th>Ventas</th>
            <th>Ticket prom.</th>
            <th>% ventas</th>
          </tr>
        </thead>
        <tbody>
          {r.channels.map((c) => (
            <tr key={c.channel}>
              <td>
                <strong>{c.channel}</strong>
                <div className="bar">
                  <span style={{ width: c.share + "%" }} />
                </div>
              </td>
              <td>{c.orders}</td>
              <td>{money(c.sales)}</td>
              <td>{money(c.ticket)}</td>
              <td>{c.share}%</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3 className="report-h">Gastos y nómina</h3>
      {r.expensesByCategory.length ? (
        <ul className="expense-list">
          {r.expensesByCategory.map((c) => (
            <li key={c.category}>
              <div>
                <span>{c.category}</span>
                <strong>{money(c.amount)}</strong>
              </div>
              <div className="bar">
                <span style={{ width: Math.round((c.amount / maxExpense) * 100) + "%" }} />
              </div>
            </li>
          ))}
          <li className="expense-total">
            <div>
              <span>Total gastos y nómina</span>
              <strong>{money(r.totalExpenses)}</strong>
            </div>
          </li>
        </ul>
      ) : (
        <p className="form-note">Sin gastos ni nómina registrados en este período.</p>
      )}

      <p className="report-foot">Generado el {generated} · Datos de demostración · Caro by</p>
    </>
  );
}
