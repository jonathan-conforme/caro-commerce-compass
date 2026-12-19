import { RouteError, RouteNotFound } from "@/components/erp/route-feedback";
import { createFileRoute } from "@tanstack/react-router";
import { PayrollPage } from "@/components/erp/payroll";
import { demoOptions } from "@/components/erp/provider";
import { pageHead } from "@/lib/route-meta";
export const Route = createFileRoute("/nomina")({
  loader: ({ context }) => context.queryClient.ensureQueryData(demoOptions),
  head: () => pageHead("Nómina", "Controla sueldos, comisiones y pagos del equipo de Caro by."),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: PayrollPage,
});
