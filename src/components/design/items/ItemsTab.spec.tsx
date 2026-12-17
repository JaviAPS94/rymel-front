/** @vitest-environment jsdom */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { GeneralItemPreview } from "../../../store/apis/siesaApi";

const api = vi.hoisted(() => ({
  preview: vi.fn(),
  refetch: vi.fn(),
  register: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("../../../store/apis/siesaApi", () => ({
  useGetGeneralPreviewQuery: (designId: number) => ({ ...api.preview(designId), refetch: api.refetch }),
  useRegisterGeneralMutation: () => [(args: unknown) => ({ unwrap: () => api.register(args) }), { isLoading: false }],
  useRefreshGeneralMutation: () => [(args: unknown) => ({ unwrap: () => api.refresh(args) }), { isLoading: false }],
}));

import ItemsTab from "./ItemsTab";

const FIELDS: GeneralItemPreview["fields"] = [
  { field: "referencia", label: "Referencia SAP", value: "1-25-220-120-CV-CT-NTCA-CO-ST", origin: "NORMA", problem: null },
  { field: "descripcion", label: "Descripción", value: "TRAFO 1F 25KVA 220/120 CT ST", origin: "NORMA", problem: null },
  { field: "descripcionCorta", label: "Descripción corta (código de diseño)", value: "1DAA2612-CO CV", origin: "DISEÑO", problem: null },
  { field: "tipoInventario", label: "Tipo de inventario", value: "INV1430", origin: "TIPO", problem: null },
  { field: "unidadInventario", label: "Unidad de inventario", value: "UND", origin: "TIPO", problem: null },
  { field: "configSerial", label: "Configuración de serial", value: "1", origin: "TIPO", problem: null },
];
const item = (overrides: Partial<GeneralItemPreview> = {}): GeneralItemPreview => ({
  elementId: 3051,
  fields: FIELDS,
  problems: [],
  siesa: { state: "AVAILABLE" },
  lastRegistration: null,
  fromOtherDesign: false,
  canRegister: true,
  ...overrides,
});
const showing = (items: GeneralItemPreview[]) =>
  api.preview.mockReturnValue({ data: items, isLoading: false, isFetching: false, error: undefined });
const card = () => screen.getByRole("region", { name: "Ítem del elemento 3051" });
const registerButton = () => within(card()).getByRole("button", { name: "Matricular" }) as HTMLButtonElement;

beforeEach(() => {
  Object.values(api).forEach((fn) => fn.mockReset());
});

describe("Pestaña ÍTEMS", () => {
  it("sin diseño guardado pide guardarlo y no consulta nada", () => {
    render(<ItemsTab designId={null} />);
    expect(screen.getByText("Guarda el diseño para ver los ítems")).toBeTruthy();
    expect(api.preview).not.toHaveBeenCalled();
  });

  it("muestra las subpestañas; solo General tiene contenido", () => {
    showing([item()]);
    render(<ItemsTab designId={29} />);
    expect(screen.getByRole("tab", { name: "General" })).toBeTruthy();
    expect(screen.getByRole("tab", { name: "Parámetros" })).toBeTruthy();
    expect(screen.getByRole("tab", { name: "Descripciones técnicas" })).toBeTruthy();
  });

  it("completo: los seis campos con su origen y Matricular habilitado", () => {
    showing([item()]);
    render(<ItemsTab designId={29} />);
    expect(within(card()).getByTestId("field-3051-descripcionCorta").textContent).toContain("1DAA2612-CO CV");
    expect(within(card()).getByTestId("field-3051-descripcionCorta").textContent).toContain("Diseño");
    expect(within(card()).getByTestId("field-3051-tipoInventario").textContent).toContain("Tipo");
    expect(within(card()).getByText("Se puede matricular")).toBeTruthy();
    expect(registerButton().disabled).toBe(false);
  });

  it("con faltantes: marca el campo y deshabilita Matricular", () => {
    const problem = "Configura el tipo de inventario del tipo Transformador en el admin";
    showing([
      item({
        fields: FIELDS.map((field) => (field.field === "tipoInventario" ? { ...field, value: null, problem } : field)),
        problems: [problem],
        canRegister: false,
      }),
    ]);
    render(<ItemsTab designId={29} />);
    expect(within(card()).getByText(problem)).toBeTruthy();
    expect(within(card()).getByText("Faltan datos para matricular")).toBeTruthy();
    expect(registerButton().disabled).toBe(true);
  });

  it("ya existe en Siesa (creado por fuera de Rymel): sin matricular", () => {
    showing([item({ siesa: { state: "EXISTS", item: "0600749", description: "OTRA" }, canRegister: false })]);
    render(<ItemsTab designId={29} />);
    expect(within(card()).getByText("Ya existe en Siesa: ítem 0600749")).toBeTruthy();
    expect(within(card()).getByText("En Siesa tiene la descripción «OTRA»")).toBeTruthy();
    expect(registerButton().disabled).toBe(true);
  });

  it("Siesa no disponible: ofrece reintentar", () => {
    showing([item({ siesa: { state: "UNREACHABLE", reason: "SIESA_UNAVAILABLE", message: "No se pudo consultar Siesa en este momento" }, canRegister: false })]);
    render(<ItemsTab designId={29} />);
    fireEvent.click(within(card()).getByRole("button", { name: "Reintentar" }));
    expect(api.refetch).toHaveBeenCalled();
  });

  it("matricular pide confirmación y muestra el resultado con sus advertencias", async () => {
    showing([item()]);
    api.register.mockResolvedValue({
      item: item({ siesa: { state: "PENDING", apiRecordId: 15 }, canRegister: false }),
      outcome: {
        outcome: "REGISTERED",
        apiRecordId: 15,
        status: "Pendiente",
        warnings: ["Ya se había generado antes un plano General para esta referencia."],
        duplicateFileWarning: true,
        location: null,
      },
    });
    render(<ItemsTab designId={29} />);

    fireEvent.click(registerButton());
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(/Se creará un registro real para Siesa/)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Matricular" }));

    await waitFor(() => expect(api.register).toHaveBeenCalledWith({ designId: 29, elementId: 3051 }));
    expect(await within(card()).findByText("Matriculado: registro 15 en la API, pendiente de generarse")).toBeTruthy();
    expect(within(card()).getByText("Avisa a Rymel para que no cargue ambos archivos en Siesa.")).toBeTruthy();
  });

  it("rechazo 400 de la API: el error aparece en su campo", async () => {
    showing([item()]);
    api.register.mockResolvedValue({
      item: item(),
      outcome: {
        outcome: "REJECTED",
        reason: "VALIDATION",
        fieldErrors: [{ field: "descripcionCorta", label: "Descripción corta (código de diseño)", messages: ["El campo DescripcionCorta admite máximo 20 caracteres."] }],
        internalErrors: [],
      },
    });
    render(<ItemsTab designId={29} />);
    fireEvent.click(registerButton());
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Matricular" }));

    const field = await within(card()).findByTestId("field-3051-descripcionCorta");
    await waitFor(() => expect(field.textContent).toContain("El campo DescripcionCorta admite máximo 20 caracteres."));
  });

  it("409 al matricular (ya en camino): muestra el mensaje del servidor", async () => {
    showing([item()]);
    api.register.mockRejectedValue({ status: 409, data: { message: "Este ítem no se puede matricular en este momento" } });
    render(<ItemsTab designId={29} />);
    fireEvent.click(registerButton());
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Matricular" }));

    expect(await within(card()).findByText("Este ítem no se puede matricular en este momento")).toBeTruthy();
  });

  it("enviado desde otro diseño: lo dice y permite actualizar el estado", async () => {
    showing([
      item({
        siesa: { state: "PENDING", apiRecordId: 15 },
        canRegister: false,
        fromOtherDesign: true,
        lastRegistration: {
          id: 1, designId: 28, outcome: "REGISTERED", apiRecordId: 15, status: "Pendiente",
          flatFile: null, processedAt: null, item: null, warnings: [], createdBy: "ana@rymel.com", createdAt: "2026-12-15T10:00:00Z",
        },
      }),
    ]);
    api.refresh.mockResolvedValue(item());
    render(<ItemsTab designId={29} />);
    expect(within(card()).getByText("Enviado desde el diseño 28 por ana@rymel.com.")).toBeTruthy();
    fireEvent.click(within(card()).getByRole("button", { name: "Actualizar estado" }));
    await waitFor(() => expect(api.refresh).toHaveBeenCalledWith({ designId: 29, elementId: 3051 }));
  });
});
