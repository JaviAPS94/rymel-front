/**
 * Campos del elemento desde su definición: selección (change
 * `element-field-select`) y valor por defecto (change `element-field-default`).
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

type Base = Record<string, Record<string, unknown>> | undefined;

/** El valor por defecto de la definición, o `undefined` si no tiene. */
const defaultOf = (definition: Definition): unknown =>
  definition?.value === undefined || definition.value === null || definition.value === ""
    ? undefined
    : definition.value;

/**
 * Un campo del formulario desde su definición: arranca con el valor por
 * defecto (change `element-field-default`).
 */
export const fieldFromDefinition = (key: string, definition: Record<string, unknown>) => {
  const defaultValue = defaultOf(definition);
  return {
    key,
    name: String(definition.label ?? key),
    value: defaultValue,
    type: storedType(definition),
    ...selectPart(definition),
    ...(defaultValue === undefined ? {} : { defaultValue }),
    sapReference: definition.sapReference === true,
    validations: (definition.validations as Record<string, unknown>) ?? {},
    descriptionInfo: String(definition.descriptionInfo ?? ""),
  };
};

/**
 * Los valores de un elemento guardado, completados con su definición: las
 * opciones y el valor por defecto (que no se guardan) y los campos que el
 * conjunto agregó después de guardarse el elemento, con su valor por defecto.
 * Los nuevos van antes de la especificación, en el orden del conjunto.
 */
export const withDefinition = <T extends { key: string }>(values: T[], base: Base): T[] => {
  if (!base) return values;
  const known = new Set(values.map((value) => value.key));
  const completed = values.map((value) => {
    const definition = base[value.key];
    const defaultValue = defaultOf(definition);
    return {
      ...value,
      ...selectPart(definition),
      ...(defaultValue === undefined ? {} : { defaultValue }),
    };
  });
  const missing = Object.entries(base)
    .filter(([key]) => !known.has(key))
    .map(([key, definition]) => fieldFromDefinition(key, definition) as unknown as T);
  if (!missing.length) return completed;
  const at = completed.findIndex((value) => value.key === "specification");
  return at === -1
    ? [...completed, ...missing]
    : [...completed.slice(0, at), ...missing, ...completed.slice(at)];
};

/** ¿El campo sigue con el valor por defecto de su definición? */
export const isDefault = (field: { value?: unknown; defaultValue?: unknown }): boolean =>
  field.defaultValue !== undefined && String(field.value ?? "") === String(field.defaultValue);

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
