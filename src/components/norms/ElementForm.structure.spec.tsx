/** @vitest-environment jsdom */
/**
 * Cargar en el elemento la estructura de otro subtipo (change
 * `load-subtype-structure`): sus campos y sus accesorios sugeridos.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { SubType } from "../../commons/types";
import type { NormData } from "../../pages/NormPage";

const acc = (id: number) => ({ id, reference: `R${id}`, description: `Accesorio ${id}`, value: 1 });
const state = vi.hoisted(() => ({
  editingElement: null as number | null,
  suggested: {} as Record<number, unknown[]>,
  added: [] as unknown[],
}));

vi.mock("../../store", () => ({
  useGetSuggestedAccessoriesQuery: (id: number, options: { skip?: boolean }) =>
    options.skip
      ? { isSuccess: false, isError: false, isFetching: false }
      : { isSuccess: true, isError: false, isFetching: false, data: state.suggested[id] ?? [] },
  subTypeApi: { endpoints: { getSubTypeById: { initiate: vi.fn() } } },
  useGetSubTypeByIdQuery: () => ({}),
  useGetTypesWithFieldsQuery: () => ({ data: [{ id: 1002, name: "Transformador" }] }),
  useGetSubTypesWithFieldsByTypeQuery: () => ({ data: SUBTYPES_WITH_FIELDS, isFetching: false }),
}));
vi.mock("react-redux", () => ({ useDispatch: () => vi.fn() }));
vi.mock("../../hooks/useNorm", () => ({
  useNorm: () => ({ editingElement: state.editingElement, handleDisableEdit: vi.fn() }),
}));
vi.mock("./SapReferenceField", () => ({ default: () => null }));
vi.mock("./SpecialSpecification", () => ({ default: () => null }));
vi.mock("./SemiFinished", () => ({ default: () => null }));
// Los accesorios se ven como una lista de descripciones.
vi.mock("./Accesories", () => ({ default: () => null }));
vi.mock("./AccesoriesTable", () => ({
  default: ({ accessories: data }: { accessories?: { description: string }[] }) => (
    <ul aria-label="Accesorios">
      {(data ?? []).map((a) => (
        <li key={a.description}>{a.description}</li>
      ))}
    </ul>
  ),
}));

import ElementForm from "./ElementForm";

const BASE = {
  power: { label: "Potencia [kVA]", type: "number" },
  connection: { label: "Conexión", type: "string" },
};
const OTHER_BASE = {
  power: { label: "Potencia [kVA]", type: "number" },
  bil: { label: "BIL", type: "number", value: 95 },
};
const SUBTYPES_WITH_FIELDS = [
  { id: 1002, name: "Convencional", field: { base: BASE } },
  { id: 1003, name: "Autoprotegido", field: { base: OTHER_BASE } },
];
const SUBTYPES = SUBTYPES_WITH_FIELDS as unknown as SubType[];
const norm = (): NormData => ({ name: "NTC", version: "1", country: 1, normFile: null, elements: [] });

const renderForm = () =>
  render(
    <ElementForm
      baseFieldsValue={BASE}
      handleAddElementToNorm={vi.fn()}
      handleUpdateElementNorm={vi.fn()}
      handleResetStatesAfterUpdateElementNorm={vi.fn()}
      normData={norm()}
      subTypeId={1002}
      subTypes={SUBTYPES}
      typeId={1002}
    />,
  );

const openAndChoose = () => {
  fireEvent.click(screen.getByRole("button", { name: /Cargar de otro subtipo/ }));
  const dialog = screen.getByRole("dialog");
  fireEvent.click(within(dialog).getByRole("combobox", { name: "Subtipo" }));
  // El subtipo del elemento no se ofrece.
  expect(screen.queryByRole("option", { name: "Convencional" })).toBeNull();
  fireEvent.click(screen.getByRole("option", { name: "Autoprotegido" }));
  return dialog;
};

beforeEach(() => {
  state.editingElement = null;
  state.suggested = { 1002: [acc(1), acc(2)], 1003: [acc(9)] };
});

describe("ElementForm: cargar de otro subtipo", () => {
  it("con el formulario recién abierto carga sin pedir confirmación", () => {
    renderForm();
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["Accesorio 1", "Accesorio 2"]);
    const dialog = openAndChoose();
    expect(within(dialog).getByText("2 campos · 1 accesorio sugerido")).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Cargar" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText("BIL")).toBeTruthy();
    expect(screen.queryByText("Conexión")).toBeNull();
    expect(screen.getByDisplayValue("95")).toBeTruthy();
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["Accesorio 9"]);
    expect(screen.getByRole("status").textContent).toContain(
      "Se cargó la estructura de Autoprotegido: 2 campos y 1 accesorio sugerido. El elemento sigue siendo Convencional",
    );
  });

  it("con datos escritos pide confirmación y conserva lo escrito en las claves comunes", () => {
    renderForm();
    const [power] = screen.getAllByPlaceholderText("Ingrese un valor");
    fireEvent.change(power, { target: { value: "25" } });
    const dialog = openAndChoose();
    fireEvent.click(within(dialog).getByRole("button", { name: "Cargar" }));

    expect(within(dialog).getByText("Se reemplazarán los datos del elemento")).toBeTruthy();
    expect(within(dialog).getByText(/Los 2 accesorios actuales se cambian por sus sugeridos/)).toBeTruthy();
    expect(screen.getByText("Conexión")).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Reemplazar" }));

    expect(screen.queryByText("Conexión")).toBeNull();
    expect(screen.getByDisplayValue("25")).toBeTruthy();
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["Accesorio 9"]);
  });

  it("cancelar no cambia nada", () => {
    renderForm();
    const dialog = openAndChoose();
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancelar" }));
    expect(screen.getByText("Conexión")).toBeTruthy();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("si el otro subtipo no tiene sugeridos, avisa que los accesorios se quitan", () => {
    state.suggested[1003] = [];
    renderForm();
    fireEvent.change(screen.getAllByPlaceholderText("Ingrese un valor")[0], { target: { value: "25" } });
    const dialog = openAndChoose();
    fireEvent.click(within(dialog).getByRole("button", { name: "Cargar" }));
    expect(within(dialog).getByText(/Los 2 accesorios actuales se quitan: ese subtipo no tiene sugeridos/)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Reemplazar" }));
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });
});
