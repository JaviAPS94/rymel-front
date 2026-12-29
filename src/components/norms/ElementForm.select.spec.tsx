/** @vitest-environment jsdom */
/**
 * Campo de selección del elemento (change `element-field-select`): se elige
 * de un desplegable y se guarda el valor con el tipo de la opción, como hoy.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { SubType } from "../../commons/types";
import type { NormData } from "../../pages/NormPage";

const state = vi.hoisted(() => ({
  editBase: undefined as Record<string, unknown> | undefined, editingElement: null as number | null }));

vi.mock("../../store", () => ({
  useGetSuggestedAccessoriesQuery: () => ({ isSuccess: true, isError: false, isFetching: false, data: [] }),
  subTypeApi: { endpoints: { getSubTypeById: { initiate: vi.fn() } } },
  useGetSubTypeByIdQuery: (_id: number, options: { skip?: boolean }) =>
    options.skip ? {} : { data: { field: { base: state.editBase } } },
}));
vi.mock("react-redux", () => ({ useDispatch: () => vi.fn() }));
vi.mock("../../hooks/useNorm", () => ({
  useNorm: () => ({ editingElement: state.editingElement, handleDisableEdit: vi.fn() }),
}));
vi.mock("./SapReferenceField", () => ({ default: () => null }));
vi.mock("./SpecialSpecification", () => ({ default: () => null }));
vi.mock("./Accesories", () => ({ default: () => null }));
vi.mock("./SemiFinished", () => ({ default: () => null }));

import ElementForm from "./ElementForm";

const BASE = {
  phases: {
    label: "Fases",
    type: "select",
    valueType: "number",
    sapReference: true,
    options: [
      { label: "1 · Monofásico", value: "1" },
      { label: "3 · Trifásico", value: "3" },
    ],
  },
};
const SUBTYPES = [{ id: 1002, name: "Convencional" }] as unknown as SubType[];
const norm = (elements: NormData["elements"] = []): NormData => ({
  name: "NTC",
  version: "1",
  country: 1,
  normFile: null,
  elements,
});

const renderForm = (normData = norm()) => {
  const onAdd = vi.fn();
  render(
    <ElementForm
      baseFieldsValue={BASE}
      handleAddElementToNorm={onAdd}
      handleUpdateElementNorm={vi.fn()}
      handleResetStatesAfterUpdateElementNorm={vi.fn()}
      normData={normData}
      subTypeId={1002}
      subTypes={SUBTYPES}
    />,
  );
  return onAdd;
};
const phases = () => screen.getByRole("combobox", { name: "Fases" }) as HTMLInputElement;
const insert = () => fireEvent.click(screen.getByRole("button", { name: /Insertar elemento a la norma/ }));

beforeEach(() => {
  state.editingElement = null;
  state.editBase = undefined;
});

describe("ElementForm: campo de selección", () => {
  it("muestra las etiquetas y guarda el valor con el tipo numérico", () => {
    const onAdd = renderForm();
    expect(phases().placeholder).toBe("Elige una opción");
    fireEvent.click(phases());
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
      "1 · Monofásico",
      "3 · Trifásico",
    ]);
    fireEvent.click(screen.getByRole("option", { name: "3 · Trifásico" }));
    expect(phases().value).toBe("3 · Trifásico");
    insert();

    expect(onAdd).toHaveBeenCalled();
    const value = onAdd.mock.calls[0][0].values.find((v: { key: string }) => v.key === "phases");
    expect(value).toMatchObject({ key: "phases", name: "Fases", type: "number", value: "3" });
  });

  it("sin elegir avisa que no puede ser vacío", () => {
    const onAdd = renderForm();
    insert();
    expect(screen.getByText("Este campo es obligatorio, debes llenarlo.")).toBeTruthy();
    expect(onAdd).not.toHaveBeenCalled();
  });

  it("al editar un elemento guardado recupera las opciones de la definición de su subtipo", () => {
    state.editingElement = 0;
    state.editBase = BASE;
    renderForm(
      norm([
        {
          subType: 1002,
          subTypeName: "Convencional",
          sapReference: "X",
          values: [
            { key: "phases", name: "Fases", type: "number", value: "1", sapReference: true, validations: {}, descriptionInfo: "" },
            { key: "specification", name: "Especificación", type: "string", value: "ST", sapReference: true, validations: {}, descriptionInfo: "" },
          ],
        },
      ]),
    );
    expect(phases().value).toBe("1 · Monofásico");
  });

  describe("valor por defecto", () => {
    const WITH_DEFAULTS = {
      phases: { ...BASE.phases, value: "1" },
      power: { label: "Potencia [kVA]", type: "number", value: 25, validations: { positives: true } },
      connection: { label: "Conexión", type: "string", value: "CT" },
    };
    const renderWith = (normData = norm()) => {
      const onAdd = vi.fn();
      render(
        <ElementForm
          baseFieldsValue={WITH_DEFAULTS}
          handleAddElementToNorm={onAdd}
          handleUpdateElementNorm={vi.fn()}
          handleResetStatesAfterUpdateElementNorm={vi.fn()}
          normData={normData}
          subTypeId={1002}
          subTypes={SUBTYPES}
        />,
      );
      return onAdd;
    };

    it("precarga número, texto y selección, lo marca y lo guarda", () => {
      const onAdd = renderWith();
      expect(phases().value).toBe("1 · Monofásico");
      expect((screen.getByDisplayValue("25") as HTMLInputElement).type).toBe("number");
      expect(screen.getByDisplayValue("CT")).toBeTruthy();
      expect(screen.getAllByText("Valor por defecto")).toHaveLength(3);

      fireEvent.change(screen.getByDisplayValue("CT"), { target: { value: "CG" } });
      expect(screen.getAllByText("Valor por defecto")).toHaveLength(2);
      insert();

      const values = onAdd.mock.calls[0][0].values;
      expect(values.find((v: { key: string }) => v.key === "phases")).toMatchObject({ type: "number", value: "1" });
      expect(values.find((v: { key: string }) => v.key === "power")).toMatchObject({ type: "number", value: 25 });
      expect(values.find((v: { key: string }) => v.key === "connection")).toMatchObject({ value: "CG" });
    });

    it("al editar agrega el campo que el elemento no tenía, con su valor por defecto", () => {
      state.editingElement = 0;
      state.editBase = WITH_DEFAULTS;
      renderWith(
        norm([
          {
            subType: 1002,
            subTypeName: "Convencional",
            sapReference: "X",
            values: [
              { key: "power", name: "Potencia [kVA]", type: "number", value: "50", sapReference: true, validations: {}, descriptionInfo: "" },
              { key: "connection", name: "Conexión", type: "string", value: "CG", sapReference: true, validations: {}, descriptionInfo: "" },
              { key: "specification", name: "Especificación", type: "string", value: "ST", sapReference: true, validations: {}, descriptionInfo: "" },
            ],
          },
        ]),
      );
      expect(phases().value).toBe("1 · Monofásico");
      expect(screen.getByDisplayValue("50")).toBeTruthy();
      // Solo Fases quedó con el valor por defecto; los guardados no se tocan.
      expect(screen.getAllByText("Valor por defecto")).toHaveLength(1);
    });
  });
});
