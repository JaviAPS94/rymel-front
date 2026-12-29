import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

/**
 * Matrícula del General de producto terminado en Siesa (change
 * `siesa-item-registration`). Los tipos repiten los del back
 * (`project-back/src/modules/siesa`).
 */

export type GeneralField =
  | "referencia"
  | "descripcion"
  | "descripcionCorta"
  | "tipoInventario"
  | "unidadInventario"
  | "unidadOrden"
  | "configSerial"
  | "grupoImpositivo";

/** `API`: no se envía; la API pone su valor (guía v1.1, sección 7). */
export type FieldOrigin = "NORMA" | "DISEÑO" | "TIPO" | "API";

export interface GeneralFieldPreview {
  field: GeneralField;
  label: string;
  value: string | null;
  origin: FieldOrigin;
  problem: string | null;
}

export type ElementSiesaState =
  | { state: "EXISTS"; item: string; description: string | null }
  | { state: "AVAILABLE" }
  | { state: "PENDING"; apiRecordId: number | null }
  | { state: "GENERATED"; apiRecordId: number | null; flatFile: string | null }
  | { state: "INVALID"; message: string }
  | { state: "UNREACHABLE"; reason: string; message: string }
  | { state: "NOT_CHECKED"; message: string }
  | { state: "UNVERIFIED"; message: string };

/** `CANCELLED`: se canceló en la API un envío pendiente (guía v1.2, 6.7). */
export type RegistrationOutcome = "REGISTERED" | "LINKED" | "REJECTED" | "UNKNOWN" | "CANCELLED";

export interface LastRegistration {
  id: number;
  designId: number;
  outcome: RegistrationOutcome;
  apiRecordId: number | null;
  status: string | null;
  flatFile: string | null;
  processedAt: string | null;
  item: string | null;
  warnings: string[];
  createdBy: string | null;
  createdAt: string;
}

export interface GeneralItemPreview {
  elementId: number;
  fields: GeneralFieldPreview[];
  problems: string[];
  siesa: ElementSiesaState;
  lastRegistration: LastRegistration | null;
  fromOtherDesign: boolean;
  canRegister: boolean;
  /** Sigue Pendiente en la API: se puede cancelar (guía v1.2, 6.7). */
  canCancel: boolean;
}

export type RegisterOutcome =
  | {
      outcome: "REGISTERED";
      apiRecordId: number;
      status: string;
      warnings: string[];
      duplicateFileWarning: boolean;
      /** La API avisó que no hay un General registrado para la referencia. */
      noGeneralWarning?: boolean;
      location: string | null;
    }
  | { outcome: "LINKED"; apiRecordId: number }
  | {
      outcome: "REJECTED";
      reason: "VALIDATION";
      fieldErrors: { field: string; label: string; messages: string[] }[];
      internalErrors: string[];
    }
  | { outcome: "REJECTED"; reason: "OTHER_CATEGORY"; category: string; message: string }
  | { outcome: "REJECTED"; reason: "CONFLICT" | "NOT_FOUND"; message: string }
  | { outcome: "UNKNOWN"; reason: string; message: string };

export interface RegisterResult {
  item: GeneralItemPreview;
  outcome: RegisterOutcome;
}

/** Respuesta de cancelar un envío pendiente (guía v1.2, 6.7). */
export type CancelOutcome =
  | { outcome: "CANCELLED" }
  | { outcome: "NOT_FOUND"; message: string }
  | { outcome: "GENERATED"; flatFile: string | null; message: string }
  | { outcome: "PENDING_PLANS"; message: string }
  | { outcome: "CONFLICT"; message: string }
  | { outcome: "UNKNOWN"; reason: string; message: string };

export interface CancelResult {
  item: GeneralItemPreview;
  outcome: CancelOutcome;
}

type ElementArgs = { designId: number; elementId: number };

// ------------------------------------------- Parámetros, Criterios y
// Descripciones técnicas (change `siesa-item-plans`). Repiten los tipos de
// `project-back/src/modules/siesa/siesa-plan.service.ts`.

export type PlanSlug = "parametros" | "criterios" | "descripciones-tecnicas";

export interface PlanRow {
  key: string;
  label: string;
  value: string | null;
  origin: string;
  problem: string | null;
  provisional: boolean;
}

export type PlanState =
  | {
      state: "BLOCKED";
      reason: "NO_GENERAL" | "GENERAL_UNVERIFIED" | "EXTERNAL_ITEM";
      message: string;
    }
  | { state: "AVAILABLE" }
  | { state: "REJECTED"; message: string }
  | { state: "PENDING"; apiRecordId: number | null }
  | { state: "GENERATED"; apiRecordId: number | null; flatFile: string | null }
  | { state: "UNVERIFIED"; message: string };

export interface PlanItemPreview {
  elementId: number;
  plan: PlanSlug;
  reference: string | null;
  rows: PlanRow[];
  problems: string[];
  state: PlanState;
  lastRegistration: {
    id: number;
    designId: number;
    outcome: RegistrationOutcome;
    apiRecordId: number | null;
    status: string | null;
    flatFile: string | null;
    warnings: string[];
    createdBy: string | null;
    createdAt: string;
  } | null;
  canRegister: boolean;
  canResend: boolean;
  canCancel: boolean;
  provisionalCount: number;
}

