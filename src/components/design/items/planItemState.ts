import type { PlanItemPreview } from "../../../store/apis/siesaApi";
import type { Tone } from "./siesaItemState";

/** Cómo se muestra el estado de Parámetros, Criterios o Descripciones técnicas. */
export const planStateView = (
  item: Pick<PlanItemPreview, "state" | "problems">,
): { label: string; tone: Tone; detail: string | null } => {
  const state = item.state;
  switch (state.state) {
    case "BLOCKED":
      return state.reason === "NO_GENERAL"
        ? { label: "Matricula primero el General", tone: "warning", detail: null }
        : state.reason === "GENERAL_UNVERIFIED"
          ? { label: "General por verificar", tone: "warning", detail: state.message }
          : { label: "Creado por fuera de Rymel", tone: "danger", detail: state.message };
    case "AVAILABLE":
      return item.problems.length
        ? { label: "Faltan datos para matricular", tone: "warning", detail: null }
        : { label: "Se puede matricular", tone: "brand", detail: null };
    case "REJECTED":
      return {
        label: "Rechazado",
        tone: "danger",
        detail: `${state.message}. Corrige los datos y vuelve a matricular.`,
      };
    case "PENDING":
      return {
        label: "Enviado, pendiente de generarse",
        tone: "warning",
        detail: state.apiRecordId ? `Registro ${state.apiRecordId} en la API.` : null,
      };
    case "GENERATED":
      return {
        label: "Generado, esperando carga en Siesa",
        tone: "warning",
        detail: state.flatFile ? `Archivo ${state.flatFile}` : null,
      };
    case "UNVERIFIED":
      return { label: "Por verificar", tone: "warning", detail: state.message };
  }
};

/** Problemas que no son de una fila (p. ej. «el tipo no tiene criterios»). */
export const generalProblems = (item: Pick<PlanItemPreview, "problems" | "rows">): string[] =>
  item.problems.filter(
    (problem) => !item.rows.some((row) => row.problem && problem === `${row.label}: ${row.problem}`),
  );

/** Hay un envío cuyo estado se puede consultar en la API. */
export const canRefreshPlan = (item: PlanItemPreview): boolean =>
  typeof item.lastRegistration?.apiRecordId === "number" &&
  (item.state.state === "PENDING" || item.state.state === "GENERATED");
