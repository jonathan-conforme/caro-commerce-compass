import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useErp } from "./provider";
import { demoData } from "@/lib/erp-data";
import { resetDemoStores } from "@/lib/demo-store";
import { cashStore } from "@/lib/pos-store";

export function RestoreDemo() {
  const [open, setOpen] = useState(false);
  const { setDemo } = useErp();
  const qc = useQueryClient();

  function restore() {
    // Primero los datos compartidos y luego los stores: así el gasto de nómina se vuelve a sincronizar.
    setDemo(demoData);
    resetDemoStores();
    cashStore.reset();
    void qc.invalidateQueries();
    toast.success("Datos de demostración restaurados.");
  }

  return (
    <>
      <button className="restore-link" onClick={() => setOpen(true)}>
        <RotateCcw size={10} />
        Restaurar datos demo
      </button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Restaurar los datos de demostración?</AlertDialogTitle>
            <AlertDialogDescription>
              Se borrarán los cambios hechos en Usuarios, Nómina, Gastos, Pedidos y demás módulos, y
              todo volverá al estado inicial de la demo.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={restore}>Restaurar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
