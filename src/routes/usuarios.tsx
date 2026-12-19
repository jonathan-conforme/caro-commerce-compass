import { RouteError, RouteNotFound } from "@/components/erp/route-feedback";
import { createFileRoute } from "@tanstack/react-router";
import { UsersPage } from "@/components/erp/users";
import { demoOptions } from "@/components/erp/provider";
import { pageHead } from "@/lib/route-meta";
export const Route = createFileRoute("/usuarios")({
  loader: ({ context }) => context.queryClient.ensureQueryData(demoOptions),
  head: () => pageHead("Usuarios", "Gestiona usuarios, roles y sucursales de Caro by."),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: UsersPage,
});
