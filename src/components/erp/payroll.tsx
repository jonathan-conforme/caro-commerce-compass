import { useMemo, useState, type FormEvent } from "react";
import { Banknote, CheckCircle2, Clock, Users, Pencil, HandCoins } from "lucide-react";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Choice, PageHeading, Status, Empty } from "./shared";
import { money } from "@/lib/erp-data";
import {
  BRANCHES,
  PAYROLL_PERIOD_LABEL,
  branchName,
  employeeTotal,
  payrollStore,
  useStore,
  round2,
  type BranchId,
  type Employee,
} from "@/lib/demo-store";

export function PayrollPage() {
  const employees = useStore(payrollStore);
  const [editing, setEditing] = useState<Employee | "new" | null>(null);

  const kpis = useMemo(() => {
    const total = round2(employees.reduce((s, e) => s + employeeTotal(e), 0));
    const done = round2(
      employees.filter((e) => e.status === "Pagado").reduce((s, e) => s + employeeTotal(e), 0),
    );
    return { total, done, pending: round2(total - done), count: employees.length };
  }, [employees]);

  function pay(e: Employee) {
    const amount = employeeTotal(e);
    payrollStore.set((prev) =>
      prev.map((x) =>
        x.id === e.id ? { ...x, status: "Pagado", paid_at: new Date().toISOString() } : x,
      ),
    );
    toast.success(
      `Pago registrado: ${money(amount)} a ${e.name}. Se agregó a Gastos (${branchName(e.branch)}).`,
    );
  }

  const cards = [
    {
      label: "Nómina total del mes",
      value: money(kpis.total),
      note: "Período " + PAYROLL_PERIOD_LABEL,
      icon: Banknote,
      tone: "purple",
    },
    {
      label: "Total pagado",
      value: money(kpis.done),
      note: `${employees.filter((e) => e.status === "Pagado").length} empleados pagados`,
      icon: CheckCircle2,
      tone: "blue",
    },
    {
      label: "Total pendiente",
      value: money(kpis.pending),
      note: `${employees.filter((e) => e.status === "Pendiente").length} pagos por registrar`,
      icon: Clock,
      tone: "orange",
    },
    {
      label: "Empleados activos",
      value: String(kpis.count),
      note: "En las 3 sucursales",
      icon: Users,
      tone: "pink",
    },
  ];

  return (
    <>
      <PageHeading
        title="Nómina"
        description={`Sueldos, comisiones y pagos de tu equipo · ${PAYROLL_PERIOD_LABEL}.`}
        action="Agregar empleado"
        onAction={() => setEditing("new")}
      />
      <div className="metric-grid">
        {cards.map(({ label, value, note, icon: Icon, tone }) => (
          <article key={label} className="metric-card">
            <div className="metric-label">
              <span>{label}</span>
              <span className={"metric-icon " + tone}>
                <Icon size={19} />
              </span>
            </div>
            <div className="metric-value">{value}</div>
            <div className={"metric-note " + (tone === "orange" ? "warning" : "")}>
              <span className="tiny-dot" />
              {note}
            </div>
          </article>
        ))}
      </div>
      <section className="panel listing-panel no-top-margin">
        <div className="panel-title">
          <div>
            <h2>Empleados</h2>
            <p>El total se calcula como sueldo + comisiones + bonos − descuentos.</p>
          </div>
          <span className="result-count">{employees.length} registros</span>
        </div>
        <div className="table-scroll">
          <table className="payroll-table">
            <thead>
              <tr>
                {[
                  "Empleado",
                  "Cargo",
                  "Sucursal",
                  "Sueldo base",
                  "Comisiones",
                  "Bonos / descuentos",
                  "Total a pagar",
                  "Estado",
                  "Acciones",
                ].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {employees.map((e) => (
                <tr key={e.id}>
                  <td>
                    <div className="customer-cell">
                      <span className="customer-avatar">{e.name.charAt(0)}</span>
                      <strong>{e.name}</strong>
                    </div>
                  </td>
                  <td>{e.position}</td>
                  <td>{branchName(e.branch)}</td>
                  <td>{money(e.base)}</td>
                  <td>{money(e.commissions)}</td>
                  <td>
                    {e.bonus > 0 && <span className="amount-plus">+{money(e.bonus)}</span>}{" "}
                    {e.deductions > 0 && (
                      <span className="amount-minus">−{money(e.deductions)}</span>
                    )}
                    {e.bonus === 0 && e.deductions === 0 && "—"}
                  </td>
                  <td>
                    <strong>{money(employeeTotal(e))}</strong>
                  </td>
                  <td>
                    <Status value={e.status} />
                  </td>
                  <td>
                    <div className="row-actions">
                      {e.status === "Pendiente" ? (
                        <button className="btn primary" onClick={() => pay(e)}>
                          <HandCoins size={14} />
                          Registrar pago
                        </button>
                      ) : (
                        <button className="btn" disabled>
                          Pagado
                        </button>
                      )}
                      <button
                        className="icon-btn"
                        aria-label={"Editar " + e.name}
                        disabled={e.status === "Pagado"}
                        onClick={() => setEditing(e)}
                      >
                        <Pencil size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!employees.length && <Empty text="Aún no hay empleados en la nómina." />}
      </section>
      {editing && (
        <EmployeeSheet
          employee={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

const num = (v: string) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : NaN;
};

function EmployeeSheet({ employee, onClose }: { employee: Employee | null; onClose: () => void }) {
  const [name, setName] = useState(employee?.name ?? "");
  const [position, setPosition] = useState(employee?.position ?? "");
  const [branch, setBranch] = useState<string>(employee?.branch ?? "b1");
  const [base, setBase] = useState(String(employee?.base ?? 470));
  const [commissions, setCommissions] = useState(String(employee?.commissions ?? 0));
  const [bonus, setBonus] = useState(String(employee?.bonus ?? 0));
  const [deductions, setDeductions] = useState(String(employee?.deductions ?? 0));

  const preview = employeeTotal({
    base: num(base) || 0,
    commissions: num(commissions) || 0,
    bonus: num(bonus) || 0,
    deductions: num(deductions) || 0,
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    const amounts = {
      base: num(base),
      commissions: num(commissions),
      bonus: num(bonus),
      deductions: num(deductions),
    };
    if (!name.trim() || !position.trim()) return void toast.error("Completa el nombre y el cargo.");
    if (Object.values(amounts).some(Number.isNaN))
      return void toast.error("Los importes deben ser números mayores o iguales a cero.");
    if (employeeTotal(amounts) < 0)
      return void toast.error("Los descuentos no pueden superar el total devengado.");
    const payload = {
      name: name.trim(),
      position: position.trim(),
      branch: branch as BranchId,
      ...amounts,
    };
    if (employee) {
      payrollStore.set((prev) =>
        prev.map((x) => (x.id === employee.id ? { ...x, ...payload } : x)),
      );
      toast.success("Empleado actualizado.");
    } else {
      payrollStore.set((prev) => [
        ...prev,
        { id: crypto.randomUUID(), ...payload, status: "Pendiente", paid_at: null },
      ]);
      toast.success("Empleado agregado a la nómina.");
    }
    onClose();
  }

  const money_input = (label: string, value: string, set: (v: string) => void) => (
    <label className="form-field">
      {label}
      <input
        type="number"
        min="0"
        step="0.01"
        inputMode="decimal"
        value={value}
        onChange={(ev) => set(ev.target.value)}
        required
      />
    </label>
  );

  return (
    <Sheet open onOpenChange={(v) => !v && onClose()}>
      <SheetContent side="right" className="drawer sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{employee ? "Editar empleado" : "Agregar empleado"}</SheetTitle>
          <SheetDescription>Se incluirá en la nómina de {PAYROLL_PERIOD_LABEL}.</SheetDescription>
        </SheetHeader>
        <form className="editor-form drawer-form" onSubmit={submit}>
          <label className="form-field">
            Nombre completo
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required />
          </label>
          <label className="form-field">
            Cargo
            <input
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              maxLength={60}
              required
            />
          </label>
          <label className="form-field">
            Sucursal
            <Choice
              value={branch}
              onChange={setBranch}
              options={BRANCHES.map((b) => ({ value: b.id, label: b.name }))}
              label="Sucursal"
            />
          </label>
          <div className="form-grid">
            {money_input("Sueldo base (USD)", base, setBase)}
            {money_input("Comisiones (USD)", commissions, setCommissions)}
          </div>
          <div className="form-grid">
            {money_input("Bonos (USD)", bonus, setBonus)}
            {money_input("Descuentos (USD)", deductions, setDeductions)}
          </div>
          <div className="order-total">
            <span>Total a pagar</span>
            <strong>{money(preview)}</strong>
          </div>
          <div className="form-actions">
            <button type="button" className="btn" onClick={onClose}>
              Cancelar
            </button>
            <button className="btn primary">
              {employee ? "Guardar cambios" : "Agregar empleado"}
            </button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
