import { createPersistedStore, round2, type BranchId } from "@/lib/demo-store";
import type { Bundle, Order, OrderItem } from "@/lib/erp-data";

/* ---------------------------------------------------------------------- */
/* Punto de venta y caja (demo): una caja por sucursal, abierta y cerrada  */
/* por la vendedora. Solo el efectivo entra en el cuadre de caja.          */
/* ---------------------------------------------------------------------- */

export const PAY_METHODS = ["Efectivo", "Transferencia"] as const;
export type PayMethod = (typeof PAY_METHODS)[number];
export const CONSUMIDOR_FINAL = "cf";
export const POS_ORDER_PREFIX = "POS-";

export type CashSession = {
  id: string;
  branch: BranchId;
  opened_by: string;
  opened_at: string;
  opening: number;
  closed_at: string | null;
  closed_by: string | null;
  cash_sales: number | null;
  transfer_sales: number | null;
  income: number | null;
  expense: number | null;
  expected: number | null;
  counted: number | null;
  difference: number | null;
  notes: string;
};

export type CashMovement = {
  id: string;
  session_id: string;
  type: "Ingreso" | "Egreso";
  concept: string;
  amount: number;
  at: string;
};

export type PosSaleLine = {
  product_id: string;
  name: string;
  quantity: number;
  unit_price: number;
};

export type PosSale = {
  id: string;
  order_id: string;
  session_id: string;
  branch: BranchId;
  customer_id: string;
  method: PayMethod;
  total: number;
  received: number | null;
  lines: PosSaleLine[];
  at: string;
};

export type CashState = {
  sessions: CashSession[];
  movements: CashMovement[];
  sales: PosSale[];
  seq: number;
};

const seed = (): CashState => ({
  sessions: [
    {
      id: "cs-demo-2",
      branch: "b2",
      opened_by: "Diana Macías",
      opened_at: "2026-12-18T14:00:00.000Z",
      opening: 40,
      closed_at: "2026-12-18T23:05:00.000Z",
      closed_by: "Diana Macías",
      cash_sales: 88,
      transfer_sales: 60,
      income: 5,
      expense: 0,
      expected: 133,
      counted: 133,
      difference: 0,
      notes: "",
    },
    {
      id: "cs-demo-1",
      branch: "b1",
      opened_by: "Gabriela Zambrano",
      opened_at: "2026-12-18T14:05:00.000Z",
      opening: 50,
      closed_at: "2026-12-18T23:10:00.000Z",
      closed_by: "Gabriela Zambrano",
      cash_sales: 142.5,
      transfer_sales: 96,
      income: 0,
      expense: 10,
      expected: 182.5,
      counted: 180.5,
      difference: -2,
      notes: "Faltante por un vuelto mal dado.",
    },
  ],
  movements: [],
  sales: [],
  seq: 1,
});

export const cashStore = createPersistedStore<CashState>("caroby.demo.cash.v1", seed);

export const openSessionFor = (state: CashState, branch: string) =>
  state.sessions.find((s) => s.branch === branch && !s.closed_at);

const sum = (list: number[]) => round2(list.reduce((a, b) => a + b, 0));

/** Totales del turno. Solo las ventas en efectivo suman al efectivo esperado. */
export function sessionTotals(state: CashState, session: CashSession) {
  const sales = state.sales.filter((s) => s.session_id === session.id);
  const moves = state.movements.filter((m) => m.session_id === session.id);
  const cash = sum(sales.filter((s) => s.method === "Efectivo").map((s) => s.total));
  const transfer = sum(sales.filter((s) => s.method === "Transferencia").map((s) => s.total));
  const income = sum(moves.filter((m) => m.type === "Ingreso").map((m) => m.amount));
  const expense = sum(moves.filter((m) => m.type === "Egreso").map((m) => m.amount));
  return {
    cash,
    transfer,
    income,
    expense,
    count: sales.length,
    expected: round2(session.opening + cash + income - expense),
  };
}

/**
 * Refleja en los datos compartidos (pedidos, ítems y stock) las ventas del POS.
 * Es idempotente: una venta cuyo pedido ya existe no se vuelve a aplicar.
 */
export function applyPosSales(prev: Bundle, sales: PosSale[]): Bundle {
  const fresh = sales.filter((s) => !prev.orders.some((o) => o.id === s.order_id));
  if (!fresh.length) return prev;
  const orders: Order[] = [];
  const items: OrderItem[] = [];
  const sold = new Map<string, number>();
  for (const s of fresh) {
    orders.push({
      id: s.order_id,
      customer_id: s.customer_id,
      branch_id: s.branch,
      total: s.total,
      status: "Pagado",
      channel: "Tienda",
      created_at: s.at,
    });
    s.lines.forEach((l, i) => {
      items.push({
        id: `${s.order_id}-${i}`,
        order_id: s.order_id,
        product_id: l.product_id,
        quantity: l.quantity,
        unit_price: l.unit_price,
      });
      sold.set(l.product_id, (sold.get(l.product_id) ?? 0) + l.quantity);
    });
  }
  return {
    ...prev,
    orders: [...orders.reverse(), ...prev.orders],
    order_items: [...items, ...prev.order_items],
    products: prev.products.map((p) =>
      sold.has(p.id) ? { ...p, stock: Math.max(0, p.stock - (sold.get(p.id) ?? 0)) } : p,
    ),
  };
}
