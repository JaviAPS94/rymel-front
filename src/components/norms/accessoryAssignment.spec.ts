/**
 * Accesorios sugeridos del subtipo en un elemento nuevo, y quitar o cambiar
 * la cantidad de una sola fila (ítem + semielaborado).
 */
import { describe, expect, it } from "vitest";
import type { Accessory } from "../../commons/types";
import type { ElementValue } from "../../pages/NormPage";
import {
  removeAccessory,
  sameAccessory,
  setAccessoryQuantity,
  withSuggestedAccessories,
} from "./accessoryAssignment";

const BOBINA = { id: 1, name: "Bobina", code: "BOBINA" };
const TANQUE = { id: 4, name: "TanquePintado", code: "TANQUEPINTADO" };
const aceite = (semiFinished = TANQUE, value = 2): Accessory => ({
  id: 748,
  reference: "MPIN-5-01-2-001",
  description: "ACEITE BIODEGRADABLE FR3",
  unitOfMeasurement: "LTS",
  averageCost: 7655.82,
  lastCost: 13590,
  value,
  semiFinished,
});
const tornillo: Accessory = {
  id: 19396,
  reference: "11020112",
  description: "KIT TORNILLO Y TUERCA",
  unitOfMeasurement: "JUEG",
  value: 4,
  semiFinished: BOBINA,
};
const power: ElementValue = {
  key: "power",
  name: "Potencia",
  type: "number",
  value: "",
  sapReference: true,
  validations: {},
  descriptionInfo: "",
};
const accessoriesOf = (fields: ElementValue[]) =>
  fields.find((f) => f.key === "accesories")?.value as Accessory[] | undefined;

describe("withSuggestedAccessories", () => {
  it("sin sugeridos deja los campos igual", () => {
    const fields = [power];
    expect(withSuggestedAccessories(fields, [])).toBe(fields);
  });

  it("crea el campo de accesorios con los sugeridos, como lo guarda la norma", () => {
    const fields = withSuggestedAccessories([power], [aceite(), tornillo]);
    expect(fields[0]).toBe(power);
    expect(fields[1]).toEqual({
      key: "accesories",
      name: "Accesorios",
      sapReference: false,
      validations: {},
      descriptionInfo: "Accesorios del elemento",
      value: [aceite(), tornillo],
      type: "object",
    });
  });

  it("no repite los que ya están, pero sí el mismo ítem en otro semielaborado", () => {
    const start = withSuggestedAccessories([power], [aceite()]);
    const fields = withSuggestedAccessories(start, [aceite(), aceite(BOBINA, 1)]);
    expect(accessoriesOf(fields)).toEqual([aceite(), aceite(BOBINA, 1)]);
  });
});

describe("una sola fila", () => {
  const fields = withSuggestedAccessories([power], [aceite(), aceite(BOBINA, 1), tornillo]);

  it("quitar el ítem de un semielaborado deja el del otro", () => {
    expect(accessoriesOf(removeAccessory(fields, aceite(BOBINA)))).toEqual([aceite(), tornillo]);
  });

  it("quitar el último quita el campo", () => {
    const one = withSuggestedAccessories([power], [tornillo]);
    expect(removeAccessory(one, tornillo)).toEqual([power]);
  });

  it("cambiar la cantidad toca solo esa fila", () => {
    expect(accessoriesOf(setAccessoryQuantity(fields, aceite(BOBINA), 7))).toEqual([
      aceite(),
      aceite(BOBINA, 7),
      tornillo,
    ]);
  });

  it("sameAccessory compara ítem y semielaborado", () => {
    expect(sameAccessory(aceite(), aceite(TANQUE, 9))).toBe(true);
    expect(sameAccessory(aceite(), aceite(BOBINA))).toBe(false);
  });
});
