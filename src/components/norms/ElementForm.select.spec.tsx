/** @vitest-environment jsdom */
/**
 * Campo de selección del elemento (change `element-field-select`): se elige
 * de un desplegable y se guarda el valor con el tipo de la opción, como hoy.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { SubType } from "../../commons/types";
import type { NormData } from "../../pages/NormPage";

const state = vi.hoisted(() => ({ editingElement: null as number | null }));

vi.mock("../../store", () => ({
  useGetSuggestedAccessoriesQuery: () => ({ isSuccess: true, isError: false, isFetching: false, data: [] }),
  subTypeApi: { endpoints: { getSubTypeById: { initiate: vi.fn() } } },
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

  it("al editar un elemento guardado recupera las opciones de la definición", () => {
    state.editingElement = 0;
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
});
