import { useEffect, useMemo, useRef, useState } from "react";
import { FaRegEdit, FaUndo } from "react-icons/fa";
import { GoLock, GoUnlock } from "react-icons/go";
import {
  SapReferencePreview,
  usePreviewSapReferenceMutation,
} from "../../store/apis/sapReferenceApi";
import { ElementValue } from "../../pages/NormPage";

export interface SapReferenceValue {
  sapReference: string;
  manual: boolean;
}

interface SapReferenceFieldProps {
  subTypeId: number | undefined;
  normName: string | undefined;
  countryId: number | undefined;
  values: ElementValue[];
  /** Elemento ya guardado que se está editando. */
  elementId?: number;
  /** Referencia con la que se abrió el formulario (al editar). */
  initialReference?: string;
  initialManual?: boolean;
  onChange: (value: SapReferenceValue) => void;
}

const DEBOUNCE_MS = 300;

/** `key → value` ordenado: lo que el back compara para saber si cambió. */
const valuesKey = (values: ElementValue[]) =>
  JSON.stringify(
    values
      .filter((value) => typeof value.value !== "object")
      .map((value) => [value.key, String(value.value ?? "").trim()])
      .sort(([a], [b]) => a.localeCompare(b)),
  );

/**
 * Referencia SAP del elemento. La calcula el back con la estructura activa del
 * tipo; aquí solo se muestra. Se puede desbloquear y escribir a mano: entonces
 * se envía como manual y el back no la recalcula.
 */
const SapReferenceField = ({
  subTypeId,
  normName,
  countryId,
  values,
  elementId,
  initialReference,
  initialManual = false,
  onChange,
}: SapReferenceFieldProps) => {
  const [preview, { isLoading }] = usePreviewSapReferenceMutation();
  const [result, setResult] = useState<SapReferencePreview | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [manual, setManual] = useState(initialManual);
  const [manualText, setManualText] = useState(
    initialManual ? (initialReference ?? "") : "",
  );
  const [editing, setEditing] = useState(false);

  // Igual que el back (design D5): un elemento guardado conserva su
  // referencia mientras no cambien sus valores ni su subtipo.
  const initial = useRef({ values: valuesKey(values), subTypeId });
  const currentKey = valuesKey(values);
  const untouched =
    initialReference !== undefined &&
    currentKey === initial.current.values &&
    subTypeId === initial.current.subTypeId;

  const payload = useMemo(
    () =>
      subTypeId && countryId
        ? {
            subTypeId,
            countryId,
            normName: normName ?? "",
            elementId,
            values: values
              .filter((value) => typeof value.value !== "object")
              .map((value) => ({ key: value.key, value: value.value })),
          }
        : null,
    // `currentKey` resume `values`: evita pedir la vista previa en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [subTypeId, countryId, normName, elementId, currentKey],
  );

  useEffect(() => {
    if (!payload) return;
    const timer = setTimeout(() => {
      preview(payload)
        .unwrap()
        .then((data) => {
          setResult(data);
          setPreviewError(null);
        })
        .catch((error) => {
          setResult(null);
          setPreviewError(
            (error?.data?.message as string) ??
              "No se pudo calcular la referencia; se calculará al guardar.",
          );
        });
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [payload, preview]);

  const computed = result?.reference ?? "";
  const effective = manual
    ? manualText
    : untouched
      ? (initialReference ?? "")
      : computed;

  useEffect(() => {
    onChange({ sapReference: effective, manual });
  }, [effective, manual, onChange]);

  const startEditing = () => {
    if (!manual) setManualText(effective);
    setEditing(true);
  };

  const reset = () => {
    setManual(false);
    setManualText("");
    setEditing(false);
  };

  const changes =
    !manual &&
    initialReference !== undefined &&
    !untouched &&
    computed !== "" &&
    computed !== initialReference;

  return (
    <div className="space-y-2" data-testid="sap-reference-field">
      <div className="relative flex items-center">
        {editing ? (
          <input
            aria-label="Referencia ERP escrita a mano"
            className="block w-full rounded-md border bg-white p-3 pr-28 font-mono text-gray-900 shadow-sm focus:border-rymel-indigo focus:ring-2 focus:ring-rymel-indigo"
            value={manualText}
            onChange={(event) => {
              setManualText(event.target.value);
              setManual(true);
            }}
            maxLength={255}
          />
        ) : (
          <div
            aria-label="Referencia ERP"
            className="block min-h-[50px] w-full rounded-md border bg-gray-100 p-3 pr-28 font-mono text-gray-700"
          >
            {manual || untouched ? (
              effective || "—"
            ) : result ? (
              result.segments.map((segment, index) => (
                <span key={segment.position}>
                  {index > 0 && result.separator}
                  {segment.missing ? (
                    <span
                      className="rounded bg-amber-100 px-1 text-amber-700"
                      title={`Falta ${segment.label}`}
                    >
                      [{segment.label.toLowerCase()}]
                    </span>
                  ) : (
                    segment.value
                  )}
                </span>
              ))
            ) : isLoading ? (
              <span className="text-gray-400">Calculando…</span>
            ) : (
              <span className="text-gray-400">Sin vista previa</span>
            )}
          </div>
        )}
        <div className="absolute right-3 flex items-center gap-2">
          {editing ? (
            <GoUnlock className="text-green-500" />
          ) : (
            <GoLock className="text-gray-400" />
          )}
          {manual ? (
            <button
              type="button"
              className="flex items-center gap-1 rounded px-2 py-1 text-sm text-rymel-indigo hover:text-rymel-blue"
              onClick={reset}
            >
              <FaUndo className="h-3 w-3" /> Restablecer
            </button>
          ) : (
            !editing && (
              <button
                type="button"
                className="rounded-full p-1 text-rymel-indigo hover:text-rymel-blue"
                onClick={startEditing}
                aria-label="Escribir la referencia a mano"
              >
                <FaRegEdit className="h-5 w-5" />
              </button>
            )
          )}
        </div>
      </div>

      {manual && (
        <p className="text-sm text-gray-600">
          ✎ Escrita a mano: no se recalcula. El código de diseño se sigue
          calculando con los valores del elemento.
        </p>
      )}
      {!manual && result && result.segments.some((segment) => segment.missing) && (
        <p className="text-sm text-amber-700">
          Falta:{" "}
          {result.segments
            .filter((segment) => segment.missing)
            .map((segment) => segment.label)
            .join(", ")}
        </p>
      )}
      {!manual &&
        result?.errors
          .filter((error) => !error.startsWith("Falta el valor"))
          .map((error) => (
            <p key={error} className="text-sm text-red-600">
              {error}
            </p>
          ))}
      {!manual && result?.duplicateOf && (
        <p className="text-sm text-amber-700">
          Ya existe un elemento con esta referencia (id{" "}
          {result.duplicateOf.elementId}
          {result.duplicateOf.normName
            ? `, norma ${result.duplicateOf.normName}`
            : ""}
          ).
        </p>
      )}
      {changes && (
        <p className="text-sm text-gray-600" data-testid="sap-reference-change">
          La referencia cambiará:{" "}
          <span className="font-mono line-through">{initialReference}</span>{" "}
          → <span className="font-mono">{computed}</span>
        </p>
      )}
      {previewError && !manual && (
        <p className="text-sm text-gray-500">{previewError}</p>
      )}
    </div>
  );
};

export default SapReferenceField;
