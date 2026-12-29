/**
 * Campos de selección del elemento (change `element-field-select`).
 *
 * El administrador define el campo con `type: "select"`, el tipo de su valor
 * (`valueType`) y sus opciones. El formulario lo guarda con `valueType` como
 * tipo, así la referencia SAP, la hoja de cálculo y las plantillas lo tratan
 * igual que a un número o un texto. Las opciones solo viven en pantalla.
 */

export interface FieldOption {
  label: string;
  value: string;
}

type Definition = Record<string, unknown> | undefined;

const optionsOf = (definition: Definition): FieldOption[] | undefined => {
  if (definition?.type !== "select" || !Array.isArray(definition.options)) {
    return undefined;
  }
  return (definition.options as Record<string, unknown>[])
    .filter((option) => option && option.value !== undefined && option.value !== null)
    .map((option) => ({
      label: String(option.label ?? option.value),
      value: String(option.value),
    }));
};

/** Tipo con el que se guarda el valor: el de la opción en una selección. */
export const storedType = (definition: Definition): string =>
  definition?.type === "select"
    ? definition.valueType === "number"
      ? "number"
      : "string"
    : String(definition?.type ?? "string");

/** `{ options }` si la definición es una selección; si no, nada. */
export const selectPart = (definition: Definition): { options?: FieldOption[] } => {
  const options = optionsOf(definition);
  return options ? { options } : {};
};

/**
 * Agrega las opciones de la definición a los valores de un elemento guardado,
 * que no las traen.
 */
export const withOptions = <T extends { key: string }>(
  values: T[],
  base: Record<string, Record<string, unknown>> | undefined,
): (T & { options?: FieldOption[] })[] =>
  values.map((value) => ({ ...value, ...selectPart(base?.[value.key]) }));

/** Error si el valor no es una de las opciones, o `null`. */
export const validateSelectField = (
  name: string,
  value: unknown,
  options: FieldOption[],
): string | null =>
  options.some((option) => option.value === String(value ?? ""))
    ? null
    : `${name} debe ser una de sus opciones.`;

/** La etiqueta de un valor, o el valor si no es una opción conocida. */
export const optionLabel = (value: unknown, options?: FieldOption[]): string => {
  const text = String(value ?? "");
  return options?.find((option) => option.value === text)?.label ?? text;
};
