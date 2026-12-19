import { useMemo, useState, type FormEvent } from "react";
import { Search, Pencil, UserPlus } from "lucide-react";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Choice, PageHeading, Status, Empty } from "./shared";
import {
  BRANCHES,
  ROLES,
  branchName,
  usersStore,
  useStore,
  type DemoUser,
  type Role,
} from "@/lib/demo-store";

const branchOptions = [
  { value: "all", label: "Todas" },
  ...BRANCHES.map((b) => ({ value: b.id, label: b.name })),
];
const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

export function UsersPage() {
  const users = useStore(usersStore);
  const [q, setQ] = useState("");
  const [role, setRole] = useState("all");
  const [branch, setBranch] = useState("all");
  const [editing, setEditing] = useState<DemoUser | "new" | null>(null);

  const rows = useMemo(
    () =>
      users.filter((u) => {
        const term = q.trim().toLowerCase();
        return (
          (!term || u.name.toLowerCase().includes(term) || u.email.toLowerCase().includes(term)) &&
          (role === "all" || u.role === role) &&
          (branch === "all" || u.branch === branch)
        );
      }),
    [users, q, role, branch],
  );

  function toggle(user: DemoUser, active: boolean) {
    usersStore.set((prev) => prev.map((u) => (u.id === user.id ? { ...u, active } : u)));
    toast.success(active ? `${user.name} ahora está activo.` : `${user.name} fue desactivado.`);
  }

  return (
    <>
      <PageHeading
        title="Usuarios"
        description="Gestiona quién accede al panel, con qué rol y en qué sucursal."
        action="Agregar usuario"
        onAction={() => setEditing("new")}
      />
      <section className="panel listing-panel">
        <div className="listing-toolbar">
          <div className="list-search">
            <Search size={17} />
            <input
              aria-label="Buscar usuarios"
              placeholder="Buscar por nombre o correo…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <div className="listing-filters">
            <Choice
              value={role}
              onChange={setRole}
              options={[
                { value: "all", label: "Todos los roles" },
                ...ROLES.map((r) => ({ value: r, label: r })),
              ]}
              label="Filtrar por rol"
            />
            <Choice
              value={branch}
              onChange={setBranch}
              options={[
                { value: "all", label: "Todas las sucursales" },
                ...BRANCHES.map((b) => ({ value: b.id, label: b.name })),
              ]}
              label="Filtrar por sucursal"
            />
            <span className="result-count">
              {rows.length} de {users.length} usuarios
            </span>
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {["Usuario", "Correo electrónico", "Rol", "Sucursal", "Estado", "Acciones"].map(
                  (h) => (
                    <th key={h}>{h}</th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="customer-cell">
                      <span className="customer-avatar">{u.name.charAt(0)}</span>
                      <strong>{u.name}</strong>
                    </div>
                  </td>
                  <td>{u.email}</td>
                  <td>
                    <Badge variant={u.role === "Administrador" ? "default" : "secondary"}>
                      {u.role}
                    </Badge>
                  </td>
                  <td>{branchName(u.branch)}</td>
                  <td>
                    <Status value={u.active ? "Activo" : "Inactivo"} />
                  </td>
                  <td>
                    <div className="row-actions row-actions-center">
                      <Switch
                        checked={u.active}
                        onCheckedChange={(v) => toggle(u, v)}
                        aria-label={(u.active ? "Desactivar a " : "Activar a ") + u.name}
                      />
                      <button
                        className="icon-btn"
                        aria-label={"Editar " + u.name}
                        onClick={() => setEditing(u)}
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
        {!rows.length && <Empty text="No hay usuarios con estos filtros." />}
      </section>
      {editing && (
        <UserSheet user={editing === "new" ? null : editing} onClose={() => setEditing(null)} />
      )}
    </>
  );
}

function UserSheet({ user, onClose }: { user: DemoUser | null; onClose: () => void }) {
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [role, setRole] = useState<Role>(user?.role ?? "Vendedor/Caja");
  const [branch, setBranch] = useState<string>(user?.branch ?? "b1");
  const [active, setActive] = useState(user?.active ?? true);

  function changeRole(value: string) {
    setRole(value as Role);
    if (value === "Administrador") setBranch("all");
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!name.trim()) return void toast.error("Escribe el nombre del usuario.");
    if (!emailOk(cleanEmail)) return void toast.error("Ingresa un correo válido.");
    if (usersStore.get().some((u) => u.email.toLowerCase() === cleanEmail && u.id !== user?.id))
      return void toast.error("Ya existe un usuario con ese correo.");
    const payload = {
      name: name.trim(),
      email: cleanEmail,
      role,
      branch: branch as DemoUser["branch"],
      active,
    };
    if (user) {
      usersStore.set((prev) => prev.map((u) => (u.id === user.id ? { ...u, ...payload } : u)));
      toast.success("Usuario actualizado.");
    } else {
      usersStore.set((prev) => [{ id: crypto.randomUUID(), ...payload }, ...prev]);
      toast.success("Usuario creado.");
    }
    onClose();
  }

  return (
    <Sheet open onOpenChange={(v) => !v && onClose()}>
      <SheetContent side="right" className="drawer sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{user ? "Editar usuario" : "Agregar usuario"}</SheetTitle>
          <SheetDescription>
            {user
              ? "Actualiza los datos y permisos de esta persona."
              : "Crea una cuenta y asigna su rol y sucursal."}
          </SheetDescription>
        </SheetHeader>
        <form className="editor-form drawer-form" onSubmit={submit}>
          <label className="form-field">
            Nombre completo
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required />
          </label>
          <label className="form-field">
            Correo electrónico
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              maxLength={120}
              required
            />
          </label>
          <label className="form-field">
            Rol
            <Choice
              value={role}
              onChange={changeRole}
              options={ROLES.map((r) => ({ value: r, label: r }))}
              label="Rol"
            />
          </label>
          <label className="form-field">
            Sucursal asignada
            <Choice
              value={branch}
              onChange={setBranch}
              options={branchOptions}
              label="Sucursal asignada"
            />
          </label>
          <div className="switch-row">
            <div>
              <strong>Usuario activo</strong>
              <small>Los usuarios inactivos no pueden ingresar al panel.</small>
            </div>
            <Switch checked={active} onCheckedChange={setActive} aria-label="Usuario activo" />
          </div>
          <div className="form-actions">
            <button type="button" className="btn" onClick={onClose}>
              Cancelar
            </button>
            <button className="btn primary">
              <UserPlus size={15} />
              {user ? "Guardar cambios" : "Crear usuario"}
            </button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
