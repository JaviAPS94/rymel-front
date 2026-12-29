import { describe, expect, it } from "vitest";
import type { Accessory } from "../../commons/types";
import type { ElementValue } from "../../pages/NormPage";
import { accessoriesOf, hasEnteredData, loadStructure } from "./subTypeStructure";

const field = (key: string, value: unknown, extra: Partial<ElementValue> = {}): ElementValue => ({
  key,
  name: key,
  type: "string",
  value,
  sapReference: true,
  validations: {},
  descriptionInfo: "",
  ...extra,
});
const acc = (id: number, value = 1): Accessory => ({ id, reference: `R${id}`, description: `A${id}`, value });
const accessories = (list: Accessory[]) => field("accesories", list, { type: "object", sapReference: false });

describe("hasEnteredData", () => {
  it("un formulario recién abierto no tiene datos", () => {
    const fields = [field("power", undefined), field("phases", "1", { defaultValue: "1" }), field("specification", "ST"), accessories([acc(1)])];
    expect(hasEnteredData(fields, [acc(1)])).toBe(false);
  });

  it("un valor escrito cuenta", () => {
    expect(hasEnteredData([field("power", "25")], [])).toBe(true);
  });

  it("cambiar los accesorios precargados cuenta", () => {
    expect(hasEnteredData([accessories([acc(1, 2)])], [acc(1)])).toBe(true);
    expect(hasEnteredData([accessories([acc(1), acc(2)])], [acc(1)])).toBe(true);
    expect(hasEnteredData([], [acc(1)])).toBe(true);
  });
});

describe("loadStructure", () => {
  const BASE = {
    phases: { label: "Fases", type: "number", value: 3 },
    power: { label: "Potencia", type: "number" },
    bil: { label: "BIL", type: "number", value: 95 },
  };

  it("trae los campos del otro conjunto, conserva lo escrito en claves comunes y la especificación", () => {
    const current = [
      field("power", "25"),
      field("phases", "1", { defaultValue: "1" }),
      field("connection", "CG"),
      field("specification", "A"),
      accessories([acc(1)]),
    ];
    const loaded = loadStructure(current, BASE, [acc(7), acc(8)]);
    expect(loaded.map((f) => f.key)).toEqual(["phases", "power", "bil", "specification", "accesories"]);
    // Fases seguía con su valor por defecto: toma el del otro conjunto.
    expect(loaded[0]).toMatchObject({ value: 3, defaultValue: 3, type: "number" });
    expect(loaded[1]).toMatchObject({ value: "25", name: "Potencia" });
    expect(loaded[2]).toMatchObject({ value: 95 });
    expect(loaded[3].value).toBe("A");
    expect(accessoriesOf(loaded).map((a) => a.id)).toEqual([7, 8]);
  });

  it("sin sugeridos, el elemento queda sin accesorios", () => {
    const loaded = loadStructure([accessories([acc(1)])], BASE, []);
    expect(accessoriesOf(loaded)).toEqual([]);
  });
});
