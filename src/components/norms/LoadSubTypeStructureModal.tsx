import { useState } from "react";
import { Button, Field, Modal, Notice, Select } from "@rymel/ui";
import type { Accessory } from "../../commons/types";
import {
  useGetSubTypesWithFieldsByTypeQuery,
  useGetSuggestedAccessoriesQuery,
  useGetTypesWithFieldsQuery,
} from "../../store";

export interface LoadedStructure {
  subTypeName: string;
  base: Record<string, Record<string, unknown>>;
  suggested: Accessory[];
}

interface Props {
  onClose: () => void;
  /** Tipo con el que arranca el selector: el del elemento. */
  typeId?: number;
  /** El subtipo del elemento, que no se ofrece. */
  subTypeId?: number;
  /** Cantidad de accesorios actuales, para el aviso de reemplazo. */
  accessoryCount: number;
  /** Si hay datos escritos, se pide confirmación antes de reemplazarlos. */
  hasData: boolean;
  onLoad: (structure: LoadedStructure) => void;
}

const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

const accessoryText = (current: number, incoming: number) => {
  if (current === 0) return "";
  const subject =
    current === 1 ? "El accesorio actual" : `Los ${current} accesorios actuales`;
  if (incoming === 0)
    return `${subject} ${current === 1 ? "se quita" : "se quitan"}: ese subtipo no tiene sugeridos.`;
  return `${subject} ${current === 1 ? "se cambia" : "se cambian"} por sus sugeridos.`;
};

/**
 * Elegir otro subtipo y cargar su estructura (campos y accesorios
 * sugeridos) en el elemento (change `load-subtype-structure`).
 */
const LoadSubTypeStructureModal = ({
  onClose,
  typeId: initialTypeId,
  subTypeId: currentSubTypeId,
  accessoryCount,
  hasData,
  onLoad,
}: Props) => {
  const [typeId, setTypeId] = useState(initialTypeId);
  const [subTypeId, setSubTypeId] = useState<number>();
  const [confirming, setConfirming] = useState(false);

  const types = useGetTypesWithFieldsQuery(null);
  const subTypes = useGetSubTypesWithFieldsByTypeQuery(typeId ?? 0, {
    skip: !typeId,
  });
  const suggested = useGetSuggestedAccessoriesQuery(subTypeId ?? 0, {
    skip: !subTypeId,
  });

  const options = (subTypes.data ?? []).filter(
    (subType) => subType.id !== currentSubTypeId,
  );
  const chosen = options.find((subType) => subType.id === subTypeId);
  const base = (chosen?.field?.base ?? {}) as Record<
    string,
    Record<string, unknown>
  >;
  const fieldCount = Object.keys(base).length;
  const ready = Boolean(chosen) && suggested.isSuccess && !suggested.isFetching;

  const load = () => {
    if (!chosen || !ready) return;
    if (hasData && !confirming) {
      setConfirming(true);
      return;
    }
    onLoad({ subTypeName: chosen.name, base, suggested: suggested.data ?? [] });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Cargar de otro subtipo"
      description="Trae sus campos y sus accesorios sugeridos. El elemento sigue siendo de su subtipo."
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            onClick={load}
            disabled={!ready}
            loading={Boolean(chosen) && suggested.isFetching}
          >
            {confirming ? "Reemplazar" : "Cargar"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="Tipo">
          <Select
            aria-label="Tipo"
            options={(types.data ?? []).map((type) => ({
              label: type.name,
              value: type.id,
            }))}
            value={typeId ?? null}
            onChange={(value) => {
              setTypeId(value);
              setSubTypeId(undefined);
              setConfirming(false);
            }}
            loading={types.isLoading}
            placeholder="Selecciona un tipo"
            clearable={false}
          />
        </Field>
        <Field label="Subtipo">
          <Select
            aria-label="Subtipo"
            options={options.map((subType) => ({
              label: subType.name,
              value: subType.id,
            }))}
            value={subTypeId ?? null}
            onChange={(value) => {
              setSubTypeId(value);
              setConfirming(false);
            }}
            loading={subTypes.isFetching}
            disabled={!typeId}
            placeholder="Selecciona un sub tipo"
            emptyText="Este tipo no tiene otros subtipos"
            clearable={false}
          />
        </Field>
        {chosen && ready && (
          <p className="text-sm text-gray-600" role="status">
            {plural(fieldCount, "campo", "campos")} ·{" "}
            {plural(
              suggested.data?.length ?? 0,
              "accesorio sugerido",
              "accesorios sugeridos",
            )}
          </p>
        )}
        {chosen && suggested.isError && (
          <Notice tone="danger">
            No se pudieron cargar los accesorios sugeridos de {chosen.name}.
          </Notice>
        )}
        {confirming && (
          <Notice tone="warning" title="Se reemplazarán los datos del elemento">
            Los campos se cambian por los de {chosen?.name}; los valores que
            escribiste en campos con la misma clave se conservan.{" "}
            {accessoryText(accessoryCount, suggested.data?.length ?? 0)}
          </Notice>
        )}
      </div>
    </Modal>
  );
};

export default LoadSubTypeStructureModal;
