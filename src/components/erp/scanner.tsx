import { useEffect, useRef, useState } from "react";
import { ScanLine } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";

/** Botón que abre la cámara del celular o computador y devuelve el código leído. */
export function ScanButton({
  onScan,
  label = "Escanear código",
  className = "btn",
}: {
  onScan: (code: string) => void;
  label?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        <ScanLine size={15} />
        {label}
      </button>
      {open && (
        <ScannerDialog
          onClose={() => setOpen(false)}
          onResult={(code) => {
            setOpen(false);
            onScan(code);
          }}
        />
      )}
    </>
  );
}

function ScannerDialog({
  onClose,
  onResult,
}: {
  onClose: () => void;
  onResult: (code: string) => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(true);
  // Evita entregar dos veces el mismo código mientras la cámara se detiene.
  const done = useRef(false);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let cancelled = false;

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError(
          "Este navegador no permite usar la cámara. Abre el panel desde una dirección segura (https) o escribe el código a mano.",
        );
        setStarting(false);
        return;
      }
      try {
        const { BrowserMultiFormatReader } = await import("@zxing/browser");
        const reader = new BrowserMultiFormatReader(undefined, { delayBetweenScanAttempts: 120 });
        const controls = await reader.decodeFromConstraints(
          { video: { facingMode: { ideal: "environment" } }, audio: false },
          video.current ?? undefined,
          (result) => {
            if (!result || done.current) return;
            done.current = true;
            navigator.vibrate?.(60);
            onResult(result.getText().trim());
          },
        );
        if (cancelled) controls.stop();
        else stop = () => controls.stop();
        setStarting(false);
      } catch (e) {
        const denied =
          e instanceof DOMException && (e.name === "NotAllowedError" || e.name === "SecurityError");
        setError(
          denied
            ? "No se pudo usar la cámara: permite el acceso en tu navegador e inténtalo de nuevo."
            : "No se encontró una cámara disponible. Puedes escribir el código a mano.",
        );
        setStarting(false);
      }
    }

    void start();
    return () => {
      cancelled = true;
      stop?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="editor">
        <DialogTitle>Escanear código</DialogTitle>
        <DialogDescription>
          Apunta la cámara al código de barras o QR del producto.
        </DialogDescription>
        <div className="scanner-box">
          <video ref={video} muted playsInline aria-label="Vista de la cámara" />
          {!error && <span className="scanner-line" aria-hidden="true" />}
          {starting && !error && <p className="scanner-msg">Iniciando cámara…</p>}
          {error && <p className="scanner-msg error">{error}</p>}
        </div>
        <div className="form-actions">
          <button type="button" className="btn" onClick={onClose}>
            Cancelar
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
