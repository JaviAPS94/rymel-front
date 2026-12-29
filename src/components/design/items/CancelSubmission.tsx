import { useState, type ReactNode } from "react";
import { Button, Modal, Notice } from "@rymel/ui";
import type { CancelOutcome } from "../../../store/apis/siesaApi";
import { cancelOutcomeView, requestErrorMessage } from "./siesaItemState";

/**
 * Cancelar un envío que sigue Pendiente en la API (guía v1.2, 6.7): botón,
 * confirmación y resultado. Lo usan el General y los demás planos. Devuelve
 * las piezas por separado para que la tarjeta ponga el mensaje con los suyos
 * y el botón junto a sus demás acciones.
 */
export const useCancelSubmission = ({
  planLabel,
  apiRecordId,
  canCancel,
  note,
  onCancel,
  onDone,
}: {
  planLabel: string;
  apiRecordId: number | null | undefined;
  canCancel: boolean;
  /** Aclaración propia del plano (p. ej. «el General se cancela de último»). */
  note?: string;
  onCancel: () => Promise<CancelOutcome>;
  /** Para que la tarjeta limpie su propio mensaje de matrícula. */
  onDone?: () => void;
}): { notice: ReactNode; button: ReactNode; modal: ReactNode } => {
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [outcome, setOutcome] = useState<CancelOutcome | null>(null);
  const [error, setError] = useState<string | null>(null);
  const result = outcome && cancelOutcomeView(outcome);

  const doCancel = async () => {
    setConfirming(false);
    setError(null);
    setLoading(true);
    try {
      setOutcome(await onCancel());
      onDone?.();
    } catch (failure) {
      setOutcome(null);
      setError(requestErrorMessage(failure, "No se pudo cancelar. Intenta de nuevo."));
    } finally {
      setLoading(false);
    }
  };

  const notice = (
    <>
      {result && (
        <Notice tone={result.tone} title={result.title}>
          {result.lines.length > 0 && (
            <ul className="list-disc pl-4">
              {result.lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          )}
        </Notice>
      )}
      {error && <Notice tone="danger">{error}</Notice>}
    </>
  );
  const button = canCancel ? (
    <Button variant="ghost" onClick={() => setConfirming(true)} loading={loading}>
      Cancelar envío
    </Button>
  ) : null;
  const modal = (
    <Modal
      open={confirming}
      onClose={() => setConfirming(false)}
      title={`Cancelar el envío de ${planLabel}`}
      footer={
        <>
          <Button variant="secondary" onClick={() => setConfirming(false)}>
            Volver
          </Button>
          <Button variant="danger" onClick={doCancel}>
            Cancelar envío
          </Button>
        </>
      }
    >
      <div className="space-y-2 text-sm text-gray-700">
        <p>
          Se borrará {apiRecordId ? `el registro ${apiRecordId}` : "el registro"} de la API y no llegará a
          ningún archivo plano. Después podrás corregir los datos y volver a matricular.
        </p>
        {note && <p>{note}</p>}
        <p className="text-gray-500">Si ya se generó el archivo, la API no deja cancelarlo.</p>
      </div>
    </Modal>
  );
  return { notice, button, modal };
};
