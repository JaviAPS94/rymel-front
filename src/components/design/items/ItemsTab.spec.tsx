/** @vitest-environment jsdom */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { GeneralItemPreview } from "../../../store/apis/siesaApi";

const api = vi.hoisted(() => ({
  preview: vi.fn(),
  refetch: vi.fn(),
  register: vi.fn(),
  refresh: vi.fn(),
  planPreview: vi.fn(),
  registerPlan: vi.fn(),
  refreshPlan: vi.fn(),
  cancel: vi.fn(),
  cancelPlan: vi.fn(),
}));

vi.mock("../../../store/apis/siesaApi", () => ({
  useGetGeneralPreviewQuery: (designId: number) => ({ ...api.preview(designId), refetch: api.refetch }),
  useRegisterGeneralMutation: () => [(args: unknown) => ({ unwrap: () => api.register(args) }), { isLoading: false }],
  useRefreshGeneralMutation: () => [(args: unknown) => ({ unwrap: () => api.refresh(args) }), { isLoading: false }],
  useCancelGeneralMutation: () => [(args: unknown) => ({ unwrap: () => api.cancel(args) }), { isLoading: false }],
  useGetPlanPreviewQuery: (args: unknown) => api.planPreview(args),
  useRegisterPlanMutation: () => [(args: unknown) => ({ unwrap: () => api.registerPlan(args) }), { isLoading: false }],
  useRefreshPlanMutation: () => [(args: unknown) => ({ unwrap: () => api.refreshPlan(args) }), { isLoading: false }],
  useCancelPlanMutation: () => [(args: unknown) => ({ unwrap: () => api.cancelPlan(args) }), { isLoading: false }],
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
  canCancel: false,
  ...overrides,
});
const showing = (items: GeneralItemPreview[]) =>
  api.preview.mockReturnValue({ data: items, isLoading: false, isFetching: false, error: undefined });
const card = () => screen.getByRole("region", { name: "Ítem del elemento 3051" });
const registerButton = () => within(card()).getByRole("button", { name: "Matricular" }) as HTMLButtonElement;

beforeEach(() => {
  Object.values(api).forEach((fn) => fn.mockReset());
  api.planPreview.mockReturnValue({ data: [], isLoading: false, isFetching: false, error: undefined });
});

describe("Pestaña ÍTEMS", () => {
  it("sin diseño guardado pide guardarlo y no consulta nada", () => {
    render(<ItemsTab designId={null} />);
    expect(screen.getByText("Guarda el diseño para ver los ítems")).toBeTruthy();
    expect(api.preview).not.toHaveBeenCalled();
  });

  it("solo carga la subpestaña abierta", () => {
    showing([item()]);
    render(<ItemsTab designId={29} />);
    expect(api.planPreview).not.toHaveBeenCalled();
  });

  it("muestra las cuatro subpestañas", () => {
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

  it("guía v1.1: tipo sin unidad de inventario, la muestra como «Lo pone la API» y deja matricular", () => {
    const fields = FIELDS.map((field) =>
      field.field === "unidadInventario" ? { ...field, origin: "API" as const } : field,
    );
    showing([item({ fields })]);
    render(<ItemsTab designId={29} />);
    const unit = within(card()).getByTestId("field-3051-unidadInventario");
    expect(within(unit).getByText("Lo pone la API")).toBeTruthy();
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

describe("Cancelar un envío pendiente (guía v1.2, 6.7)", () => {
  const pendingGeneral = (overrides: Partial<GeneralItemPreview> = {}) =>
    item({
      siesa: { state: "PENDING", apiRecordId: 12 },
      canRegister: false,
      canCancel: true,
      lastRegistration: {
        id: 1, designId: 29, outcome: "REGISTERED", apiRecordId: 12, status: "Pendiente", flatFile: null,
        processedAt: null, item: null, warnings: [], createdBy: "ana", createdAt: "2026-12-29",
      },
      ...overrides,
    });

  it("sin envío pendiente no ofrece cancelar", () => {
    showing([item()]);
    render(<ItemsTab designId={29} />);
    expect(within(card()).queryByRole("button", { name: "Cancelar envío" })).toBeNull();
  });

  it("General pendiente: pide confirmación, avisa que va de último y muestra el resultado", async () => {
    api.cancel.mockResolvedValue({ item: item(), outcome: { outcome: "CANCELLED" } });
    showing([pendingGeneral()]);
    render(<ItemsTab designId={29} />);

    fireEvent.click(within(card()).getByRole("button", { name: "Cancelar envío" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(/el registro 12/)).toBeTruthy();
    expect(within(dialog).getByText(/El General se cancela de último/)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancelar envío" }));

    await waitFor(() => expect(api.cancel).toHaveBeenCalledWith({ designId: 29, elementId: 3051 }));
    expect(await within(card()).findByText("Envío cancelado")).toBeTruthy();
  });

  it("«Volver» cierra sin cancelar", () => {
    showing([pendingGeneral()]);
    render(<ItemsTab designId={29} />);
    fireEvent.click(within(card()).getByRole("button", { name: "Cancelar envío" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Volver" }));
    expect(api.cancel).not.toHaveBeenCalled();
  });

  it("con otros planos pendientes, muestra el mensaje del servidor", async () => {
    api.cancel.mockRejectedValue({
      status: 409,
      data: { message: "El General se cancela de último. Cancela primero: Parámetros", pending: ["Parámetros"] },
    });
    showing([pendingGeneral()]);
    render(<ItemsTab designId={29} />);
    fireEvent.click(within(card()).getByRole("button", { name: "Cancelar envío" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancelar envío" }));
    expect(await within(card()).findByText("El General se cancela de último. Cancela primero: Parámetros")).toBeTruthy();
  });

  it("ya generado: explica que no se puede y que hay que avisar a Rymel", async () => {
    api.cancel.mockResolvedValue({
      item: pendingGeneral({ canCancel: false }),
      outcome: { outcome: "GENERATED", flatFile: "01_General_20261229.txt", message: "m" },
    });
    showing([pendingGeneral()]);
    render(<ItemsTab designId={29} />);
    fireEvent.click(within(card()).getByRole("button", { name: "Cancelar envío" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancelar envío" }));
    expect(await within(card()).findByText("No se puede cancelar: ya se generó el archivo plano")).toBeTruthy();
    expect(within(card()).getByText("Archivo 01_General_20261229.txt.")).toBeTruthy();
    expect(within(card()).getByText(/avisa a Rymel para que no cargue ese archivo/)).toBeTruthy();
  });
});

describe("Subpestañas Parámetros, Criterios y Descripciones técnicas", () => {
  const PARAMS_ROWS = [
    { key: "referencia", label: "Referencia SAP", value: "1-25-220-120-CV-CT-NTCA-CO-ST", origin: "Referencia SAP", problem: null, provisional: false },
    { key: "unidadVenta", label: "Unidad de venta", value: "UND", origin: "Lo pone la API", problem: null, provisional: false },
    { key: "bodegaAsignacion", label: "Bodega de asignación", value: "RCAL", origin: "Fijo", problem: null, provisional: false },
  ];
  const planItem = (overrides: object = {}) => ({
    elementId: 3051, plan: "parametros", reference: "1-25-220-120-CV-CT-NTCA-CO-ST", rows: PARAMS_ROWS, problems: [],
    state: { state: "AVAILABLE" }, lastRegistration: null, canRegister: true, canResend: false, canCancel: false, provisionalCount: 0, ...overrides,
  });
  const openTab = (name: string, items: object[]) => {
    showing([item()]);
    api.planPreview.mockReturnValue({ data: items, isLoading: false, isFetching: false, error: undefined });
    render(<ItemsTab designId={29} />);
    fireEvent.mouseDown(screen.getByRole("tab", { name }));
    fireEvent.click(screen.getByRole("tab", { name }));
  };
  const planCard = (label: string) => screen.getByRole("region", { name: `${label} del elemento 3051` });

  it("Parámetros: filas con su origen y Matricular con confirmación", async () => {
    api.registerPlan.mockResolvedValue({
      item: planItem({ state: { state: "PENDING", apiRecordId: 21 }, canRegister: false }),
      outcome: { outcome: "REGISTERED", apiRecordId: 21, status: "Pendiente", warnings: [], duplicateFileWarning: false, location: null },
    });
    openTab("Parámetros", [planItem()]);
    const card = await screen.findByRole("region", { name: "Parámetros del elemento 3051" });
    expect(within(card).getByTestId("plan-row-3051-bodegaAsignacion").textContent).toContain("RCAL");
    expect(within(card).getByTestId("plan-row-3051-bodegaAsignacion").textContent).toContain("Fijo");
    expect(api.planPreview).toHaveBeenCalledWith({ designId: 29, plan: "parametros" });

    fireEvent.click(within(card).getByRole("button", { name: "Matricular" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Matricular" }));
    await waitFor(() => expect(api.registerPlan).toHaveBeenCalledWith({ designId: 29, elementId: 3051, plan: "parametros", resend: false }));
    expect(await within(planCard("Parámetros")).findByText("Matriculado: registro 21 en la API, pendiente de generarse")).toBeTruthy();
  });

  it("sin General: bloqueado con «Matricula primero el General»", async () => {
    openTab("Parámetros", [planItem({ state: { state: "BLOCKED", reason: "NO_GENERAL", message: "Matricula primero el General" }, canRegister: false })]);
    const card = await screen.findByRole("region", { name: "Parámetros del elemento 3051" });
    expect(within(card).getByText("Matricula primero el General")).toBeTruthy();
    expect((within(card).getByRole("button", { name: "Matricular" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("Criterios: plan sin equivalencia marcado y problemas del tipo", async () => {
    openTab("Criterios", [
      planItem({
        plan: "criterios",
        rows: [
          PARAMS_ROWS[0],
          { key: "plan-11", label: "11 · Voltajes primarios del TD", value: null, origin: "Voltaje Primario [V]: 220", problem: "Agrega la equivalencia de 220 para el plan 11 en el admin", provisional: false },
        ],
        problems: ["11 · Voltajes primarios del TD: Agrega la equivalencia de 220 para el plan 11 en el admin"],
        canRegister: false,
      }),
    ]);
    const card = await screen.findByRole("region", { name: "Criterios del elemento 3051" });
    expect(within(card).getByText("Agrega la equivalencia de 220 para el plan 11 en el admin")).toBeTruthy();
    expect(within(card).getByText("Faltan datos para matricular")).toBeTruthy();
  });

  it("Criterios: tipo sin criterios configurados", async () => {
    openTab("Criterios", [planItem({ plan: "criterios", rows: [PARAMS_ROWS[0]], problems: ["Configura los criterios de Siesa del tipo Transformador en el admin"], canRegister: false })]);
    const card = await screen.findByRole("region", { name: "Criterios del elemento 3051" });
    expect(within(card).getByText("Configura los criterios de Siesa del tipo Transformador en el admin")).toBeTruthy();
  });

  it("Descripciones técnicas: provisionales marcados y advertidos al confirmar", async () => {
    openTab("Descripciones técnicas", [
      planItem({
        plan: "descripciones-tecnicas",
        rows: [
          PARAMS_ROWS[0],
          { key: "Fases", label: "Fases", value: "1", origin: "Referencia SAP", problem: null, provisional: false },
          { key: "Familia", label: "Familia", value: "9.24", origin: "Provisional (guía)", problem: null, provisional: true },
        ],
        provisionalCount: 1,
      }),
    ]);
    const card = await screen.findByRole("region", { name: "Descripciones técnicas del elemento 3051" });
    expect(within(within(card).getByTestId("plan-row-3051-Familia")).getByText("Provisional (guía)")).toBeTruthy();
    fireEvent.click(within(card).getByRole("button", { name: "Matricular" }));
    expect(within(screen.getByRole("dialog")).getByText(/Se enviarán 1 valores provisionales de la guía/)).toBeTruthy();
  });

  it("por verificar: reenviar pide confirmación y manda resend", async () => {
    api.registerPlan.mockResolvedValue({ item: planItem({ state: { state: "PENDING", apiRecordId: 21 }, canRegister: false }), outcome: { outcome: "LINKED", apiRecordId: 21 } });
    openTab("Parámetros", [planItem({ state: { state: "UNVERIFIED", message: "No se sabe si la API recibió el último envío." }, canRegister: false, canResend: true })]);
    const card = await screen.findByRole("region", { name: "Parámetros del elemento 3051" });
    fireEvent.click(within(card).getByRole("button", { name: "Reenviar para verificar" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(/si ya se había generado, se registra otra vez/)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Reenviar" }));
    await waitFor(() => expect(api.registerPlan).toHaveBeenCalledWith({ designId: 29, elementId: 3051, plan: "parametros", resend: true }));
  });

  it("enviado: «Actualizar estado» consulta el registro", async () => {
    api.refreshPlan.mockResolvedValue(planItem());
    openTab("Parámetros", [
      planItem({
        state: { state: "PENDING", apiRecordId: 21 },
        canRegister: false,
        lastRegistration: { id: 5, designId: 29, outcome: "REGISTERED", apiRecordId: 21, status: "Pendiente", flatFile: null, warnings: [], createdBy: "ana", createdAt: "2026-12-16" },
      }),
    ]);
    const card = await screen.findByRole("region", { name: "Parámetros del elemento 3051" });
    expect(within(card).getByText("Registro 21 en la API.")).toBeTruthy();
    fireEvent.click(within(card).getByRole("button", { name: "Actualizar estado" }));
    await waitFor(() => expect(api.refreshPlan).toHaveBeenCalledWith({ designId: 29, elementId: 3051, plan: "parametros" }));
  });

  it("Parámetros pendientes: «Cancelar envío» llama al plano y lo deja disponible", async () => {
    api.cancelPlan.mockResolvedValue({ item: planItem(), outcome: { outcome: "CANCELLED" } });
    openTab("Parámetros", [
      planItem({
        state: { state: "PENDING", apiRecordId: 21 },
        canRegister: false,
        canCancel: true,
        lastRegistration: { id: 5, designId: 29, outcome: "REGISTERED", apiRecordId: 21, status: "Pendiente", flatFile: null, warnings: [], createdBy: "ana", createdAt: "2026-12-16" },
      }),
    ]);
    const card = await screen.findByRole("region", { name: "Parámetros del elemento 3051" });
    fireEvent.click(within(card).getByRole("button", { name: "Cancelar envío" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(/el registro 21/)).toBeTruthy();
    expect(within(dialog).queryByText(/se cancela de último/)).toBeNull();
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancelar envío" }));
    await waitFor(() => expect(api.cancelPlan).toHaveBeenCalledWith({ designId: 29, elementId: 3051, plan: "parametros" }));
    expect(await within(planCard("Parámetros")).findByText("Envío cancelado")).toBeTruthy();
  });
});
