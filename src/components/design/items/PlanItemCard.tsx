import { useState } from "react";
import { Badge, Button, Card, Modal, Notice, Tag } from "@rymel/ui";
import {
  useCancelPlanMutation,
  useRefreshPlanMutation,
  useRegisterPlanMutation,
  type PlanItemPreview,
  type PlanSlug,
  type RegisterOutcome,
} from "../../../store/apis/siesaApi";
import { fieldErrorsOf, outcomeView, requestErrorMessage } from "./siesaItemState";
import { canRefreshPlan, generalProblems, planStateView } from "./planItemState";
import { useCancelSubmission } from "./CancelSubmission";

/**
 * Vista preliminar de un plano de Siesa (Parámetros, Criterios o
 * Descripciones técnicas) de un elemento: qué se enviará, de dónde sale cada
 * dato, lo que falta y su estado. Matricular crea un registro real.
 */
const PlanItemCard = ({
  designId,
  plan,
  planLabel,
  item,
}: {
  designId: number;
  plan: PlanSlug;
  planLabel: string;
  item: PlanItemPreview;
}) => {
  const [register, registerState] = useRegisterPlanMutation();
  const [refresh, refreshState] = useRefreshPlanMutation();
  const [cancel] = useCancelPlanMutation();
  const [confirming, setConfirming] = useState<"register" | "resend" | null>(null);
  const [outcome, setOutcome] = useState<RegisterOutcome | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);

  const cancelUi = useCancelSubmission({
    planLabel,
    apiRecordId: item.lastRegistration?.apiRecordId,
    canCancel: item.canCancel,
    onCancel: async () => (await cancel({ designId, elementId: item.elementId, plan }).unwrap()).outcome,
    onDone: () => setOutcome(null),
  });

  const view = planStateView(item);
  const result = outcome && outcomeView(outcome);
  const apiFieldErrors = fieldErrorsOf(outcome);
  const otherProblems = generalProblems(item);
  const warnings = !result ? (item.lastRegistration?.warnings ?? []) : [];

  const doRegister = async (resend: boolean) => {
    setConfirming(null);
    setRequestError(null);
    try {
      const response = await register({ designId, elementId: item.elementId, plan, resend }).unwrap();
      setOutcome(response.outcome);
    } catch (error) {
      setOutcome(null);
      setRequestError(requestErrorMessage(error));
    }
  };

  const doRefresh = async () => {
    setRequestError(null);
    try {
      await refresh({ designId, elementId: item.elementId, plan }).unwrap();
      setOutcome(null);
    } catch (error) {
      setRequestError(requestErrorMessage(error));
    }
  };

  return (
    <Card as="section" aria-label={`${planLabel} del elemento ${item.elementId}`} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-gray-500">
            Elemento {item.elementId}
          </p>
          <p className="font-mono text-sm text-gray-900">{item.reference ?? "Sin referencia"}</p>
        </div>
        <div data-testid={`plan-state-${item.elementId}`}>
          <Badge tone={view.tone} dot>
            {view.label}
          </Badge>
        </div>
      </div>

      {view.detail && <p className="text-sm text-gray-600">{view.detail}</p>}
      {otherProblems.length > 0 && (
        <Notice tone="warning">
          <ul className="list-disc pl-4">
            {otherProblems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        </Notice>
      )}

      <table className="w-full text-sm" aria-label={`Datos de ${planLabel}`}>
        <thead>
          <tr className="border-b border-gray-200 text-left text-xs uppercase tracking-wide text-gray-500">
            <th className="py-2 pr-4">Campo</th>
            <th className="py-2 pr-4">Dato</th>
            <th className="py-2">De dónde sale</th>
          </tr>
        </thead>
        <tbody>
          {item.rows.map((row) => {
            const problem = row.problem ?? apiFieldErrors[row.key] ?? null;
            return (
              <tr
                key={row.key}
                data-testid={`plan-row-${item.elementId}-${row.key}`}
                className={`border-b border-gray-100 align-top ${problem ? "bg-red-50" : ""}`}
              >
                <td className="py-2 pr-4 text-gray-700">{row.label}</td>
                <td className="py-2 pr-4 font-mono text-gray-900">
                  {row.value ?? <span className="font-sans text-gray-400">Sin dato</span>}
                  {problem && <p className="mt-1 font-sans text-xs text-red-700">{problem}</p>}
                </td>
                <td className="py-2 text-gray-600">
                  {row.provisional ? <Tag>Provisional (guía)</Tag> : row.origin}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {item.provisionalCount > 0 && (
        <p className="text-sm text-gray-600">
          {item.provisionalCount} datos son provisionales: llevan el valor de ejemplo de la guía hasta que se
          defina de dónde salen.
        </p>
      )}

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
      {requestError && <Notice tone="danger">{requestError}</Notice>}
      {warnings.length > 0 && (
        <Notice tone="warning" title="Advertencias de la API">
          <ul className="list-disc pl-4">
            {warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </Notice>
      )}

      {cancelUi.notice}

      <div className="flex flex-wrap justify-end gap-2">
        {cancelUi.button}
        {canRefreshPlan(item) && (
          <Button variant="secondary" onClick={doRefresh} loading={refreshState.isLoading}>
            Actualizar estado
          </Button>
        )}
        {item.canResend ? (
          <Button variant="primary" onClick={() => setConfirming("resend")} loading={registerState.isLoading}>
            Reenviar para verificar
          </Button>
        ) : (
          <Button
            variant="primary"
            disabled={!item.canRegister || registerState.isLoading}
            loading={registerState.isLoading}
            onClick={() => setConfirming("register")}
          >
            Matricular
          </Button>
        )}
      </div>

      {cancelUi.modal}
      <Modal
        open={confirming !== null}
        onClose={() => setConfirming(null)}
        title={confirming === "resend" ? `Reenviar ${planLabel}` : `Matricular ${planLabel} en Siesa`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirming(null)}>
              Cancelar
            </Button>
            <Button variant="primary" onClick={() => doRegister(confirming === "resend")}>
              {confirming === "resend" ? "Reenviar" : "Matricular"}
            </Button>
          </>
        }
      >
        <div className="space-y-2 text-sm text-gray-700">
          {confirming === "resend" ? (
            <>
              <p>No se sabe si la API recibió el envío anterior. Reenviarlo es la única forma de saberlo:</p>
              <ul className="list-disc pl-4">
                <li>si seguía pendiente, la API lo reconoce y no se duplica;</li>
                <li>si ya se había generado, se registra otra vez y hay que avisar a Rymel para que no cargue ambos archivos.</li>
              </ul>
            </>
          ) : (
            <p>
              Se creará un registro real de {planLabel} para Siesa con la referencia{" "}
              <span className="font-mono">{item.reference}</span>.
            </p>
          )}
          {item.provisionalCount > 0 && (
            <Notice tone="warning">
              Se enviarán {item.provisionalCount} valores provisionales de la guía. Avisa a Rymel para que no
              los tome como definitivos.
            </Notice>
          )}
        </div>
      </Modal>
    </Card>
  );
};

export default PlanItemCard;
