import { useState } from "react";
import { Badge, Button, Card, Modal, Notice } from "@rymel/ui";
import {
  useCancelGeneralMutation,
  useRefreshGeneralMutation,
  useRegisterGeneralMutation,
  type GeneralItemPreview,
  type RegisterOutcome,
} from "../../../store/apis/siesaApi";
import {
  ORIGIN_LABEL,
  canRefresh,
  fieldErrorsOf,
  outcomeView,
  requestErrorMessage,
  stateView,
} from "./siesaItemState";
import { useCancelSubmission } from "./CancelSubmission";

/**
 * Vista preliminar del General de producto terminado de un elemento: lo que
 * se enviará a Siesa, de dónde sale cada dato, lo que falta y el estado en
 * Siesa. «Matricular» crea un registro real.
 */
const GeneralItemCard = ({
  designId,
  item,
  onRetry,
}: {
  designId: number;
  item: GeneralItemPreview;
  onRetry: () => void;
}) => {
  const [register, registerState] = useRegisterGeneralMutation();
  const [refresh, refreshState] = useRefreshGeneralMutation();
  const [cancel] = useCancelGeneralMutation();
  const [confirming, setConfirming] = useState(false);
  const [outcome, setOutcome] = useState<RegisterOutcome | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);

  const reference = item.fields.find((field) => field.field === "referencia")?.value;
  const view = stateView(item);
  const apiFieldErrors = fieldErrorsOf(outcome);
  const result = outcome && outcomeView(outcome);
  const last = item.lastRegistration;
  const cancelUi = useCancelSubmission({
    planLabel: "General",
    apiRecordId: last?.apiRecordId,
    canCancel: item.canCancel,
    note: "El General se cancela de último: si Parámetros, Criterios o Descripciones técnicas siguen pendientes, cancélalos antes en su subpestaña.",
    onCancel: async () => (await cancel({ designId, elementId: item.elementId }).unwrap()).outcome,
    onDone: () => setOutcome(null),
  });

  const doRegister = async () => {
    setConfirming(false);
    setRequestError(null);
    try {
      const response = await register({ designId, elementId: item.elementId }).unwrap();
      setOutcome(response.outcome);
    } catch (error) {
      setOutcome(null);
      setRequestError(requestErrorMessage(error));
    }
  };

  const doRefresh = async () => {
    setRequestError(null);
    try {
      await refresh({ designId, elementId: item.elementId }).unwrap();
      setOutcome(null);
    } catch (error) {
      setRequestError(requestErrorMessage(error));
    }
  };

  return (
    <Card
      as="section"
      aria-label={`Ítem del elemento ${item.elementId}`}
      className="space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-gray-500">
            Elemento {item.elementId}
          </p>
          <p className="font-mono text-sm text-gray-900">{reference ?? "Sin referencia"}</p>
        </div>
        <div data-testid={`siesa-state-${item.elementId}`}>
          <Badge tone={view.tone} dot>
            {view.label}
          </Badge>
        </div>
      </div>

      {view.detail && <p className="text-sm text-gray-600">{view.detail}</p>}
      {item.fromOtherDesign && last && (
        <p className="text-sm text-gray-600">
          Enviado desde el diseño {last.designId}
          {last.createdBy ? ` por ${last.createdBy}` : ""}.
        </p>
      )}

      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {item.fields.map((field) => {
          const problem = field.problem ?? apiFieldErrors[field.field] ?? null;
          return (
            <div
              key={field.field}
              data-testid={`field-${item.elementId}-${field.field}`}
              className={`rounded-xl border px-3 py-2 ${problem ? "border-red-300 bg-red-50" : "border-gray-200"}`}
            >
              <dt className="flex items-center justify-between text-xs text-gray-500">
                <span>{field.label}</span>
                <span>{ORIGIN_LABEL[field.origin]}</span>
              </dt>
              <dd className="font-mono text-sm text-gray-900">
                {field.value ?? <span className="font-sans text-gray-400">Sin dato</span>}
              </dd>
              {problem && <p className="mt-1 text-xs text-red-700">{problem}</p>}
            </div>
          );
        })}
      </dl>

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
      {!result && last?.warnings.length ? (
        <Notice tone="warning" title="Advertencias de la API">
          <ul className="list-disc pl-4">
            {last.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </Notice>
      ) : null}

      {cancelUi.notice}

      <div className="flex flex-wrap justify-end gap-2">
        {cancelUi.button}
        {item.siesa.state === "UNREACHABLE" && (
          <Button variant="secondary" onClick={onRetry}>
            Reintentar
          </Button>
        )}
        {canRefresh(item) && (
          <Button variant="secondary" onClick={doRefresh} loading={refreshState.isLoading}>
            Actualizar estado
          </Button>
        )}
        <span
          title={
            item.canRegister
              ? undefined
              : item.problems.length
                ? "Completa los datos que faltan"
                : "Este ítem no se puede matricular en este momento"
          }
        >
          <Button
            variant="primary"
            disabled={!item.canRegister || registerState.isLoading}
            loading={registerState.isLoading}
            onClick={() => setConfirming(true)}
          >
            Matricular
          </Button>
        </span>
      </div>

      {cancelUi.modal}
      <Modal
        open={confirming}
        onClose={() => setConfirming(false)}
        title="Matricular en Siesa"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirming(false)}>
              Cancelar
            </Button>
            <Button variant="primary" onClick={doRegister}>
              Matricular
            </Button>
          </>
        }
      >
        <p className="text-sm text-gray-700">
          Se creará un registro real para Siesa con la referencia{" "}
          <span className="font-mono">{reference}</span>. Rymel lo cargará en Siesa como
          producto terminado.
        </p>
      </Modal>
    </Card>
  );
};

export default GeneralItemCard;
