import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export type SapReferencePreviewParams = {
  subTypeId: number;
  normName: string;
  countryId: number;
  values: { key: string; value: unknown }[];
  /** Elemento que se edita, para no avisarse a sí mismo de duplicado. */
  elementId?: number;
};

export type SapReferenceSegment = {
  position: number;
  label: string;
  role: string | null;
  value: string;
  missing: boolean;
};

export type SapReferencePreview = {
  reference: string;
  formatId: number;
  formatVersion: number;
  separator: string;
  segments: SapReferenceSegment[];
  errors: string[];
  duplicateOf: { elementId: number; normName: string | null } | null;
};

/** La referencia SAP la calcula el back con la estructura activa del tipo. */
const sapReferenceApi = createApi({
  reducerPath: "sapReferenceApi",
  baseQuery: fetchBaseQuery({
    baseUrl: import.meta.env.VITE_REACT_APP_API_URL,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem("access_token");
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),
  endpoints: (builder) => ({
    previewSapReference: builder.mutation<
      SapReferencePreview,
      SapReferencePreviewParams
    >({
      query: (body) => ({
        url: "/sap-reference/preview",
        method: "POST",
        body,
      }),
    }),
  }),
});

export const { usePreviewSapReferenceMutation } = sapReferenceApi;
export { sapReferenceApi };
