import type { Accessory } from "../../commons/types";
import type { ElementValue } from "../../pages/NormPage";
import {
  ACCESSORIES_KEY,
  accessoriesField,
  accessoryKey,
} from "./accessoryAssignment";
import { fieldFromDefinition, isDefault } from "./selectField";

/**
 * Cargar en un elemento la estructura de otro subtipo (change
 * `load-subtype-structure`): sus campos y sus accesorios sugeridos. El
 * elemento sigue siendo de su subtipo.
 */

const SPECIFICATION_KEY = "specification";

/** ¿El usuario escribió un valor? Uno vacío o el valor por defecto no cuentan. */
const written = (field: ElementValue): boolean =>
  !isDefault(field) &&
  field.value !== undefined &&
  field.value !== null &&
  String(field.value).trim() !== "";

export const accessoriesOf = (fields: ElementValue[]): Accessory[] => {
  const field = fields.find((candidate) => candidate.key === ACCESSORIES_KEY);
  return Array.isArray(field?.value) ? (field.value as Accessory[]) : [];
};

const signature = (accessories: Accessory[]) =>
  accessories
    .map((accessory) => `${accessoryKey(accessory)}:${accessory.value ?? 1}`)
    .sort()
    .join("|");

/**
 * ¿Hay algo que se perdería al cargar otra estructura? Un valor escrito, o
 * accesorios distintos de los que se precargaron (`baseline`).
 */
export const hasEnteredData = (
  fields: ElementValue[],
  baseline: Accessory[],
): boolean =>
  fields.some(
    (field) =>
      field.key !== ACCESSORIES_KEY &&
      field.key !== SPECIFICATION_KEY &&
      written(field),
  ) || signature(accessoriesOf(fields)) !== signature(baseline);

/**
 * Los campos del elemento con la estructura de otro subtipo: los de su
 * conjunto, en su orden y con su valor por defecto, salvo los que comparten
 * clave con uno que el usuario ya escribió, que conservan el valor. La
 * especificación no cambia y los accesorios pasan a ser los sugeridos.
 */
export const loadStructure = (
  fields: ElementValue[],
  base: Record<string, Record<string, unknown>>,
  suggested: Accessory[],
): ElementValue[] => {
  const byKey = new Map(fields.map((field) => [field.key, field]));
  const loaded = Object.entries(base).map(([key, definition]) => {
    const field = fieldFromDefinition(key, definition) as ElementValue;
    const current = byKey.get(key);
    return current && written(current) ? { ...field, value: current.value } : field;
  });
  const specification = byKey.get(SPECIFICATION_KEY);
  return [
    ...loaded,
    ...(specification ? [specification] : []),
    ...(suggested.length
      ? [accessoriesField(suggested.map((accessory) => ({ ...accessory })))]
      : []),
  ];
};
