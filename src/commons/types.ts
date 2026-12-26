import { MergedCell, Sheet } from "../components/design/spreadsheet-types";

export type Country = {
  id: number;
  name: string;
  isoCode: string;
};

export type GetAccesoryByNameParams = {
  name: string;
  inventaryType: string;
};

export type Accessory = {
  id: number;
  reference: string;
  description: string;
  unitMeasurement?: string;
  unitOfMeasurement?: string;
  averageCost?: number;
  lastCost?: number;
  value?: number;
  semiFinished?: SemiFinishedType;
};

export type SemiFinishedType = {
  id: number;
  name: string;
  code: string;
};

export type BomSemiFinished = {
  id: number;
  name: string;
  code: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

export type BomNode = {
  id: number;
  semiFinished: BomSemiFinished;
  type: "STANDARD" | "REFERENCE" | "CRITICAL";
  parentId: number | null;
  children: BomNode[];
};

export type BomResponse = {
  id: number;
  code: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  nodes: BomNode[];
};

export type ElementField = {
  id: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  base: Record<string, Record<string, any>>;
};

export type BaseType = {
  id: number;
  name: string;
  code: string | undefined;
};

export type Type = BaseType & {
  field: ElementField;
};

export type SubType = BaseType & {
  field: ElementField;
};

export type Specification = BaseType;

export type Norm = {
  name: string;
  version: string;
  country: number;
  elements: NormElement[];
};

export type NormElement = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  values: Record<string, any>;
  type: number;
};

export type NormResponse = {
  id: number;
  name: string;
  version: string;
  country: Country;
};

export type ElementResponse = {
  id: number;
  values: Record<string, unknown>[];
  subType: SubTypeWithDesignType;
  norm: NormResponse;
  sapReference?: string;
};

export type SubTypeWithDesignType = BaseType & {
  designType: DesignType;
};

export type GetElementsParams = {
  name?: string;
  country: number;
};

export type SpecialItem = {
  id: number;
  letter: string;
  description: string;
};

export type NumberValidations = {
  positives?: boolean;
  negatives?: boolean;
  integer?: boolean;
  decimalsNumber?: number;
  range?: {
    min: number;
    max: number;
  };
  group?: number[];
};

export type StringValidations = {
  minLength?: number;
  maxLength?: number;
  /** Llega de la base como texto; se acepta también una expresión ya armada. */
  pattern?: RegExp | string;
  group?: string[];
};

export type SubTypeComplete = BaseType & {
  type: BaseType;
};

export type CompleteElementData = {
  id: number;
  values: Record<string, unknown>[];
  sapReference: string;
  sapReferenceManual?: boolean;
  subType: SubTypeComplete;
};

export type NormCompleteData = {
  id: number;
  name: string;
  version: string;
  country: Country;
  normFile: string | null;
  elements: CompleteElementData[];
  normSpecification: Specification | null;
};

export type BasePaginated = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export type NormPaginated = BasePaginated & {
  data: NormCompleteData[];
};

export type ElementsPaginated = BasePaginated & {
  data: ElementResponse[];
};

export type DesignSubtypeResponse = {
  id: number;
  name: string;
  createdAt: string;
  updatedAt: string;
  designType: DesignType;
};

export type DesignElement = {
  id: number;
  element: ElementResponse;
};

export type Design = {
  id: number;
  name: string;
  code: string;
  createdAt: string;
  updatedAt: string;
  designSubType: DesignSubtypeResponse;
  designElements: DesignElement[];
  subDesigns: SubDesignData[];
  cost: CostData | null;
};

export type CostData = {
  id: number;
  name: string;
  code: string;
  subCosts: SubCostData[];
};

export type SubCostData = SubDesignData;

export type DesignsPaginated = BasePaginated & {
  data: Design[];
};

export type BasePaginatedParams = {
  page: number;
  limit: number;
};

export type NormPaginatedParams = BasePaginatedParams & {
  name?: string;
  country?: number;
};

export type ElementsPaginatedParams = BasePaginatedParams & {
  name?: string;
  country?: number;
  subType?: string;
  sapReference?: string;
  excludeElementIds?: number[];
  normId?: number;
};

export type DesignsPaginatedParams = BasePaginatedParams & {
  name?: string;
  country?: number;
  designSubtypeId?: number;
  designTypeId?: number;
  designCode?: string;
};

