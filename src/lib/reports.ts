import { paid, type Bundle } from "@/lib/erp-data";
import {
  BRANCHES,
  branchName,
  employeeTotal,
  round2,
  PAYROLL_EXPENSE_PREFIX,
  type Employee,
} from "@/lib/demo-store";

export type ReportFilters = {
  from: string;
  to: string;
  branch: string;
  channel: string;
  status: string;
};
export const CHANNELS = ["WhatsApp", "Tienda"] as const;
export const ORDER_STATUSES = ["Pendiente", "Pagado", "Entregado", "Cancelado"] as const;

export type ChannelRow = {
  channel: string;
  orders: number;
  sales: number;
  ticket: number;
  share: number;
};
export type BranchReport = {
  branchId: string;
  name: string;
  orders: number;
  paidOrders: number;
  sales: number;
  ticket: number;
  operatingExpenses: number;
  payroll: number;
  totalExpenses: number;
  margin: number;
  marginPct: number;
  channels: ChannelRow[];
  expensesByCategory: { category: string; amount: number }[];
};

const day = (iso: string) => iso.slice(0, 10);
const inRange = (iso: string, f: ReportFilters) =>
  (!f.from || day(iso) >= f.from) && (!f.to || day(iso) <= f.to);

/** branchId = 'all' consolida todas las sucursales. */
export function buildReport(
  data: Bundle,
  payroll: Employee[],
  f: ReportFilters,
  branchId: string,
): BranchReport {
  const matchBranch = (id: string) => branchId === "all" || id === branchId;
  const orders = data.orders.filter(
    (o) =>
      matchBranch(o.branch_id) &&
      inRange(o.created_at, f) &&
      (f.channel === "all" || o.channel === f.channel) &&
      (f.status === "all" || o.status === f.status),
  );
  const paidOrders = orders.filter((o) => paid(o.status));
  const sales = round2(paidOrders.reduce((s, o) => s + o.total, 0));

  // La nómina pagada se toma del store local para no duplicarla con el gasto sincronizado.
  const expenses = data.expenses.filter(
    (e) =>
      !e.id.startsWith(PAYROLL_EXPENSE_PREFIX) &&
      matchBranch(e.branch_id) &&
      inRange(e.created_at, f),
  );
  const payrollPaid = payroll.filter(
    (e) => e.status === "Pagado" && e.paid_at && matchBranch(e.branch) && inRange(e.paid_at, f),
  );
  const operatingExpenses = round2(expenses.reduce((s, e) => s + e.amount, 0));
  const payrollTotal = round2(payrollPaid.reduce((s, e) => s + employeeTotal(e), 0));
  const totalExpenses = round2(operatingExpenses + payrollTotal);
  const margin = round2(sales - totalExpenses);

  const channels: ChannelRow[] = CHANNELS.filter((c) => f.channel === "all" || f.channel === c).map(
    (channel) => {
      const rows = orders.filter((o) => o.channel === channel);
      const paidRows = rows.filter((o) => paid(o.status));
      const channelSales = round2(paidRows.reduce((s, o) => s + o.total, 0));
      return {
        channel,
        orders: rows.length,
        sales: channelSales,
        ticket: paidRows.length ? round2(channelSales / paidRows.length) : 0,
        share: sales ? Math.round((channelSales / sales) * 100) : 0,
      };
    },
  );

  const byCategory = new Map<string, number>();
  for (const e of expenses)
    byCategory.set(e.category, (byCategory.get(e.category) ?? 0) + e.amount);
  if (payrollTotal > 0) byCategory.set("Nómina", (byCategory.get("Nómina") ?? 0) + payrollTotal);

  return {
    branchId,
    name: branchName(branchId) === "Todas" ? "Todas las sucursales" : branchName(branchId),
    orders: orders.length,
    paidOrders: paidOrders.length,
    sales,
    ticket: paidOrders.length ? round2(sales / paidOrders.length) : 0,
    operatingExpenses,
    payroll: payrollTotal,
    totalExpenses,
    margin,
    marginPct: sales ? Math.round((margin / sales) * 100) : 0,
    channels,
    expensesByCategory: [...byCategory.entries()]
      .map(([category, amount]) => ({ category, amount: round2(amount) }))
      .sort((a, b) => b.amount - a.amount),
  };
}

export const reportBranchIds = (f: ReportFilters) =>
  f.branch === "all" ? BRANCHES.map((b) => b.id as string) : [f.branch];

/* ------------------------------- CSV -------------------------------- */

const cell = (v: string | number) => {
  const s = String(v);
  return /[",\n;]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};

export function reportCsv(r: BranchReport, f: ReportFilters): string {
  const rows: (string | number)[][] = [
    ["Caro by — Reporte de Sucursal"],
    ["Sucursal", r.name],
    ["Periodo", `${f.from || "inicio"} a ${f.to || "hoy"}`],
    ["Canal", f.channel === "all" ? "Todos" : f.channel],
    ["Estado", f.status === "all" ? "Todos" : f.status],
    [],
    ["Indicador", "Valor (USD)"],
    ["Ventas totales", r.sales.toFixed(2)],
    ["Pedidos", r.orders],
    ["Pedidos pagados/entregados", r.paidOrders],
    ["Ticket promedio", r.ticket.toFixed(2)],
    ["Gastos operativos", r.operatingExpenses.toFixed(2)],
    ["Nómina pagada", r.payroll.toFixed(2)],
    ["Margen estimado", r.margin.toFixed(2)],
    ["Margen estimado (%)", r.marginPct],
    [],
    ["Canal", "Pedidos", "Ventas (USD)", "Ticket promedio (USD)", "% de ventas"],
    ...r.channels.map((c) => [
      c.channel,
      c.orders,
      c.sales.toFixed(2),
      c.ticket.toFixed(2),
      c.share,
    ]),
    [],
    ["Categoría de gasto", "Importe (USD)"],
    ...r.expensesByCategory.map((c) => [c.category, c.amount.toFixed(2)]),
  ];
  return "\ufeff" + rows.map((row) => row.map(cell).join(",")).join("\r\n");
}

export function downloadCsv(filename: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8;" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
