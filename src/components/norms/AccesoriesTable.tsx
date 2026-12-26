import { BiTrash } from "react-icons/bi";
import { Accessory } from "../../commons/types";
import { FormData } from "./ElementForm";
import { accessoryKey, removeAccessory, setAccessoryQuantity } from "./accessoryAssignment";

interface AccesoriesTableProps {
  accessories: Accessory[] | undefined;
  setFormData?: React.Dispatch<React.SetStateAction<FormData>>;
  showDelete?: boolean;
}

const AccesoriesTable = ({
  accessories,
  setFormData,
  showDelete = false,
}: AccesoriesTableProps) => {
  const handleDeleteAccessory = (accessory: Accessory) =>
    setFormData?.((prevData) => ({
      ...prevData,
      customFields: removeAccessory(prevData.customFields, accessory),
    }));

  const handleValueChange = (accessory: Accessory, newValue: number) =>
    setFormData?.((prevData) => ({
      ...prevData,
      customFields: setAccessoryQuantity(prevData.customFields, accessory, newValue),
    }));

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 text-left text-gray-600">
          <tr>
            <th className="px-4 py-3 font-semibold">Item</th>
            <th className="px-4 py-3 font-semibold">Descripción</th>
            <th className="px-4 py-3 font-semibold">Referencia</th>
            <th className="px-4 py-3 font-semibold">Unidad de Medida</th>
            <th className="px-4 py-3 font-semibold">Valor</th>
            <th className="px-4 py-3 font-semibold">Semi Elaborado</th>
            {showDelete && (
              <th className="px-4 py-3 font-semibold">Acciones</th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {accessories?.map((accessory) => (
            <tr key={accessoryKey(accessory)}>
              <td className="px-4 py-3">{accessory.id}</td>
              <td className="px-4 py-3">{accessory.description}</td>
              <td className="px-4 py-3">{accessory.reference}</td>
              <td className="px-4 py-3">{accessory.unitOfMeasurement}</td>
              <td className="px-4 py-3">
                {showDelete ? (
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={accessory.value ?? 1}
                    onChange={(e) =>
                      handleValueChange(accessory, Number(e.target.value))
                    }
                    className="w-20 rounded-md border border-gray-300 px-2 py-1 focus:outline-none focus:ring-2 focus:ring-rymel-blue"
                  />
                ) : (
                  (accessory.value ?? 1)
                )}
              </td>
              <td className="px-4 py-3">{accessory.semiFinished?.code}</td>
              {showDelete && (
                <td className="px-4 py-3">
                  <button
                    type="button"
                    title="Quitar accesorio"
                    aria-label={`Quitar accesorio ${accessory.description}${accessory.semiFinished ? ` de ${accessory.semiFinished.name}` : ""}`}
                    onClick={() => handleDeleteAccessory(accessory)}
                    className="rounded p-1.5 text-gray-500 transition-colors hover:bg-red-50 hover:text-red-600"
                  >
                    <BiTrash className="h-4 w-4" />
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default AccesoriesTable;
