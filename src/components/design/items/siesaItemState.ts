import type {
  CancelOutcome,
  ElementSiesaState,
  FieldOrigin,
  GeneralItemPreview,
  RegisterOutcome,
} from "../../../store/apis/siesaApi";

export type Tone = "neutral" | "brand" | "success" | "warning" | "danger";

export const ORIGIN_LABEL: Record<FieldOrigin, string> = {
  NORMA: "Norma",
  DISEÑO: "Diseño",
  TIPO: "Tipo",
  API: "Lo pone la API",
};

/** Cómo se muestra el estado en Siesa de un elemento. */
export const stateView = (
  item: Pick<GeneralItemPreview, "siesa" | "fields"> & { problems?: string[] },
): { label: string; tone: Tone; detail: string | null } => {
  const siesa: ElementSiesaState = item.siesa;
  switch (siesa.state) {
    case "AVAILABLE":
      // Siesa no lo tiene, pero faltan datos de Rymel: el botón no se puede usar.
      return item.problems?.length
        ? { label: "Faltan datos para matricular", tone: "warning", detail: null }
        : { label: "Se puede matricular", tone: "brand", detail: null };
    case "EXISTS": {
      const ours = item.fields.find((field) => field.field === "descripcion")?.value;
      const differs = siesa.description && ours && siesa.description !== ours;
      return {
        label: `Ya existe en Siesa: ítem ${siesa.item}`,
        tone: "success",
        detail: differs ? `En Siesa tiene la descripción «${siesa.description}»` : null,
      };
    }
    case "PENDING":
      return {
        label: "Enviado, pendiente de generarse",
        tone: "warning",
        detail:
          (siesa.apiRecordId ? `Registro ${siesa.apiRecordId} en la API. ` : "") +
          "Rymel carga los archivos en Siesa; después aparece el número de ítem.",
      };
    case "GENERATED":
      return {
        label: "Generado, esperando carga en Siesa",
        tone: "warning",
        detail: siesa.flatFile ? `Archivo ${siesa.flatFile}` : null,
      };
    case "UNVERIFIED":
      return { label: "Por verificar", tone: "warning", detail: siesa.message };
    case "INVALID":
      return { label: "Referencia no válida para Siesa", tone: "danger", detail: siesa.message };
    case "UNREACHABLE":
      return { label: "No se pudo consultar Siesa", tone: "danger", detail: siesa.message };
    case "NOT_CHECKED":
      return { label: "Sin consultar en Siesa", tone: "neutral", detail: siesa.message };
  }
};

/** Mensaje que se muestra después de pulsar Matricular. */
export const outcomeView = (
  outcome: RegisterOutcome,
): { tone: "success" | "info" | "warning" | "danger"; title: string; lines: string[] } => {
  switch (outcome.outcome) {
    case "REGISTERED":
      return {
        tone: outcome.warnings.length ? "warning" : "success",
        title: `Matriculado: registro ${outcome.apiRecordId} en la API, pendiente de generarse`,
        lines: [
          ...outcome.warnings,
          ...(outcome.duplicateFileWarning
            ? ["Avisa a Rymel para que no cargue ambos archivos en Siesa."]
            : []),
        ],
      };
    case "LINKED":
      return {
        tone: "info",
        title: `Ya había un envío pendiente (registro ${outcome.apiRecordId}): quedó asociado`,
        lines: [],
      };
    case "REJECTED":
      if (outcome.reason === "VALIDATION") {
        return {
          tone: "danger",
          title: "Siesa rechazó los datos",
          lines: [
            ...outcome.fieldErrors.map((error) => `${error.label}: ${error.messages.join(" ")}`),
            ...outcome.internalErrors.map((error) => `Error interno de Rymel (${error})`),
          ],
        };
      }
      if (outcome.reason === "OTHER_CATEGORY") {
        return {
          tone: "danger",
          title: `La referencia ya está registrada como ${outcome.category} en Siesa`,
          lines: [],
        };
      }
      return { tone: "danger", title: outcome.message, lines: [] };
    case "UNKNOWN":
      return {
        tone: "warning",
        title: "No se sabe si Siesa recibió la matrícula",
        lines: [outcome.message, "Usa «Actualizar estado» antes de volver a intentarlo."],
      };
  }
};

/** Mensaje que se muestra después de cancelar un envío pendiente (guía v1.2, 6.7). */
export const cancelOutcomeView = (
  outcome: CancelOutcome,
): { tone: "success" | "info" | "warning" | "danger"; title: string; lines: string[] } => {
  switch (outcome.outcome) {
    case "CANCELLED":
      return {
        tone: "success",
        title: "Envío cancelado",
        lines: ["No llegará a ningún archivo plano. Puedes corregir los datos y volver a matricular."],
      };
    case "NOT_FOUND":
      return {
        tone: "success",
        title: "Envío cancelado",
        lines: ["La API ya no tenía ese registro. Puedes volver a matricular."],
      };
    case "GENERATED":
      return {
        tone: "warning",
        title: "No se puede cancelar: ya se generó el archivo plano",
        lines: [
          ...(outcome.flatFile ? [`Archivo ${outcome.flatFile}.`] : []),
          "Si no debe llegar a Siesa, avisa a Rymel para que no cargue ese archivo.",
        ],
      };
    case "PENDING_PLANS":
      return { tone: "warning", title: "Cancela primero los demás planos", lines: [outcome.message] };
    case "CONFLICT":
      return { tone: "danger", title: "No se pudo cancelar", lines: [outcome.message] };
    case "UNKNOWN":
      return {
        tone: "warning",
        title: "No se sabe si se canceló",
        lines: [outcome.message, "Usa «Actualizar estado» para confirmarlo antes de volver a intentarlo."],
      };
  }
};

/** Errores de la API por campo, para mostrarlos junto al campo. */
export const fieldErrorsOf = (outcome: RegisterOutcome | null): Record<string, string> =>
  outcome?.outcome === "REJECTED" && outcome.reason === "VALIDATION"
    ? Object.fromEntries(
        outcome.fieldErrors.map((error) => [error.field, error.messages.join(" ")]),
      )
    : {};

/** Mensaje de un error HTTP de la matrícula (400 faltan datos, 409 no disponible). */
export const requestErrorMessage = (
  error: unknown,
  fallback = "No se pudo matricular. Intenta de nuevo.",
): string => {
  const data = (error as { data?: { message?: string; problems?: string[] } })?.data;
  if (data?.problems?.length) return `${data.message ?? "Faltan datos"}: ${data.problems.join(" · ")}`;
  return data?.message ?? fallback;
};

/** Hay algo que actualizar: un envío previo o un estado en camino. */
export const canRefresh = (item: GeneralItemPreview): boolean =>
  !!item.lastRegistration ||
  ["PENDING", "GENERATED", "UNVERIFIED"].includes(item.siesa.state);
