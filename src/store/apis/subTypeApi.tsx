import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { Accessory, SubType } from "../../commons/types";

const subTypeApi = createApi({
  reducerPath: "subTypeApi",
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
    getSubTypesWithFieldsByType: builder.query<SubType[], number>({
      query: (typeId: number) => ({
        url: `/sub-type/${typeId}/type`,
        method: "GET",
      }),
    }),
    getSubTypeById: builder.query<SubType, number>({
      query: (subTypeId: number) => ({
        url: `/sub-type/${subTypeId}`,
        method: "GET",
      }),
    }),
    /**
     * Accesorios sugeridos del subtipo, que define el administrador, con la
     * misma forma que guarda la norma en `accesories`.
     */
    getSuggestedAccessories: builder.query<Accessory[], number>({
      query: (subTypeId: number) => ({
        url: `/sub-type/${subTypeId}/accessories`,
        method: "GET",
      }),
    }),
    getAllSubTypes: builder.query<SubType[], void>({
      query: () => ({
        url: `/sub-type/all`,
        method: "GET",
      }),
    }),
  }),
});

export const {
  useGetSubTypesWithFieldsByTypeQuery,
  useGetSubTypeByIdQuery,
  useGetAllSubTypesQuery,
  useGetSuggestedAccessoriesQuery,
} = subTypeApi;
export { subTypeApi };
