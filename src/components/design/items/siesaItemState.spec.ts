import { describe, expect, it } from "vitest";
import { canRefresh, fieldErrorsOf, outcomeView, requestErrorMessage, stateView } from "./siesaItemState";
import type { GeneralItemPreview } from "../../../store/apis/siesaApi";

const fields = [
  { field: "descripcion" as const, label: "Descripción", value: "TRAFO 1F 25KVA 220/120 CT ST", origin: "NORMA" as const, problem: null },
];
const view = (siesa: GeneralItemPreview["siesa"]) => stateView({ siesa, fields });

describe("stateView", () => {
  it("cada estado de Siesa tiene su etiqueta", () => {
    expect(view({ state: "AVAILABLE" }).label).toBe("Se puede matricular");
    expect(stateView({ siesa: { state: "AVAILABLE" }, fields, problems: ["Falta algo"] }).label).toBe(
      "Faltan datos para matricular",
    );
    expect(view({ state: "EXISTS", item: "0600749", description: null }).label).toBe("Ya existe en Siesa: ítem 0600749");
    expect(view({ state: "PENDING", apiRecordId: 15 })).toMatchObject({ label: "Enviado, pendiente de generarse", tone: "warning" });
    expect(view({ state: "GENERATED", apiRecordId: 15, flatFile: "01_General_x.txt" }).detail).toBe("Archivo 01_General_x.txt");
    expect(view({ state: "UNREACHABLE", reason: "SIESA_UNAVAILABLE", message: "No se pudo consultar Siesa en este momento" })).toMatchObject({ label: "No se pudo consultar Siesa", tone: "danger" });
    expect(view({ state: "UNVERIFIED", message: "x" }).label).toBe("Por verificar");
  });

  it("muestra la descripción de Siesa si es distinta de la de Rymel", () => {
    expect(view({ state: "EXISTS", item: "0600749", description: "TRAFO 1F 25KVA 220/120 CT" }).detail).toBe(
      "En Siesa tiene la descripción «TRAFO 1F 25KVA 220/120 CT»",
    );
    expect(view({ state: "EXISTS", item: "0600749", description: "TRAFO 1F 25KVA 220/120 CT ST" }).detail).toBeNull();
  });
});

describe("outcomeView", () => {
  it("advertencia de archivo duplicado: pide avisar a Rymel", () => {
    const result = outcomeView({
      outcome: "REGISTERED",
      apiRecordId: 15,
      status: "Pendiente",
      warnings: ["Ya se había generado antes un plano General para esta referencia."],
      duplicateFileWarning: true,
      location: null,
    });
    expect(result.tone).toBe("warning");
    expect(result.lines).toContain("Avisa a Rymel para que no cargue ambos archivos en Siesa.");
  });

  it("rechazo por datos: cada error con el nombre de Rymel, y el error por campo", () => {
    const outcome = {
      outcome: "REJECTED" as const,
      reason: "VALIDATION" as const,
      fieldErrors: [{ field: "descripcionCorta", label: "Descripción corta (código de diseño)", messages: ["Máximo 20."] }],
      internalErrors: [],
    };
    expect(outcomeView(outcome).lines).toEqual(["Descripción corta (código de diseño): Máximo 20."]);
    expect(fieldErrorsOf(outcome)).toEqual({ descripcionCorta: "Máximo 20." });
  });

  it("otro tipo de ítem, enlazado y sin respuesta", () => {
    expect(outcomeView({ outcome: "REJECTED", reason: "OTHER_CATEGORY", category: "Semielaborado", message: "x" }).title).toBe(
      "La referencia ya está registrada como Semielaborado en Siesa",
    );
    expect(outcomeView({ outcome: "LINKED", apiRecordId: 15 }).tone).toBe("info");
    expect(outcomeView({ outcome: "UNKNOWN", reason: "TIMEOUT", message: "x" }).title).toBe("No se sabe si Siesa recibió la matrícula");
  });
});

describe("ayudas", () => {
  it("mensaje de los errores HTTP de la matrícula", () => {
    expect(requestErrorMessage({ status: 400, data: { message: "Faltan datos para matricular en Siesa", problems: ["A", "B"] } })).toBe(
      "Faltan datos para matricular en Siesa: A · B",
    );
    expect(requestErrorMessage({ status: 409, data: { message: "Este ítem no se puede matricular en este momento" } })).toBe(
      "Este ítem no se puede matricular en este momento",
    );
  });

  it("se puede actualizar si hay un envío o un estado en camino", () => {
    const base = { elementId: 1, fields, problems: [], fromOtherDesign: false, canRegister: false, canCancel: false, lastRegistration: null };
    expect(canRefresh({ ...base, siesa: { state: "AVAILABLE" } })).toBe(false);
    expect(canRefresh({ ...base, siesa: { state: "PENDING", apiRecordId: 1 } })).toBe(true);
  });
});
