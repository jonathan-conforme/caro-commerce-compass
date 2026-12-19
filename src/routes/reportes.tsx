import { RouteError, RouteNotFound } from "@/components/erp/route-feedback";
import { createFileRoute } from "@tanstack/react-router";
import { ReportsPage } from "@/components/erp/reports";
import { demoOptions } from "@/components/erp/provider";
import { pageHead } from "@/lib/route-meta";
export const Route = createFileRoute("/reportes")({
  loader: ({ context }) => context.queryClient.ensureQueryData(demoOptions),
  head: () => pageHead("Reportes", "Compara sucursales y exporta reportes de Caro by."),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: ReportsPage,
});
