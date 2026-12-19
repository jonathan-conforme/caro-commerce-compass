import { useMemo, useState, type FormEvent } from "react";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  Lock,
  Unlock,
  ArrowDownUp,
  Banknote,
  Landmark,
  ShoppingCart,
} from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Choice, PageHeading, ProductImage, Empty } from "./shared";
import { ScanButton } from "./scanner";
import { useErp } from "./provider";
import { money, type Product } from "@/lib/erp-data";
import {
  BRANCHES,
  branchName,
  round2,
  useStore,
  usersStore,
  type BranchId,
} from "@/lib/demo-store";
import {
  CONSUMIDOR_FINAL,
  PAY_METHODS,
  POS_ORDER_PREFIX,
  cashStore,
  openSessionFor,
  sessionTotals,
  type CashSession,
  type PayMethod,
  type PosSale,
} from "@/lib/pos-store";

const time = (iso: string) =>
  new Date(iso).toLocaleTimeString("es-EC", { hour: "2-digit", minute: "2-digit" });
const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("es-EC", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
const num = (v: string) => (v.trim() === "" ? NaN : Number(v));

export function PosPage() {
  const state = useStore(cashStore);
  const [branch, setBranch] = useState<BranchId>("b1");
  const [dialog, setDialog] = useState<"open" | "close" | "move" | null>(null);
  const session = openSessionFor(state, branch);

  const closed = useMemo(
    () =>
      [...state.sessions]
        .filter((s) => s.closed_at)
        .sort((a, b) => (b.closed_at ?? "").localeCompare(a.closed_at ?? "")),
    [state.sessions],
  );

  return (
    <>
      <PageHeading
        title="Punto de venta"
        description="Abre la caja de tu sucursal, vende en el mostrador y cuadra el efectivo al cerrar."
      />
      <div className="cash-bar panel">
        <div className="cash-bar-branch">
          <span>Sucursal</span>
          <Choice
            value={branch}
            onChange={(v) => setBranch(v as BranchId)}
            options={BRANCHES.map((b) => ({ value: b.id, label: b.name }))}
            label="Sucursal de la caja"
          />
        </div>
        {session ? (
          <SessionSummary
            session={session}
            onMove={() => setDialog("move")}
            onClose={() => setDialog("close")}
          />
        ) : (
          <div className="cash-bar-closed">
            <span className="status status-inactivo">
              <span />
              Caja cerrada
            </span>
            <button className="btn primary" onClick={() => setDialog("open")}>
              <Unlock size={15} />
              Abrir caja
            </button>
          </div>
        )}
      </div>

      {session ? (
        <Register session={session} />
      ) : (
        <section className="panel cash-closed">
          <span className="branch-icon">
            <Lock size={26} />
          </span>
          <h2>La caja de {branchName(branch)} está cerrada</h2>
          <p>Para vender, abre la caja indicando con cuánto efectivo empieza el turno.</p>
          <button className="btn primary" onClick={() => setDialog("open")}>
            <Unlock size={15} />
            Abrir caja
          </button>
        </section>
      )}

      <section className="panel listing-panel">
        <div className="panel-title">
          <div>
            <h2>Historial de cierres</h2>
            <p>Cada cierre guarda el efectivo esperado, el contado y la diferencia.</p>
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {[
                  "Sucursal",
                  "Responsable",
                  "Apertura",
                  "Cierre",
                  "Fondo inicial",
                  "Efectivo esperado",
                  "Contado",
                  "Diferencia",
                ].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {closed.map((s) => (
                <tr key={s.id}>
                  <td>
                    <strong>{branchName(s.branch)}</strong>
                  </td>
                  <td>{s.opened_by}</td>
                  <td>{dateTime(s.opened_at)}</td>
                  <td>{s.closed_at ? dateTime(s.closed_at) : "—"}</td>
                  <td>{money(s.opening)}</td>
                  <td>{money(s.expected ?? 0)}</td>
                  <td>{money(s.counted ?? 0)}</td>
                  <td>
                    <Difference value={s.difference ?? 0} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!closed.length && <Empty text="Aún no hay cierres de caja." />}
      </section>

      {dialog === "open" && <OpenDialog branch={branch} onClose={() => setDialog(null)} />}
      {dialog === "close" && session && (
        <CloseDialog session={session} onClose={() => setDialog(null)} />
      )}
      {dialog === "move" && session && (
        <MoveDialog session={session} onClose={() => setDialog(null)} />
      )}
    </>
  );
}

function Difference({ value }: { value: number }) {
  const label =
    value === 0
      ? "Cuadrada"
      : value > 0
        ? `Sobrante ${money(value)}`
        : `Faltante ${money(Math.abs(value))}`;
  return (
    <span className={"diff " + (value === 0 ? "ok" : value > 0 ? "plus" : "minus")}>{label}</span>
  );
}

function SessionSummary({
  session,
  onMove,
  onClose,
}: {
  session: CashSession;
  onMove: () => void;
  onClose: () => void;
}) {
  const state = useStore(cashStore);
  const t = sessionTotals(state, session);
  return (
    <div className="cash-bar-open">
      <span className="status status-activo">
        <span />
        Caja abierta
      </span>
      <dl>
        <div>
          <dt>Responsable</dt>
          <dd>{session.opened_by}</dd>
        </div>
        <div>
          <dt>Desde</dt>
          <dd>{time(session.opened_at)}</dd>
        </div>
        <div>
          <dt>Fondo inicial</dt>
          <dd>{money(session.opening)}</dd>
        </div>
        <div>
          <dt>Efectivo esperado</dt>
          <dd>{money(t.expected)}</dd>
        </div>
      </dl>
      <div className="row-actions">
        <button className="btn" onClick={onMove}>
          <ArrowDownUp size={14} />
          Ingreso / egreso
        </button>
        <button className="btn danger" onClick={onClose}>
          <Lock size={14} />
          Cerrar caja
        </button>
      </div>
    </div>
  );
}

/* ------------------------------ Caja registradora ------------------------------ */

type CartLine = { product: Product; quantity: number };

function Register({ session }: { session: CashSession }) {
  const { demo } = useErp();
  const state = useStore(cashStore);
  const [q, setQ] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customer, setCustomer] = useState(CONSUMIDOR_FINAL);
  const [method, setMethod] = useState<PayMethod>("Efectivo");
  const [received, setReceived] = useState("");

  const products = demo.products.filter(
    (p) =>
      p.name.toLowerCase().includes(q.trim().toLowerCase()) ||
      p.sku.toLowerCase().includes(q.trim().toLowerCase()),
  );
  const total = round2(cart.reduce((s, l) => s + l.product.price * l.quantity, 0));
  const receivedNum = num(received);
  const change =
    method === "Efectivo" && Number.isFinite(receivedNum) ? round2(receivedNum - total) : 0;
  const canPay =
    cart.length > 0 &&
    (method === "Transferencia" || (Number.isFinite(receivedNum) && receivedNum >= total));
  const sales = state.sales
    .filter((s) => s.session_id === session.id)
    .sort((a, b) => b.at.localeCompare(a.at));

  const stockOf = (id: string) => demo.products.find((p) => p.id === id)?.stock ?? 0;

  function add(product: Product) {
    setCart((prev) => {
      const line = prev.find((l) => l.product.id === product.id);
      if ((line?.quantity ?? 0) + 1 > stockOf(product.id)) {
        toast.error(`No hay más existencias de ${product.name}.`);
        return prev;
      }
      return line
        ? prev.map((l) => (l.product.id === product.id ? { ...l, quantity: l.quantity + 1 } : l))
        : [...prev, { product, quantity: 1 }];
    });
  }

  /** Busca por código exacto (lector USB o cámara) y lo agrega al carrito. */
  function addByCode(raw: string) {
    const code = raw.trim().toLowerCase();
    if (!code) return false;
    const product = demo.products.find((p) => p.sku.toLowerCase() === code);
    if (!product) {
      toast.error(`No hay ningún producto con el código ${raw.trim()}.`);
      return false;
    }
    add(product);
    return true;
  }

  function change_qty(id: string, delta: number) {
    setCart((prev) =>
      prev
        .map((l) => {
          if (l.product.id !== id) return l;
          const next = l.quantity + delta;
          if (next > stockOf(id)) {
            toast.error(`No hay más existencias de ${l.product.name}.`);
            return l;
          }
          return { ...l, quantity: next };
        })
        .filter((l) => l.quantity > 0),
    );
  }

  function pay() {
    if (!canPay) return;
    const { seq } = cashStore.get();
    const orderId = POS_ORDER_PREFIX + String(seq).padStart(4, "0");
    const sale: PosSale = {
      id: orderId,
      order_id: orderId,
      session_id: session.id,
      branch: session.branch,
      customer_id: customer,
      method,
      total,
      received: method === "Efectivo" ? receivedNum : null,
      lines: cart.map((l) => ({
        product_id: l.product.id,
        name: l.product.name,
        quantity: l.quantity,
        unit_price: l.product.price,
      })),
      at: new Date().toISOString(),
    };
    cashStore.set((prev) => ({ ...prev, seq: prev.seq + 1, sales: [...prev.sales, sale] }));
    toast.success(
      method === "Efectivo" && change > 0
        ? `Venta ${orderId} cobrada. Vuelto: ${money(change)}.`
        : `Venta ${orderId} cobrada: ${money(total)}.`,
    );
    setCart([]);
    setReceived("");
    setCustomer(CONSUMIDOR_FINAL);
    setMethod("Efectivo");
  }

  return (
    <>
      <div className="pos-grid">
        <section className="panel pos-catalog">
          <div className="listing-toolbar">
            <div className="list-search">
              <Search size={17} />
              <input
                aria-label="Buscar producto"
                placeholder="Buscar producto o código…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  // Los lectores USB escriben el código y pulsan Enter.
                  if (
                    e.key === "Enter" &&
                    demo.products.some((p) => p.sku.toLowerCase() === q.trim().toLowerCase())
                  ) {
                    addByCode(q);
                    setQ("");
                  }
                }}
              />
            </div>
            <ScanButton
              label="Escanear"
              onScan={(code) => {
                if (addByCode(code)) toast.success("Producto agregado a la venta.");
              }}
            />
            <span className="result-count">{products.length} productos</span>
          </div>
          <div className="pos-products">
            {products.map((p) => (
              <button
                key={p.id}
                className="pos-card"
                disabled={p.stock <= 0}
                onClick={() => add(p)}
                aria-label={`Agregar ${p.name}`}
              >
                <ProductImage product={p} />
                <strong>{p.name}</strong>
                <span className="pos-price">{money(p.price)}</span>
                <small className={p.stock <= p.min_stock ? "low" : ""}>
                  {p.stock > 0 ? `${p.stock} disponibles` : "Agotado"}
                </small>
              </button>
            ))}
          </div>
          {!products.length && <Empty text="No hay productos con esa búsqueda." />}
        </section>

        <aside className="panel pos-cart">
          <div className="panel-title">
            <div>
              <h2>Venta actual</h2>
              <p>
                {cart.length
                  ? `${cart.reduce((s, l) => s + l.quantity, 0)} artículos`
                  : "Agrega productos para empezar"}
              </p>
            </div>
            <ShoppingCart size={18} />
          </div>
          <div className="pos-lines">
            {cart.map((l) => (
              <div className="pos-line" key={l.product.id}>
                <div>
                  <strong>{l.product.name}</strong>
                  <small>{money(l.product.price)} c/u</small>
                </div>
                <div className="qty">
                  <button
                    className="icon-btn"
                    aria-label={`Quitar uno de ${l.product.name}`}
                    onClick={() => change_qty(l.product.id, -1)}
                  >
                    <Minus size={13} />
                  </button>
                  <span>{l.quantity}</span>
                  <button
                    className="icon-btn"
                    aria-label={`Agregar uno de ${l.product.name}`}
                    onClick={() => change_qty(l.product.id, 1)}
                  >
                    <Plus size={13} />
                  </button>
                </div>
                <strong>{money(l.product.price * l.quantity)}</strong>
                <button
                  className="icon-btn"
                  aria-label={`Eliminar ${l.product.name}`}
                  onClick={() =>
                    setCart((prev) => prev.filter((x) => x.product.id !== l.product.id))
                  }
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
            {!cart.length && (
              <p className="pos-empty">Toca un producto del catálogo para agregarlo.</p>
            )}
          </div>

          <div className="pos-pay">
            <label className="form-field">
              Cliente (opcional)
              <Choice
                value={customer}
                onChange={setCustomer}
                options={[...demo.customers]
                  .sort((a, b) =>
                    a.id === CONSUMIDOR_FINAL
                      ? -1
                      : b.id === CONSUMIDOR_FINAL
                        ? 1
                        : a.name.localeCompare(b.name),
                  )
                  .map((c) => ({ value: c.id, label: c.name }))}
                label="Cliente"
              />
            </label>
            <div className="form-field">
              Método de pago
              <div className="seg" role="group" aria-label="Método de pago">
                {PAY_METHODS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={method === m ? "active" : ""}
                    aria-pressed={method === m}
                    onClick={() => setMethod(m)}
                  >
                    {m === "Efectivo" ? <Banknote size={15} /> : <Landmark size={15} />}
                    {m}
                  </button>
                ))}
              </div>
            </div>
            {method === "Efectivo" ? (
              <label className="form-field">
                Efectivo recibido (USD)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={received}
                  onChange={(e) => setReceived(e.target.value)}
                  placeholder={total ? total.toFixed(2) : "0.00"}
                />
              </label>
            ) : (
              <p className="form-note">Las transferencias no suman al efectivo de la caja.</p>
            )}
            <div className="pos-total">
              <span>Total</span>
              <strong>{money(total)}</strong>
            </div>
            {method === "Efectivo" && Number.isFinite(receivedNum) && total > 0 && (
              <div className={"pos-change " + (change < 0 ? "short" : "")}>
                {change < 0 ? `Faltan ${money(Math.abs(change))}` : `Vuelto: ${money(change)}`}
              </div>
            )}
            <button className="btn primary pos-cobrar" disabled={!canPay} onClick={pay}>
              Cobrar {total ? money(total) : ""}
            </button>
          </div>
        </aside>
      </div>

      <section className="panel listing-panel no-top-margin">
        <div className="panel-title">
          <div>
            <h2>Ventas del turno</h2>
            <p>Caja abierta por {session.opened_by}.</p>
          </div>
          <span className="result-count">{sales.length} ventas</span>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {["Venta", "Hora", "Artículos", "Cliente", "Pago", "Total"].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sales.map((s) => (
                <tr key={s.id}>
                  <td className="order-id">#{s.id}</td>
                  <td>{time(s.at)}</td>
                  <td>{s.lines.map((l) => `${l.quantity}× ${l.name}`).join(", ")}</td>
                  <td>
                    {demo.customers.find((c) => c.id === s.customer_id)?.name ?? "Consumidor final"}
                  </td>
                  <td>{s.method}</td>
                  <td>
                    <strong>{money(s.total)}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!sales.length && <Empty text="Todavía no hay ventas en este turno." />}
      </section>
    </>
  );
}

/* ------------------------------- Diálogos de caja ------------------------------- */

function OpenDialog({ branch, onClose }: { branch: BranchId; onClose: () => void }) {
  const users = useStore(usersStore);
  const staff = users.filter(
    (u) => u.active && u.role !== "Solo lectura" && (u.branch === branch || u.branch === "all"),
  );
  const [who, setWho] = useState(
    staff.find((u) => u.branch === branch)?.name ?? staff[0]?.name ?? "",
  );
  const [opening, setOpening] = useState("50");

  function submit(e: FormEvent) {
    e.preventDefault();
    const amount = num(opening);
    if (!who) return void toast.error("Selecciona quién abre la caja.");
    if (!Number.isFinite(amount) || amount < 0)
      return void toast.error("Ingresa un fondo inicial válido (0 o más).");
    if (openSessionFor(cashStore.get(), branch))
      return void toast.error("Esta sucursal ya tiene la caja abierta.");
    cashStore.set((prev) => ({
      ...prev,
      sessions: [
        ...prev.sessions,
        {
          id: crypto.randomUUID(),
          branch,
          opened_by: who,
          opened_at: new Date().toISOString(),
          opening: round2(amount),
          closed_at: null,
          closed_by: null,
          cash_sales: null,
          transfer_sales: null,
          income: null,
          expense: null,
          expected: null,
          counted: null,
          difference: null,
          notes: "",
        },
      ],
    }));
    toast.success(`Caja de ${branchName(branch)} abierta con ${money(amount)}.`);
    onClose();
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="editor">
        <DialogTitle>Abrir caja · {branchName(branch)}</DialogTitle>
        <DialogDescription>
          Indica quién atiende y con cuánto efectivo empieza el turno.
        </DialogDescription>
        <form className="editor-form" onSubmit={submit}>
          <label className="form-field">
            Responsable de la caja
            <Choice
              value={who}
              onChange={setWho}
              options={staff.map((u) => ({ value: u.name, label: `${u.name} · ${u.role}` }))}
              label="Responsable de la caja"
            />
          </label>
          <label className="form-field">
            Fondo inicial (USD)
            <input
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={opening}
              onChange={(e) => setOpening(e.target.value)}
              required
              autoFocus
            />
          </label>
          <div className="form-actions">
            <button type="button" className="btn" onClick={onClose}>
              Cancelar
            </button>
            <button className="btn primary">
              <Unlock size={15} />
              Abrir caja
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function MoveDialog({ session, onClose }: { session: CashSession; onClose: () => void }) {
  const [type, setType] = useState<"Ingreso" | "Egreso">("Egreso");
  const [concept, setConcept] = useState("");
  const [amount, setAmount] = useState("");

  function submit(e: FormEvent) {
    e.preventDefault();
    const value = num(amount);
    if (!concept.trim()) return void toast.error("Escribe el concepto del movimiento.");
    if (!Number.isFinite(value) || value <= 0)
      return void toast.error("El importe debe ser mayor que cero.");
    const state = cashStore.get();
    if (type === "Egreso" && value > sessionTotals(state, session).expected)
      return void toast.error("No hay suficiente efectivo en la caja para ese egreso.");
    cashStore.set((prev) => ({
      ...prev,
      movements: [
        ...prev.movements,
        {
          id: crypto.randomUUID(),
          session_id: session.id,
          type,
          concept: concept.trim(),
          amount: round2(value),
          at: new Date().toISOString(),
        },
      ],
    }));
    toast.success(`${type} de ${money(value)} registrado en la caja.`);
    onClose();
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="editor">
        <DialogTitle>Ingreso o egreso de efectivo</DialogTitle>
        <DialogDescription>
          Registra dinero que entra o sale de la caja fuera de las ventas, como una compra menor.
        </DialogDescription>
        <form className="editor-form" onSubmit={submit}>
          <div className="form-field">
            Tipo
            <div className="seg" role="group" aria-label="Tipo de movimiento">
              {(["Egreso", "Ingreso"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  className={type === t ? "active" : ""}
                  aria-pressed={type === t}
                  onClick={() => setType(t)}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          <label className="form-field">
            Concepto
            <input
              value={concept}
              onChange={(e) => setConcept(e.target.value)}
              maxLength={80}
              required
            />
          </label>
          <label className="form-field">
            Importe (USD)
            <input
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </label>
          <div className="form-actions">
            <button type="button" className="btn" onClick={onClose}>
              Cancelar
            </button>
            <button className="btn primary">Registrar</button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CloseDialog({ session, onClose }: { session: CashSession; onClose: () => void }) {
  const state = useStore(cashStore);
  const t = sessionTotals(state, session);
  const [counted, setCounted] = useState("");
  const [notes, setNotes] = useState("");
  const countedNum = num(counted);
  const diff = Number.isFinite(countedNum) ? round2(countedNum - t.expected) : null;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (diff === null || countedNum < 0)
      return void toast.error("Ingresa el efectivo contado en la caja.");
    const totals = sessionTotals(cashStore.get(), session);
    cashStore.set((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) =>
        s.id === session.id
          ? {
              ...s,
              closed_at: new Date().toISOString(),
              closed_by: s.opened_by,
              cash_sales: totals.cash,
              transfer_sales: totals.transfer,
              income: totals.income,
              expense: totals.expense,
              expected: totals.expected,
              counted: round2(countedNum),
              difference: round2(countedNum - totals.expected),
              notes: notes.trim(),
            }
          : s,
      ),
    }));
    toast.success(
      diff === 0
        ? "Caja cerrada y cuadrada."
        : `Caja cerrada con ${diff > 0 ? "sobrante" : "faltante"} de ${money(Math.abs(diff))}.`,
    );
    onClose();
  }

  const rows: [string, string][] = [
    ["Fondo inicial", money(session.opening)],
    [
      `Ventas en efectivo (${state.sales.filter((s) => s.session_id === session.id && s.method === "Efectivo").length})`,
      money(t.cash),
    ],
    ["Ingresos de caja", money(t.income)],
    ["Egresos de caja", "−" + money(t.expense)],
  ];

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="editor">
        <DialogTitle>Cerrar caja · {branchName(session.branch)}</DialogTitle>
        <DialogDescription>
          Cuenta el efectivo y compáralo con lo que el sistema espera.
        </DialogDescription>
        <form className="editor-form" onSubmit={submit}>
          <div className="close-summary">
            {rows.map(([label, value]) => (
              <div key={label}>
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
            <div className="expected">
              <span>Efectivo esperado</span>
              <strong>{money(t.expected)}</strong>
            </div>
            <p className="form-note">
              Transferencias del turno: {money(t.transfer)} (no entran en el efectivo de la caja).
            </p>
          </div>
          <label className="form-field">
            Efectivo contado (USD)
            <input
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={counted}
              onChange={(e) => setCounted(e.target.value)}
              required
              autoFocus
            />
          </label>
          {diff !== null && (
            <div className="order-total">
              <span>Diferencia</span>
              <Difference value={diff} />
            </div>
          )}
          <label className="form-field">
            Observaciones (opcional)
            <input value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={150} />
          </label>
          <div className="form-actions">
            <button type="button" className="btn" onClick={onClose}>
              Cancelar
            </button>
            <button className="btn danger">
              <Lock size={15} />
              Cerrar caja
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
