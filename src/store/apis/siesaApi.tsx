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
  | "configSerial";

export type FieldOrigin = "NORMA" | "DISEÑO" | "TIPO";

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

export interface LastRegistration {
  id: number;
  designId: number;
  outcome: "REGISTERED" | "LINKED" | "REJECTED" | "UNKNOWN";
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
}

export type RegisterOutcome =
  | {
      outcome: "REGISTERED";
      apiRecordId: number;
      status: string;
      warnings: string[];
      duplicateFileWarning: boolean;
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

type ElementArgs = { designId: number; elementId: number };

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
  tagTypes: ["SiesaGeneral"],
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
      invalidatesTags: (_result, _error, { designId }) => [{ type: "SiesaGeneral", id: designId }],
    }),
    refreshGeneral: builder.mutation<GeneralItemPreview, ElementArgs>({
      query: ({ designId, elementId }) => ({
        url: `/design/${designId}/elements/${elementId}/siesa/general/refresh`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, { designId }) => [{ type: "SiesaGeneral", id: designId }],
    }),
  }),
});

export const {
  useGetGeneralPreviewQuery,
  useRegisterGeneralMutation,
  useRefreshGeneralMutation,
} = siesaApi;
export { siesaApi };