export interface PlanRegisterResult {
  item: PlanItemPreview;
  outcome: RegisterOutcome;
}

export interface PlanCancelResult {
  item: PlanItemPreview;
  outcome: CancelOutcome;
}

type PlanArgs = { designId: number; plan: PlanSlug };
type PlanElementArgs = PlanArgs & { elementId: number };
const planTag = (designId: number, plan: PlanSlug) => ({
  type: "SiesaPlan" as const,
  id: `${designId}-${plan}`,
});

const siesaApi = createApi({
  reducerPath: "siesaApi",
  baseQuery: fetchBaseQuery({
    baseUrl: import.meta.env.VITE_REACT_APP_API_URL,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem("access_token");
      if (token) headers.set("Authorization", `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ["SiesaGeneral", "SiesaPlan"],
  endpoints: (builder) => ({
    getGeneralPreview: builder.query<GeneralItemPreview[], number>({
      query: (designId) => `/design/${designId}/siesa/general`,
      providesTags: (_result, _error, designId) => [{ type: "SiesaGeneral", id: designId }],
    }),
    registerGeneral: builder.mutation<RegisterResult, ElementArgs>({
      query: ({ designId, elementId }) => ({
        url: `/design/${designId}/elements/${elementId}/siesa/general`,
        method: "POST",
      }),
      // Matricular el General cambia el requisito de los demás planos.
      invalidatesTags: (_result, _error, { designId }) => [
        { type: "SiesaGeneral", id: designId },
        "SiesaPlan",
      ],
    }),
    refreshGeneral: builder.mutation<GeneralItemPreview, ElementArgs>({
      query: ({ designId, elementId }) => ({
        url: `/design/${designId}/elements/${elementId}/siesa/general/refresh`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, { designId }) => [
        { type: "SiesaGeneral", id: designId },
        "SiesaPlan",
      ],
    }),
    // El General se cancela de último (guía v1.2, 6.7); cancelarlo cambia el
    // requisito de los demás planos.
    cancelGeneral: builder.mutation<CancelResult, ElementArgs>({
      query: ({ designId, elementId }) => ({
        url: `/design/${designId}/elements/${elementId}/siesa/general`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, { designId }) => [
        { type: "SiesaGeneral", id: designId },
        "SiesaPlan",
      ],
    }),
    getPlanPreview: builder.query<PlanItemPreview[], PlanArgs>({
      query: ({ designId, plan }) => `/design/${designId}/siesa/${plan}`,
      providesTags: (_result, _error, { designId, plan }) => [planTag(designId, plan)],
    }),
    registerPlan: builder.mutation<PlanRegisterResult, PlanElementArgs & { resend?: boolean }>({
      query: ({ designId, elementId, plan, resend }) => ({
        url: `/design/${designId}/elements/${elementId}/siesa/${plan}`,
        method: "POST",
        body: resend ? { resend: true } : {},
      }),
      invalidatesTags: (_result, _error, { designId, plan }) => [planTag(designId, plan)],
      // El estado nuevo se ve en el acto, sin esperar a que vuelva a cargar la vista previa.
      onQueryStarted: async ({ designId, plan }, { dispatch, queryFulfilled }) => {
        const { data } = await queryFulfilled.catch(() => ({ data: null }));
        if (data) dispatch(replacePlanItem(designId, plan, data.item));
      },
    }),
    refreshPlan: builder.mutation<PlanItemPreview, PlanElementArgs>({
      query: ({ designId, elementId, plan }) => ({
        url: `/design/${designId}/elements/${elementId}/siesa/${plan}/refresh`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, { designId, plan }) => [planTag(designId, plan)],
      onQueryStarted: async ({ designId, plan }, { dispatch, queryFulfilled }) => {
        const { data } = await queryFulfilled.catch(() => ({ data: null }));
        if (data) dispatch(replacePlanItem(designId, plan, data));
      },
    }),
    cancelPlan: builder.mutation<PlanCancelResult, PlanElementArgs>({
      query: ({ designId, elementId, plan }) => ({
        url: `/design/${designId}/elements/${elementId}/siesa/${plan}`,
        method: "DELETE",
      }),
      // Con un plano pendiente menos, el General puede quedar cancelable.
      invalidatesTags: (_result, _error, { designId, plan }) => [
        planTag(designId, plan),
        { type: "SiesaGeneral", id: designId },
      ],
      onQueryStarted: async ({ designId, plan }, { dispatch, queryFulfilled }) => {
        const { data } = await queryFulfilled.catch(() => ({ data: null }));
        if (data) dispatch(replacePlanItem(designId, plan, data.item));
      },
    }),
  }),
});

/** Reemplaza el ítem de un elemento en la vista previa ya cargada de un plano. */
const replacePlanItem = (designId: number, plan: PlanSlug, item: PlanItemPreview) =>
  siesaApi.util.updateQueryData("getPlanPreview", { designId, plan }, (draft) => {
    const index = draft.findIndex((candidate) => candidate.elementId === item.elementId);
    if (index >= 0) draft[index] = item;
  });

export const {
  useGetGeneralPreviewQuery,
  useRegisterGeneralMutation,
  useRefreshGeneralMutation,
  useCancelGeneralMutation,
  useGetPlanPreviewQuery,
  useRegisterPlanMutation,
  useRefreshPlanMutation,
  useCancelPlanMutation,
} = siesaApi;
export { siesaApi };