export type ElementsByIdsParams = {
  ids: number[];
};

export type CountryFlagsData = {
  flags: Record<string, string>;
};

export type DesignType = {
  id: number;
  name: string;
};

export type DesignSubtype = {
  id: number;
  name: string;
  code: string;
  designTypeId: number;
  designTypeName: string;
  designFunctions?: DesignFunction[];
};

export type CellStyle = {
  columnWidths: { [key: number]: number };
  rowHeights: { [key: number]: number };
  hiddenRows?: number[];
  hiddenColumns?: number[];
  freezeRow?: number;
  freezeColumn?: number;
  mergedCells?: MergedCell[];
  namedRanges?: TemplateNamedRange[];
  semiFinishedZones?: TemplateSemiFinishedZone[];
  itemCatalogTables?: TemplateItemCatalogTable[];
};

export type TemplateNamedRange = {
  id: string;
  name: string;
  tags: string[];
  startCell: string;
  endCell: string;
};

export type TemplateSemiFinishedZone = {
  id: string;
  semiFinishedId: number;
  semiFinishedCode: string;
  semiFinishedName: string;
  startCell: string;
  endCell: string;
};

export type TemplateItemCatalogTable = {
  id: string;
  name: string;
  tags?: string[];
  startCell: string;
  endCell: string;
  headerRows: number;
  idColumnOffset: number;
  descriptionColumnOffset: number;
  umColumnOffset: number;
};

export type TemplateCellItemLink = {
  catalogSheetId: string;
  catalogTableId: string;
  itemId: string;
};

export type TemplateGoToConfig = {
  conditionCells: string[];
};

interface Cell {
  value: string;
  formula: string;
  computed: number | string;
  elementKey?: string;
  options?: string[]; // Dropdown options for select functionality
  goTo?: TemplateGoToConfig; // GoTo navigation config
  itemLink?: TemplateCellItemLink;
  catalogConditionCells?: string[];
}

export type CellGrid = { [key: string]: Cell };

export type TemplateSheet = {
  name: string;
  cells: CellGrid;
  cellsStyles: CellStyle;
};

export type Template = {
  id: number;
  name: string;
  code: string;
  description: string;
  // Legacy single-sheet format (for backward compatibility)
  cellsStyles?: CellStyle;
  cells?: CellGrid;
  // New multi-sheet format
  sheets?: TemplateSheet[];
};

export type DesignFunction = {
  id: number;
  name: string;
  code: string;
  variables: string;
  expression: string;
  description: string;
  type: string;
};

export type EvaluationData = {
  designFunctionId: number;
  parameters: Record<string, unknown>;
};

export type DesignFunctionEvaluation = {
  functions: EvaluationData[];
};

export type ResultData = {
  designFunctionId: number;
  result: number;
};

/** Celda que cambió de valor en un recálculo. */
export type RecalculatedCell = {
  ref: string;
  formula: string;
  before: unknown;
  after: unknown;
};

/** Fórmula responsable de un recálculo, con la versión que se aplicó. */
export type ResponsibleFunction = {
  id: number;
  name: string;
  code: string;
  version: number;
};

/**
 * Aviso sobre los valores de una hoja.
 *
 * `isStale` significa que se calculó con una versión de fórmula que ya no es
 * la vigente y **nadie ha tocado sus números**; `changedCells` significa que
 * sí se recalculó y estos son los valores que cambiaron.
 */
export type RecalculationNotice = {
  subDesignId: number;
  isStale: boolean;
  recalculatedAt?: string;
  recalculationId?: number;
  changedCells: RecalculatedCell[];
  functions: ResponsibleFunction[];
};

export type DesignFunctionEvaluationResponse = {
  results: ResultData[];
};

export type SubDesignData = {
  id?: number;
  name: string;
  code: string;
  data: Sheet;
  createdAt?: string;
};

export type Cost = {
  name: string;
  code: string;
  subCosts: SubDesignData[];
};

export type DesignWithSubDesigns = {
  name: string;
  code: string;
  elements: number[];
  subDesigns: SubDesignData[];
  designSubtypeId: number;
  cost: Cost;
};

export type UpdateDesignParams = Partial<DesignWithSubDesigns> & { id: number };

export type Role = "ADMIN" | "NORM" | "DESIGN" | "USER";

export interface AuthUser {
  id: string;
  email: string;
  roles: Role[];
}
