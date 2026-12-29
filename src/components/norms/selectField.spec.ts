import { describe, expect, it } from "vitest";
import { optionLabel, selectPart, storedType, validateSelectField, withOptions } from "./selectField";

const PHASES = {
  label: "Fases",
  type: "select",
  valueType: "number",
  options: [
    { label: "1 · Monofásico", value: "1" },
    { label: "3 · Trifásico", value: 3 },
  ],
};

describe("selectField", () => {
  it("guarda con el tipo del valor; los demás campos conservan el suyo", () => {
    expect(storedType(PHASES)).toBe("number");
    expect(storedType({ type: "select", valueType: "string" })).toBe("string");
    expect(storedType({ type: "number" })).toBe("number");
  });

  it("normaliza las opciones a texto y solo en una selección", () => {
    expect(selectPart(PHASES).options).toEqual([
      { label: "1 · Monofásico", value: "1" },
      { label: "3 · Trifásico", value: "3" },
    ]);
    expect(selectPart({ type: "number" })).toEqual({});
  });

  it("agrega las opciones a valores guardados", () => {
    const [phases, power] = withOptions([{ key: "phases" }, { key: "power" }], {
      phases: PHASES,
      power: { type: "number" },
    });
    expect(phases.options).toHaveLength(2);
    expect(power.options).toBeUndefined();
  });

  it("valida y muestra la etiqueta", () => {
    const options = selectPart(PHASES).options!;
    expect(validateSelectField("Fases", 3, options)).toBeNull();
    expect(validateSelectField("Fases", "2", options)).toBe("Fases debe ser una de sus opciones.");
    expect(optionLabel("3", options)).toBe("3 · Trifásico");
    expect(optionLabel("9", options)).toBe("9");
  });
});
