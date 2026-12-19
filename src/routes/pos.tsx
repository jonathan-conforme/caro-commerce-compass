import { RouteError, RouteNotFound } from "@/components/erp/route-feedback";
import { createFileRoute } from "@tanstack/react-router";
import { PosPage } from "@/components/erp/pos";
import { pageHead } from "@/lib/route-meta";
export const Route = createFileRoute("/pos")({
  head: () =>
    pageHead(
      "Punto de venta",
      "Abre la caja, vende en el mostrador y cuadra el efectivo de tu sucursal.",
    ),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: PosPage,
});
