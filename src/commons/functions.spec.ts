/** Validación de campos de texto con el patrón que guarda el administrador. */
import { describe, expect, it } from "vitest";
import { toPattern, validateStringField } from "./functions";

describe("pattern de un campo de texto", () => {
  it("acepta el patrón como texto, que es como llega de la base", () => {
    expect(validateStringField("Conexión", "DYN5", { pattern: "^[A-Z]{2,3}[0-9]+$" })).toEqual([]);
    expect(validateStringField("Conexión", "dyn5", { pattern: "^[A-Z]{2,3}[0-9]+$" })).toEqual([
      "Conexión no esta dentro de los valores permitidos.",
    ]);
  });

  it("sigue aceptando una expresión regular", () => {
    expect(validateStringField("X", "abc", { pattern: /^\d+$/ })).toHaveLength(1);
  });

  it("un patrón inválido o vacío no valida ni rompe", () => {
    expect(toPattern("([")).toBeNull();
    expect(toPattern("")).toBeNull();
    expect(validateStringField("X", "lo que sea", { pattern: "([" })).toEqual([]);
  });
});
