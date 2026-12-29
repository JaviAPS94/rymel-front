import type { Accessory, SemiFinishedType } from "../../commons/types";
import type { ElementValue, NormElement } from "../../pages/NormPage";

/**
 * Los accesorios elegidos en una misma acción, listos para guardar en la
 * norma: todos con el semielaborado elegido, que es lo que los lleva a su
 * sección de la lista de materiales, y con cantidad 1 si no traen otra.
 */
export const pickAccessories = (
  catalog: Accessory[],
  ids: number[],
  semiFinished: SemiFinishedType,
): Accessory[] =>
  catalog
    .filter((accessory) => ids.includes(accessory.id))
    .map((accessory) => ({ ...accessory, value: accessory.value ?? 1, semiFinished }));

/**
 * Añade los accesorios a cada elemento seleccionado de la norma, sin repetir
 * los que ya tenga. Escribe sobre `elements`, como hacía el formulario.
 */
export const addAccessoriesToElements = (
  elements: NormElement[],
  selectedReferences: string[],
  accessories: Accessory[],
): void => {
  selectedReferences.forEach((reference) => {
    const element = elements.find((el) => el.sapReference === reference);
    if (!element) return;

    const field = element.values.find((v) => v.key === "accesories");
    if (!field) {
      element.values.push({
        key: "accesories",
        name: "Accesorios",
        sapReference: false,
        validations: {},
        descriptionInfo: "Accesorios del elemento",
        value: [...accessories],
        type: "object",
      });
      return;
    }
    if (!Array.isArray(field.value)) return;
    const current = field.value as object[];
    const added = accessories.filter(
      (accessory) => !current.some((existing) => JSON.stringify(existing) === JSON.stringify(accessory)),
    );
    field.value = [...current, ...added];
  });
};

/**
 * Un accesorio de la norma se distingue por el ítem del ERP y su
 * semielaborado: el mismo ítem puede ir en dos semielaborados.
 */
export const sameAccessory = (a: Accessory, b: Accessory): boolean =>
  a.id === b.id && (a.semiFinished?.id ?? null) === (b.semiFinished?.id ?? null);

export const accessoryKey = (accessory: Accessory): string =>
  `${accessory.id}-${accessory.semiFinished?.id ?? "sin"}`;

export const ACCESSORIES_KEY = "accesories";

export const accessoriesField = (value: Accessory[]): ElementValue => ({
  key: ACCESSORIES_KEY,
  name: "Accesorios",
  sapReference: false,
  validations: {},
  descriptionInfo: "Accesorios del elemento",
  value,
  type: "object",
});

/**
 * Suma los accesorios sugeridos del subtipo a los campos de un elemento
 * nuevo, sin repetir los que ya tenga. Sin sugeridos, deja los campos igual.
 */
export const withSuggestedAccessories = (
  fields: ElementValue[],
  suggested: Accessory[],
): ElementValue[] => {
  if (suggested.length === 0) return fields;
  const field = fields.find((f) => f.key === ACCESSORIES_KEY);
  if (!field) return [...fields, accessoriesField(suggested.map((a) => ({ ...a })))];
  const current = Array.isArray(field.value) ? (field.value as Accessory[]) : [];
  const missing = suggested.filter((a) => !current.some((c) => sameAccessory(c, a)));
  return fields.map((f) =>
    f.key === ACCESSORIES_KEY ? { ...f, value: [...current, ...missing] } : f,
  );
};

const mapAccessories = (
  fields: ElementValue[],
  change: (list: Accessory[]) => Accessory[],
): ElementValue[] =>
  fields
    .map((field) =>
      field.key === ACCESSORIES_KEY && Array.isArray(field.value)
        ? { ...field, value: change(field.value as Accessory[]) }
        : field,
    )
    .filter(
      (field) =>
        field.key !== ACCESSORIES_KEY ||
        (Array.isArray(field.value) && field.value.length > 0),
    );

/** Quita solo esa fila (ítem y semielaborado); sin accesorios, quita el campo. */
export const removeAccessory = (fields: ElementValue[], target: Accessory): ElementValue[] =>
  mapAccessories(fields, (list) => list.filter((a) => !sameAccessory(a, target)));

/** Cambia la cantidad de esa fila (ítem y semielaborado). */
export const setAccessoryQuantity = (
  fields: ElementValue[],
  target: Accessory,
  value: number,
): ElementValue[] =>
  mapAccessories(fields, (list) => list.map((a) => (sameAccessory(a, target) ? { ...a, value } : a)));
