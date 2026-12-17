import { EmptyState, Notice, Tabs, type TabItem } from "@rymel/ui";
import {
  useGetGeneralPreviewQuery,
  useGetPlanPreviewQuery,
  type PlanSlug,
} from "../../../store/apis/siesaApi";
import PlanItemCard from "./PlanItemCard";
import GeneralItemCard from "./GeneralItemCard";

/** Subpestaña de un plano distinto del General: una tarjeta por elemento. */
const PlanTab = ({
  designId,
  plan,
  label,
}: {
  designId: number;
  plan: PlanSlug;
  label: string;
}) => {
  const { data: items, isLoading, isFetching, error } = useGetPlanPreviewQuery({ designId, plan });
  if (isLoading) return <p className="p-4 text-sm text-gray-600">Cargando {label.toLowerCase()}…</p>;
  if (error || !items) {
    return (
      <Notice tone="danger" title={`No se pudo cargar ${label}`}>
        Intenta de nuevo en un momento.
      </Notice>
    );
  }
  if (items.length === 0) return <EmptyState title="El diseño no tiene elementos" />;
  return (
    <div className="space-y-4" aria-busy={isFetching}>
      <p className="text-sm text-gray-600">
        Vista preliminar de {label} que se matriculará en Siesa, después del General de cada elemento.
      </p>
      {items.map((item) => (
        <PlanItemCard key={item.elementId} designId={designId} plan={plan} planLabel={label} item={item} />
      ))}
    </div>
  );
};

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
 * Pestaña ÍTEMS del diseño (change `siesa-item-registration`, D8). Los cuatro
 * planos del producto terminado: General, Parámetros, Criterios y
 * Descripciones técnicas (change `siesa-item-plans`).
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
    { id: "parametros", label: "Parámetros", content: <PlanTab designId={designId} plan="parametros" label="Parámetros" /> },
    { id: "criterios", label: "Criterios", content: <PlanTab designId={designId} plan="criterios" label="Criterios" /> },
    {
      id: "descripciones",
      label: "Descripciones técnicas",
      content: <PlanTab designId={designId} plan="descripciones-tecnicas" label="Descripciones técnicas" />,
    },
  ];
  // Cada subpestaña consulta Siesa al abrirse, no todas a la vez.
  return (
    <Tabs
      items={items}
      variant="underline"
      defaultValue="general"
      keepMounted={false}
      aria-label="Planos de Siesa"
    />
  );
};

export default ItemsTab;
