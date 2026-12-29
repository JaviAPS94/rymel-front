/** @vitest-environment jsdom */
/**
 * Al agregar un elemento nuevo a la norma, el formulario precarga los
 * accesorios sugeridos del subtipo; al editar uno existente, no.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { Accessory, SubType } from "../../commons/types";
import type { NormData } from "../../pages/NormPage";

const state = vi.hoisted(() => ({
  editBase: undefined as Record<string, unknown> | undefined,
  editingElement: null as number | null,
  suggested: vi.fn(),
}));

vi.mock("../../store", () => ({
  useGetSuggestedAccessoriesQuery: (id: number, options: { skip?: boolean }) =>
    options.skip ? { isSuccess: false, isError: false, isFetching: false } : state.suggested(id),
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

const BOBINA = { id: 1, name: "Bobina", code: "BOBINA" };
const TANQUE = { id: 4, name: "TanquePintado", code: "TANQUEPINTADO" };
const ACEITE_TANQUE: Accessory = {
  id: 748,
  reference: "MPIN-5-01-2-001",
  description: "ACEITE BIODEGRADABLE FR3",
  unitOfMeasurement: "LTS",
  averageCost: 7655.82,
  lastCost: 13590,
  value: 2,
  semiFinished: TANQUE,
};
const ACEITE_BOBINA: Accessory = { ...ACEITE_TANQUE, value: 1, semiFinished: BOBINA };

const BASE = {
  power: { label: "Potencia", type: "number", validations: { positives: true } },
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
const loaded = (data: Accessory[]) => ({ isSuccess: true, isError: false, isFetching: false, data });

beforeEach(() => {
  state.editingElement = null;
  state.suggested.mockReset();
});

describe("ElementForm: accesorios sugeridos", () => {
  it("precarga los sugeridos del subtipo en un elemento nuevo y avisa", () => {
    state.suggested.mockReturnValue(loaded([ACEITE_TANQUE, ACEITE_BOBINA]));
    const onAdd = renderForm();

    expect(state.suggested).toHaveBeenCalledWith(1002);
    expect(screen.getByRole("status").textContent).toContain(
      "Se precargaron 2 accesorios sugeridos de Convencional",
    );
    expect(screen.getAllByText("ACEITE BIODEGRADABLE FR3")).toHaveLength(2);

    // Se guardan en la norma con su cantidad y semielaborado.
    fireEvent.change(screen.getByPlaceholderText("Ingrese un valor"), { target: { value: "25" } });
    fireEvent.click(screen.getByRole("button", { name: /Insertar elemento a la norma/ }));
    const values = onAdd.mock.calls[0][0].values;
    expect(values.find((v: { key: string }) => v.key === "accesories").value).toEqual([
      ACEITE_TANQUE,
      ACEITE_BOBINA,
    ]);
  });

  it("quitar un sugerido quita solo esa fila, no el mismo ítem en otro semielaborado", () => {
    state.suggested.mockReturnValue(loaded([ACEITE_TANQUE, ACEITE_BOBINA]));
    renderForm();
    fireEvent.click(
      screen.getByRole("button", { name: "Quitar accesorio ACEITE BIODEGRADABLE FR3 de Bobina" }),
    );
    const rows = screen.getAllByRole("row").slice(1);
    expect(rows).toHaveLength(1);
    expect(within(rows[0]).getByText("TANQUEPINTADO")).toBeTruthy();
  });

  it("sin sugeridos queda como antes: sin aviso ni accesorios", () => {
    state.suggested.mockReturnValue(loaded([]));
    renderForm();
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("si no se pueden cargar, avisa y deja seguir", () => {
    state.suggested.mockReturnValue({ isSuccess: false, isError: true, isFetching: false });
    renderForm();
    expect(screen.getByRole("status").textContent).toContain(
      "No se pudieron cargar los accesorios sugeridos",
    );
    expect(screen.getByRole("button", { name: /Insertar elemento a la norma/ })).toBeTruthy();
  });

  it("al editar un elemento existente no pide ni agrega sugeridos", () => {
    state.editingElement = 0;
    state.suggested.mockReturnValue(loaded([ACEITE_TANQUE]));
    renderForm(
      norm([
        {
          subType: 1002,
          subTypeName: "Convencional",
          sapReference: "X",
          values: [
            { key: "power", name: "Potencia", type: "number", value: 25, sapReference: true, validations: {}, descriptionInfo: "" },
            { key: "specification", name: "Especificación", type: "string", value: "ST", sapReference: true, validations: {}, descriptionInfo: "" },
          ],
        },
      ]),
    );
    expect(state.suggested).not.toHaveBeenCalled();
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("cerrar el aviso lo oculta", () => {
    state.suggested.mockReturnValue(loaded([ACEITE_TANQUE]));
    renderForm();
    expect(screen.getByRole("status").textContent).toContain("1 accesorio sugerido");
    fireEvent.click(screen.getByRole("button", { name: "Cerrar aviso" }));
    expect(screen.queryByRole("status")).toBeNull();
  });
});
