import { describe, expect, it } from "vitest";
import { generalProblems, planStateView } from "./planItemState";

describe("planStateView", () => {
  it("bloqueos según el motivo", () => {
    expect(planStateView({ state: { state: "BLOCKED", reason: "NO_GENERAL", message: "x" }, problems: [] }).label).toBe("Matricula primero el General");
    expect(planStateView({ state: { state: "BLOCKED", reason: "GENERAL_UNVERIFIED", message: "x" }, problems: [] }).label).toBe("General por verificar");
    expect(planStateView({ state: { state: "BLOCKED", reason: "EXTERNAL_ITEM", message: "x" }, problems: [] })).toMatchObject({ label: "Creado por fuera de Rymel", tone: "danger" });
  });

  it("disponible con y sin faltantes, rechazado y generado", () => {
    expect(planStateView({ state: { state: "AVAILABLE" }, problems: [] }).label).toBe("Se puede matricular");
    expect(planStateView({ state: { state: "AVAILABLE" }, problems: ["x"] }).label).toBe("Faltan datos para matricular");
    expect(planStateView({ state: { state: "REJECTED", message: "Rechazado por la API" }, problems: [] }).tone).toBe("danger");
    expect(planStateView({ state: { state: "GENERATED", apiRecordId: 1, flatFile: "02_Parametros.txt" }, problems: [] }).detail).toBe("Archivo 02_Parametros.txt");
  });
});

describe("generalProblems", () => {
  it("deja solo los problemas que no son de una fila", () => {
    const rows = [{ key: "a", label: "Plan 09", value: null, origin: "", problem: "Falta", provisional: false }];
    expect(generalProblems({ rows, problems: ["Plan 09: Falta", "El tipo no tiene criterios"] })).toEqual(["El tipo no tiene criterios"]);
  });
});
