import { describe, expect, it } from "vitest";
import {
  fieldFromDefinition,
  isDefault,
  optionLabel,
  selectPart,
  storedType,
  validateSelectField,
  withDefinition,
} from "./selectField";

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

  it("agrega las opciones y el valor por defecto a valores guardados", () => {
    const [phases, power] = withDefinition([{ key: "phases" }, { key: "power" }], {
      phases: { ...PHASES, value: "1" },
      power: { type: "number" },
    });
    expect(phases).toMatchObject({ defaultValue: "1" });
    expect((phases as { options?: unknown[] }).options).toHaveLength(2);
    expect(power).toEqual({ key: "power" });
  });

  it("agrega antes de la especificación los campos que el elemento no tiene", () => {
    const values = withDefinition(
      [
        { key: "power", value: 25 },
        { key: "specification", value: "ST" },
      ],
      { power: { label: "Potencia", type: "number" }, phases: { ...PHASES, value: "1" } },
    );
    expect(values.map((value) => value.key)).toEqual(["power", "phases", "specification"]);
    expect(values[1]).toMatchObject({ name: "Fases", type: "number", value: "1", defaultValue: "1" });
  });

  it("un campo nuevo arranca con su valor por defecto, o vacío", () => {
    expect(fieldFromDefinition("power", { label: "Potencia", type: "number", value: 25 })).toMatchObject({
      key: "power",
      name: "Potencia",
      type: "number",
      value: 25,
      defaultValue: 25,
    });
    expect(fieldFromDefinition("power", { label: "Potencia", type: "number" }).value).toBeUndefined();
  });

  it("sabe si un campo sigue con su valor por defecto", () => {
    expect(isDefault({ value: 25, defaultValue: 25 })).toBe(true);
    expect(isDefault({ value: "25", defaultValue: 25 })).toBe(true);
    expect(isDefault({ value: "30", defaultValue: 25 })).toBe(false);
    expect(isDefault({ value: "" })).toBe(false);
  });

  it("valida y muestra la etiqueta", () => {
    const options = selectPart(PHASES).options!;
    expect(validateSelectField("Fases", 3, options)).toBeNull();
    expect(validateSelectField("Fases", "2", options)).toBe("Fases debe ser una de sus opciones.");
    expect(optionLabel("3", options)).toBe("3 · Trifásico");
    expect(optionLabel("9", options)).toBe("9");
  });
});
