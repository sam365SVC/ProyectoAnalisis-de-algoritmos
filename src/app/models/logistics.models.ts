export interface Warehouse {
  id: string;
  name: string;
  supply: number;
  isDummy?: boolean;
}

export interface StoreBranch {
  id: string;
  name: string;
  demand: number;
  isDummy?: boolean;
}

export interface ActiveRoute {
  id: string;
  warehouseIndex: number;
  storeIndex: number;
  warehouseId: string;
  storeId: string;
  warehouseName: string;
  storeName: string;
  units: number;
  unitCost: number;
  totalCost: number;
  estimatedKm: number;
  isDummy: boolean;
}

export type SatisfiedAxis = 'row' | 'col' | 'both';

export interface NorthwestStep {
  stepNumber: number;
  warehouseIndex: number;
  storeIndex: number;
  warehouseName: string;
  storeName: string;
  availableSupplyBefore: number;
  remainingDemandBefore: number;
  allocated: number;
  unitCost: number;
  stepCost: number;
  accumulatedCost: number;
  remainingSupplyAfter: number;
  remainingDemandAfter: number;
  satisfiedAxis: SatisfiedAxis;
  satisfiedDescription: string;
  /** Instantánea de asignaciones acumuladas hasta este paso inclusive (-1 = aún no visitada) */
  allocationsSnapshot: number[][];
  /** Filas agotadas (tachadas) al terminar este paso */
  exhaustedRows: boolean[];
  /** Columnas satisfechas (tachadas) al terminar este paso */
  exhaustedCols: boolean[];
  /** Oferta disponible restante por fila al terminar este paso */
  supplySnapshot: number[];
  /** Demanda restante por columna al terminar este paso */
  demandSnapshot: number[];
}

export interface NorthwestResult {
  warehouses: Warehouse[];
  stores: StoreBranch[];
  costs: number[][];
  allocations: number[][];
  activeRoutes: ActiveRoute[];
  steps: NorthwestStep[];
  totalTransportCost: number;
  totalSupply: number;
  totalDemand: number;
  totalAllocatedUnits: number;
  dispatchedByWarehouse: number[];
  receivedByStore: number[];
  isBalancedInput: boolean;
  autoBalanced: boolean;
  balanceMessage: string;
}

export interface Driver {
  id: string;
  name: string;
  vehiclePlate: string;
  vehicleType: string;
  costPerKm: number;
  avgSpeedKmh: number;
}

export interface DriverAssignment {
  routeId: string;
  routeIndex: number;
  warehouseName: string;
  storeName: string;
  units: number;
  driverId: string | null;
  driverName: string;
  vehiclePlate: string;
  assignedCost: number;
  isUnassigned: boolean;
}

export interface HungarianReductionSummary {
  rowLabels: string[];
  colLabels: string[];
  initialSquareMatrix: number[][];
  rowMinimums: number[];
  afterRowReduction: number[][];
  colMinimums: number[];
  afterColReduction: number[][];
  assignedPairs: { rowIndex: number; colIndex: number; isReal: boolean; costBs: number }[];
}

export interface HungarianResult {
  assignments: DriverAssignment[];
  totalAssignmentCost: number;
  costMatrix: number[][];
  unassignedDrivers: Driver[];
  hasEnoughDrivers: boolean;
  reductionSteps: HungarianReductionSummary | null;
}

export type SortAlgorithmKey = 'bubble' | 'selection' | 'insertion' | 'merge' | 'quick';
export type SortCriterion = 'priority' | 'weightKg' | 'amountBs';
export type SortDirection = 'asc' | 'desc';

export interface DispatchOrder {
  id: string;
  code: string;
  origin: string;
  destination: string;
  driverName: string;
  priority: number; // 1 (Baja) - 100 (Crítica)
  weightKg: number;
  amountBs: number;
  units: number;
}

export interface SortExecutionResult {
  algorithm: SortAlgorithmKey;
  algorithmLabel: string;
  complexity: string;
  sortedOrders: DispatchOrder[];
  elapsedMs: number;
  comparisons: number;
  swapsOrWrites: number;
}

export interface SavedQuote {
  id: string;
  name: string;
  createdAt: string;
  updatedAt?: string;
  warehouses: Warehouse[];
  stores: StoreBranch[];
  unitCosts: number[][];
  driverCustomCosts: Record<string, number>;
  transportCost: number;
  driverAssignmentCost: number;
  totalCombinedCost: number;
  totalUnits: number;
  activeRoutesCount: number;
  assignmentsSummary: {
    routeLabel: string;
    units: number;
    driverName: string;
    routeCost: number;
    driverCost: number;
  }[];
}

export interface CookieChunkStats {
  driversChunks: number;
  driversBytes: number;
  quotesChunks: number;
  quotesBytes: number;
  hasCustomDriversCookie: boolean;
  hasSavedQuotesCookie: boolean;
}
