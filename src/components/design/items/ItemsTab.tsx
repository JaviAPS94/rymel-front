import { EmptyState, Notice, Tabs, type TabItem } from "@rymel/ui";
import { useGetGeneralPreviewQuery } from "../../../store/apis/siesaApi";
import GeneralItemCard from "./GeneralItemCard";

const Soon = ({ name }: { name: string }) => (
  <EmptyState title={`${name}: próximamente`} />
);

/** Subpestaña General: un ítem de producto terminado por elemento del diseño. */
const GeneralTab = ({ designId }: { designId: number }) => {
  const { data: items, isLoading, isFetching, error, refetch } =
    useGetGeneralPreviewQuery(designId);

  if (isLoading) {
    return <p className="p-4 text-sm text-gray-600">Consultando Siesa…</p>;
  }
  if (error || !items) {
    return (
      <Notice tone="danger" title="No se pudo cargar la vista previa">
        Intenta de nuevo en un momento.
      </Notice>
    );
  }
  if (items.length === 0) {
    return <EmptyState title="El diseño no tiene elementos" />;
  }
  return (
    <div className="space-y-4" aria-busy={isFetching}>
      <p className="text-sm text-gray-600">
        Vista preliminar de lo que se matriculará en Siesa como producto terminado, un ítem
        por elemento del diseño.
      </p>
      {items.map((item) => (
        <GeneralItemCard key={item.elementId} designId={designId} item={item} onRetry={refetch} />
      ))}
    </div>
  );
};

/**
 * Pestaña ÍTEMS del diseño (change `siesa-item-registration`, D8). Por ahora
 * solo el plano General; las demás subpestañas quedan a la vista.
 */
const ItemsTab = ({ designId }: { designId?: number | null }) => {
  if (!designId) {
    return (
      <EmptyState
        title="Guarda el diseño para ver los ítems"
        description="Los ítems usan el código de diseño, que se genera al guardar."
      />
    );
  }
  const items: TabItem[] = [
    { id: "general", label: "General", content: <GeneralTab designId={designId} /> },
    { id: "parametros", label: "Parámetros", content: <Soon name="Parámetros" /> },
    { id: "criterios", label: "Criterios", content: <Soon name="Criterios" /> },
    {
      id: "descripciones",
      label: "Descripciones técnicas",
      content: <Soon name="Descripciones técnicas" />,
    },
  ];
  return <Tabs items={items} variant="underline" defaultValue="general" aria-label="Planos de Siesa" />;
};

export default ItemsTab;
