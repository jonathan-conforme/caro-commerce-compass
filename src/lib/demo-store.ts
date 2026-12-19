import { useSyncExternalStore } from "react";
import type { Expense } from "@/lib/erp-data";

/* ------------------------------------------------------------------ */
/* Mini store persistido en localStorage (solo para la demo comercial) */
/* ------------------------------------------------------------------ */

export type PersistedStore<T> = {
  get: () => T;
  set: (next: T | ((prev: T) => T)) => void;
  reset: () => void;
  subscribe: (listener: () => void) => () => void;
};

export function createPersistedStore<T>(key: string, seed: () => T): PersistedStore<T> {
  let state = seed();
  let hydrated = false;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());

  function hydrate() {
    if (hydrated || typeof window === "undefined") return;
    hydrated = true;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) {
        state = JSON.parse(raw) as T;
        emit();
      }
    } catch {
      /* almacenamiento no disponible o dañado: se usa la semilla */
    }
  }

  function persist() {
    try {
      window.localStorage.setItem(key, JSON.stringify(state));
    } catch {
      /* sin almacenamiento: la demo sigue funcionando en memoria */
    }
  }

  return {
    get: () => state,
    set(next) {
      hydrate();
      state = typeof next === "function" ? (next as (prev: T) => T)(state) : next;
      persist();
      emit();
    },
    reset() {
      hydrated = true;
      state = seed();
      try {
        window.localStorage.removeItem(key);
      } catch {
        /* nada que limpiar */
      }
      emit();
    },
    subscribe(listener) {
      listeners.add(listener);
      hydrate();
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export function useStore<T>(store: PersistedStore<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}

/* ------------------------------ Sucursales ------------------------------ */

export type BranchId = "b1" | "b2" | "b3";
export const BRANCHES: { id: BranchId; name: string }[] = [
  { id: "b1", name: "Sucursal 1" },
  { id: "b2", name: "Sucursal 2" },
  { id: "b3", name: "Sucursal 3" },
];
export const branchName = (id: string) =>
  id === "all" ? "Todas" : (BRANCHES.find((b) => b.id === id)?.name ?? id);
export const round2 = (v: number) => Math.round(v * 100) / 100;

/* -------------------------------- Usuarios ------------------------------- */

export const ROLES = [
  "Administrador",
  "Encargado de sucursal",
  "Vendedor/Caja",
  "Solo lectura",
] as const;
export type Role = (typeof ROLES)[number];
export type DemoUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  branch: BranchId | "all";
  active: boolean;
};

const seedUsers = (): DemoUser[] => [
  {
    id: "u1",
    name: "Carolina Andrade",
    email: "carolina@caroby.ec",
    role: "Administrador",
    branch: "all",
    active: true,
  },
  {
    id: "u2",
    name: "Mateo Salazar",
    email: "mateo.salazar@caroby.ec",
    role: "Administrador",
    branch: "all",
    active: true,
  },
  {
    id: "u3",
    name: "Paola Villacís",
    email: "paola.villacis@caroby.ec",
    role: "Encargado de sucursal",
    branch: "b1",
    active: true,
  },
  {
    id: "u4",
    name: "Lucía Cedeño",
    email: "lucia.cedeno@caroby.ec",
    role: "Encargado de sucursal",
    branch: "b2",
    active: true,
  },
  {
    id: "u5",
    name: "Andrés Párraga",
    email: "andres.parraga@caroby.ec",
    role: "Encargado de sucursal",
    branch: "b3",
    active: true,
  },
  {
    id: "u6",
    name: "Gabriela Zambrano",
    email: "gabriela.zambrano@caroby.ec",
    role: "Vendedor/Caja",
    branch: "b1",
    active: true,
  },
  {
    id: "u7",
    name: "Diana Macías",
    email: "diana.macias@caroby.ec",
    role: "Vendedor/Caja",
    branch: "b2",
    active: true,
  },
  {
    id: "u8",
    name: "Karen Intriago",
    email: "karen.intriago@caroby.ec",
    role: "Vendedor/Caja",
    branch: "b3",
    active: true,
  },
  {
    id: "u9",
    name: "Fernanda Alcívar",
    email: "fernanda.alcivar@caroby.ec",
    role: "Vendedor/Caja",
    branch: "b1",
    active: false,
  },
  {
    id: "u10",
    name: "Ricardo Loor",
    email: "ricardo.loor@contabilidad.ec",
    role: "Solo lectura",
    branch: "all",
    active: true,
  },
];

export const usersStore = createPersistedStore<DemoUser[]>("caroby.demo.users.v1", seedUsers);

/* --------------------------------- Nómina -------------------------------- */

export const PAYROLL_PERIOD = "2026-12";
export const PAYROLL_PERIOD_LABEL = "diciembre 2026";
export type PayStatus = "Pendiente" | "Pagado";
export type Employee = {
  id: string;
  name: string;
  position: string;
  branch: BranchId;
  base: number;
  commissions: number;
  bonus: number;
  deductions: number;
  status: PayStatus;
  paid_at: string | null;
};

export const employeeTotal = (e: Pick<Employee, "base" | "commissions" | "bonus" | "deductions">) =>
  round2(e.base + e.commissions + e.bonus - e.deductions);

const PAID_AT = "2026-12-15T15:00:00.000Z";
const seedEmployees = (): Employee[] => [
  {
    id: "emp1",
    name: "Paola Villacís",
    position: "Encargada de sucursal",
    branch: "b1",
    base: 600,
    commissions: 85,
    bonus: 40,
    deductions: 0,
    status: "Pagado",
    paid_at: PAID_AT,
  },
  {
    id: "emp2",
    name: "Lucía Cedeño",
    position: "Encargada de sucursal",
    branch: "b2",
    base: 600,
    commissions: 62,
    bonus: 0,
    deductions: 20,
    status: "Pendiente",
    paid_at: null,
  },
  {
    id: "emp3",
    name: "Andrés Párraga",
    position: "Encargado de sucursal",
    branch: "b3",
    base: 600,
    commissions: 48,
    bonus: 25,
    deductions: 0,
    status: "Pendiente",
    paid_at: null,
  },
  {
    id: "emp4",
    name: "Gabriela Zambrano",
    position: "Vendedora",
    branch: "b1",
    base: 470,
    commissions: 120,
    bonus: 30,
    deductions: 0,
    status: "Pagado",
    paid_at: PAID_AT,
  },
  {
    id: "emp5",
    name: "Diana Macías",
    position: "Vendedora",
    branch: "b2",
    base: 470,
    commissions: 96,
    bonus: 0,
    deductions: 15,
    status: "Pendiente",
    paid_at: null,
  },
  {
    id: "emp6",
    name: "Karen Intriago",
    position: "Vendedora",
    branch: "b3",
    base: 470,
    commissions: 74,
    bonus: 20,
    deductions: 0,
    status: "Pagado",
    paid_at: PAID_AT,
  },
  {
    id: "emp7",
    name: "Fernanda Alcívar",
    position: "Cajera",
    branch: "b1",
    base: 470,
    commissions: 55,
    bonus: 0,
    deductions: 0,
    status: "Pendiente",
    paid_at: null,
  },
  {
    id: "emp8",
    name: "Mateo Salazar",
    position: "Logística y bodega",
    branch: "b2",
    base: 520,
    commissions: 0,
    bonus: 35,
    deductions: 0,
    status: "Pagado",
    paid_at: PAID_AT,
  },
];

export const payrollStore = createPersistedStore<Employee[]>(
  "caroby.demo.payroll.v1",
  seedEmployees,
);

export const PAYROLL_EXPENSE_PREFIX = "nom-";

/** Gastos de categoría "Nómina" que generan los empleados ya pagados. */
export function payrollExpenses(list: Employee[]): Expense[] {
  return list
    .filter((e) => e.status === "Pagado")
    .map((e) => ({
      id: PAYROLL_EXPENSE_PREFIX + e.id,
      description: `Nómina ${PAYROLL_PERIOD_LABEL} · ${e.name}`,
      amount: employeeTotal(e),
      category: "Nómina",
      branch_id: e.branch,
      created_at: e.paid_at ?? new Date().toISOString(),
    }));
}

/** Reinicia todo el estado demo guardado en el navegador. */
export function resetDemoStores() {
  usersStore.reset();
  payrollStore.reset();
}
