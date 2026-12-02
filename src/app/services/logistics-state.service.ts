import { DOCUMENT } from '@angular/common';
import { Injectable, computed, inject, signal } from '@angular/core';
import {
  CookieChunkStats,
  DispatchOrder,
  Driver,
  SavedQuote,
  SortAlgorithmKey,
  SortCriterion,
  SortDirection,
  SortExecutionResult,
  StoreBranch,
  Warehouse,
} from '../models/logistics.models';
import { CookieStorageService } from './cookie-storage.service';
import { HungarianService } from './hungarian.service';
import { NorthwestCornerService } from './northwest-corner.service';
import { SortingService } from './sorting.service';

export type AppView = 'welcome' | 'dashboard';
export type DashboardTab = 'northwest' | 'hungarian' | 'sorting' | 'quotes';

@Injectable({
  providedIn: 'root',
})
export class LogisticsStateService {
  private readonly doc = inject(DOCUMENT);
  private readonly cookieStorage = inject(CookieStorageService);
  private readonly nwService = inject(NorthwestCornerService);
  private readonly hungarianService = inject(HungarianService);
  private readonly sortingService = inject(SortingService);

  // Navegación e interfaz global
  readonly currentView = signal<AppView>('welcome');
  readonly activeTab = signal<DashboardTab>('northwest');
  readonly isHelpOpen = signal<boolean>(false);
  readonly isSaveModalOpen = signal<boolean>(false);
  readonly isClearConfirmOpen = signal<boolean>(false);
  readonly isDarkMode = signal<boolean>(false);

  // Interacción con rutas (hover temporal o clic fijo)
  readonly hoveredRouteId = signal<string | null>(null);
  readonly pinnedRouteId = signal<string | null>(null);
  readonly highlightedRouteId = computed(() => this.hoveredRouteId() ?? this.pinnedRouteId());

  readonly toast = signal<{ message: string; tone: 'success' | 'info' | 'warning' } | null>(null);

  // Cotización actualmente cargada (para permitir actualizarla en cookies)
  readonly activeQuoteId = signal<string | null>(null);
  readonly activeQuoteName = signal<string>('');

  // Estado editable: Esquina Noroeste (Costos en Bolivianos Bs.)
  readonly warehouses = signal<Warehouse[]>([
    { id: 'wh-1', name: 'Bodega El Alto (Central)', supply: 150 },
    { id: 'wh-2', name: 'CD Parque Industrial Sur', supply: 200 },
    { id: 'wh-3', name: 'Hub Logístico Cochabamba', supply: 130 },
  ]);

  readonly stores = signal<StoreBranch[]>([
    { id: 'st-1', name: 'Sucursal El Prado', demand: 120 },
    { id: 'st-2', name: 'Tienda Equipetrol', demand: 140 },
    { id: 'st-3', name: 'Punto Cala Cala', demand: 110 },
    { id: 'st-4', name: 'MegaTienda Zona Sur', demand: 110 },
  ]);

  readonly unitCosts = signal<number[][]>([
    [14, 22, 18, 12],
    [24, 10, 16, 20],
    [17, 15, 9, 19],
  ]);

  // Estado persistente en Cookies: Choferes y costos personalizados
  readonly drivers = signal<Driver[]>([]);
  readonly driverCustomCosts = signal<Record<string, number>>({});

  // Estado persistente en Cookies: Cotizaciones guardadas
  readonly savedQuotes = signal<SavedQuote[]>([]);
  readonly cookieStats = signal<CookieChunkStats>({
    driversChunks: 0,
    driversBytes: 0,
    quotesChunks: 0,
    quotesBytes: 0,
    hasCustomDriversCookie: false,
    hasSavedQuotesCookie: false,
  });

  readonly hasAnySavedCookieActivity = computed(
    () =>
      this.savedQuotes().length > 0 ||
      this.cookieStats().hasCustomDriversCookie ||
      this.cookieStats().hasSavedQuotesCookie,
  );

  // Estado de Despacho y Ordenamiento (Montos en Bs.)
  readonly dispatchOrders = signal<DispatchOrder[]>([]);
  readonly selectedAlgorithm = signal<SortAlgorithmKey>('quick');
  readonly selectedCriterion = signal<SortCriterion>('priority');
  readonly selectedDirection = signal<SortDirection>('desc');
  readonly benchmarkResults = signal<SortExecutionResult[]>([]);
  readonly lastBenchmarkCount = signal<number>(0);

  // Cálculos reactivos en tiempo real (Signals computed)
  readonly northwestResult = computed(() =>
    this.nwService.solve(this.warehouses(), this.stores(), this.unitCosts()),
  );

  readonly realActiveRoutes = computed(() =>
    this.northwestResult().activeRoutes.filter((r) => !r.isDummy),
  );

  readonly hungarianResult = computed(() =>
    this.hungarianService.solve(
      this.drivers(),
      this.northwestResult().activeRoutes,
      this.driverCustomCosts(),
    ),
  );

  readonly totalCombinedCost = computed(() => {
    const transport = this.northwestResult().totalTransportCost;
    const driversCost = this.hungarianResult().totalAssignmentCost;
    return Math.round((transport + driversCost) * 100) / 100;
  });

  readonly currentSortResult = computed(() =>
    this.sortingService.sort(
      this.dispatchOrders(),
      this.selectedAlgorithm(),
      this.selectedCriterion(),
      this.selectedDirection(),
    ),
  );

  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.initializeTheme();
    this.initializeCookiesData();
    this.syncOrdersFromActiveRoutes(false);
    this.runBenchmarkOnCurrentOrders();
  }

  private initializeTheme(): void {
    const stored = this.cookieStorage.loadTheme();
    const prefersDark =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    const dark = stored ? stored === 'dark' : prefersDark;
    this.applyTheme(dark);
  }

  toggleTheme(): void {
    const next = !this.isDarkMode();
    this.applyTheme(next);
    this.cookieStorage.saveTheme(next ? 'dark' : 'light');
  }

  private applyTheme(dark: boolean): void {
    this.isDarkMode.set(dark);
    this.doc.documentElement.classList.toggle('dark', dark);
  }

  private getDefaultStarterDrivers(): Driver[] {
    return [
      {
        id: 'drv-1',
        name: 'Carlos Mendoza',
        vehiclePlate: 'Volvo FH16 • 4829-BJK',
        vehicleType: 'Tractocamión 30T',
        costPerKm: 9.5,
        avgSpeedKmh: 68,
      },
      {
        id: 'drv-2',
        name: 'Valeria Rojas',
        vehiclePlate: 'Scania R450 • 3910-LMN',
        vehicleType: 'Camión Rígido 18T',
        costPerKm: 8.2,
        avgSpeedKmh: 72,
      },
      {
        id: 'drv-3',
        name: 'Andrés Silva',
        vehiclePlate: 'Mercedes Actros • 5305-PRT',
        vehicleType: 'Tractocamión 28T',
        costPerKm: 9.1,
        avgSpeedKmh: 65,
      },
      {
        id: 'drv-4',
        name: 'Elena Vargas',
        vehiclePlate: 'Isuzu FTR • 2714-VXZ',
        vehicleType: 'Furgón Pesado 12T',
        costPerKm: 7.4,
        avgSpeedKmh: 75,
      },
      {
        id: 'drv-5',
        name: 'Marco Paredes',
        vehiclePlate: 'Freightliner M2 • 6229-KQW',
        vehicleType: 'Camión Mediano 15T',
        costPerKm: 7.9,
        avgSpeedKmh: 70,
      },
    ];
  }

  private initializeCookiesData(): void {
    const loadedDrivers = this.cookieStorage.loadDrivers();
    if (loadedDrivers && loadedDrivers.length > 0) {
      this.drivers.set(loadedDrivers);
    } else {
      // Mantiene flota inicial en memoria sin crear cookies aún si es la primera visita
      this.drivers.set(this.getDefaultStarterDrivers());
    }

    const loadedQuotes = this.cookieStorage.loadQuotes();
    // Normalizar cotizaciones antiguas si existieran
    this.savedQuotes.set(loadedQuotes);
    this.refreshCookieStats();
  }

  refreshCookieStats(): void {
    this.cookieStats.set(this.cookieStorage.getChunkStats());
  }

  navigateTo(view: AppView, tab?: DashboardTab): void {
    this.currentView.set(view);
    if (tab) {
      this.activeTab.set(tab);
    }
  }

  setHoverRoute(routeId: string | null): void {
    this.hoveredRouteId.set(routeId);
  }

  togglePinRoute(routeId: string): void {
    this.pinnedRouteId.update((cur) => (cur === routeId ? null : routeId));
  }

  openHelp(): void {
    this.isHelpOpen.set(true);
  }

  closeHelp(): void {
    this.isHelpOpen.set(false);
  }

  openSaveModal(): void {
    this.isSaveModalOpen.set(true);
  }

  closeSaveModal(): void {
    this.isSaveModalOpen.set(false);
  }

  openClearConfirm(): void {
    this.isClearConfirmOpen.set(true);
  }

  closeClearConfirm(): void {
    this.isClearConfirmOpen.set(false);
  }

  showToast(message: string, tone: 'success' | 'info' | 'warning' = 'success'): void {
    this.toast.set({ message, tone });
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
    }
    this.toastTimer = setTimeout(() => {
      this.toast.set(null);
    }, 3600);
  }

  // --- Limpiar / Nueva Cotización en Blanco ---

  clearCurrentQuoteToBlank(): void {
    this.activeQuoteId.set(null);
    this.activeQuoteName.set('');
    this.pinnedRouteId.set(null);
    this.hoveredRouteId.set(null);
    this.driverCustomCosts.set({});

    this.warehouses.set([
      { id: `wh-blank-1-${Date.now()}`, name: '', supply: 0 },
      { id: `wh-blank-2-${Date.now() + 1}`, name: '', supply: 0 },
    ]);
    this.stores.set([
      { id: `st-blank-1-${Date.now()}`, name: '', demand: 0 },
      { id: `st-blank-2-${Date.now() + 1}`, name: '', demand: 0 },
    ]);
    this.unitCosts.set([
      [0, 0],
      [0, 0],
    ]);
    this.dispatchOrders.set([]);
    this.benchmarkResults.set([]);
    this.lastBenchmarkCount.set(0);
    this.isClearConfirmOpen.set(false);
    this.activeTab.set('northwest');
    this.showToast('Cotización limpiada. Matriz en blanco lista para tus datos.', 'info');
  }

  // --- Operaciones de Matriz Esquina Noroeste ---

  addWarehouse(): void {
    const nextIdx = this.warehouses().filter((w) => !w.isDummy).length + 1;
    const newWh: Warehouse = {
      id: `wh-${Date.now()}`,
      name: `Almacén ${nextIdx}`,
      supply: 100,
    };
    const cols = this.stores().length;
    const defaultRow = Array.from({ length: cols }, (_, j) =>
      this.stores()[j]?.isDummy ? 0 : 12 + ((nextIdx + j) % 9) * 2,
    );

    this.warehouses.update((list) => [...list, newWh]);
    this.unitCosts.update((matrix) => [...matrix, defaultRow]);
  }

  removeWarehouse(index: number): void {
    if (this.warehouses().length <= 1) {
      this.showToast('Debe existir al menos un almacén en la matriz.', 'warning');
      return;
    }
    this.warehouses.update((list) => list.filter((_, i) => i !== index));
    this.unitCosts.update((matrix) => matrix.filter((_, i) => i !== index));
  }

  addStore(): void {
    const nextIdx = this.stores().filter((s) => !s.isDummy).length + 1;
    const newStore: StoreBranch = {
      id: `st-${Date.now()}`,
      name: `Sucursal ${nextIdx}`,
      demand: 90,
    };
    this.stores.update((list) => [...list, newStore]);
    this.unitCosts.update((matrix) =>
      matrix.map((row, i) => [
        ...row,
        this.warehouses()[i]?.isDummy ? 0 : 10 + ((i + nextIdx) % 8) * 2,
      ]),
    );
  }

  removeStore(index: number): void {
    if (this.stores().length <= 1) {
      this.showToast('Debe existir al menos una sucursal en la matriz.', 'warning');
      return;
    }
    this.stores.update((list) => list.filter((_, j) => j !== index));
    this.unitCosts.update((matrix) => matrix.map((row) => row.filter((_, j) => j !== index)));
  }

  updateWarehouseName(index: number, name: string): void {
    this.warehouses.update((list) =>
      list.map((item, i) => (i === index ? { ...item, name } : item)),
    );
  }

  updateWarehouseSupply(index: number, supply: number): void {
    const clean = Math.max(0, Math.round(Number(supply) || 0));
    this.warehouses.update((list) =>
      list.map((item, i) => (i === index ? { ...item, supply: clean } : item)),
    );
  }

  updateStoreName(index: number, name: string): void {
    this.stores.update((list) =>
      list.map((item, j) => (j === index ? { ...item, name } : item)),
    );
  }

  updateStoreDemand(index: number, demand: number): void {
    const clean = Math.max(0, Math.round(Number(demand) || 0));
    this.stores.update((list) =>
      list.map((item, j) => (j === index ? { ...item, demand: clean } : item)),
    );
  }

  updateUnitCost(rowIdx: number, colIdx: number, cost: number): void {
    const clean = Math.max(0, Math.round((Number(cost) || 0) * 100) / 100);
    this.unitCosts.update((matrix) =>
      matrix.map((row, i) =>
        i === rowIdx ? row.map((val, j) => (j === colIdx ? clean : val)) : row,
      ),
    );
  }

  balanceMatrixNow(): void {
    const balanced = this.nwService.balanceProblemExplicitly(
      this.warehouses(),
      this.stores(),
      this.unitCosts(),
    );
    this.warehouses.set(balanced.warehouses);
    this.stores.set(balanced.stores);
    this.unitCosts.set(balanced.costs);
    this.showToast('Matriz balanceada automáticamente (Oferta = Demanda).', 'info');
  }

  loadExampleScenario(preset: 'balanced' | 'unbalanced' | 'megahub'): void {
    this.activeQuoteId.set(null);
    this.activeQuoteName.set('');
    this.pinnedRouteId.set(null);
    this.driverCustomCosts.set({});

    if (preset === 'balanced') {
      this.warehouses.set([
        { id: 'wh-1', name: 'Bodega El Alto (Central)', supply: 150 },
        { id: 'wh-2', name: 'CD Parque Industrial Sur', supply: 200 },
        { id: 'wh-3', name: 'Hub Logístico Cochabamba', supply: 130 },
      ]);
      this.stores.set([
        { id: 'st-1', name: 'Sucursal El Prado', demand: 120 },
        { id: 'st-2', name: 'Tienda Equipetrol', demand: 140 },
        { id: 'st-3', name: 'Punto Cala Cala', demand: 110 },
        { id: 'st-4', name: 'MegaTienda Zona Sur', demand: 110 },
      ]);
      this.unitCosts.set([
        [14, 22, 18, 12],
        [24, 10, 16, 20],
        [17, 15, 9, 19],
      ]);
      this.showToast('Cargado escenario equilibrado 3×4 (480 u.) en Bs.', 'info');
    } else if (preset === 'unbalanced') {
      this.warehouses.set([
        { id: 'wh-u1', name: 'Planta Industrial Warnes', supply: 260 },
        { id: 'wh-u2', name: 'Bodega Metropolitana Viacha', supply: 190 },
      ]);
      this.stores.set([
        { id: 'st-u1', name: 'Tienda Sopocachi', demand: 110 },
        { id: 'st-u2', name: 'Tienda Urubó', demand: 150 },
        { id: 'st-u3', name: 'Tienda Miraflores', demand: 120 },
      ]);
      this.unitCosts.set([
        [21, 12, 23],
        [11, 24, 13],
      ]);
      this.showToast('Cargado escenario desbalanceado (Oferta 450 vs Demanda 380).', 'info');
    } else {
      this.warehouses.set([
        { id: 'wh-m1', name: 'CD La Paz Norte', supply: 220 },
        { id: 'wh-m2', name: 'CD Valle Central Cbba', supply: 180 },
        { id: 'wh-m3', name: 'CD Santa Cruz Este', supply: 240 },
        { id: 'wh-m4', name: 'CD Tarija Sur', supply: 160 },
      ]);
      this.stores.set([
        { id: 'st-m1', name: 'Sucursal Oruro Centro', demand: 150 },
        { id: 'st-m2', name: 'Sucursal Sucre Capital', demand: 170 },
        { id: 'st-m3', name: 'Sucursal Montero', demand: 190 },
        { id: 'st-m4', name: 'Sucursal Potosí', demand: 140 },
        { id: 'st-m5', name: 'Sucursal Sacaba', demand: 150 },
      ]);
      this.unitCosts.set([
        [12, 22, 28, 19, 17],
        [15, 16, 18, 21, 9],
        [26, 20, 8, 25, 17],
        [24, 14, 27, 15, 21],
      ]);
      this.showToast('Cargada Red Nacional 4×5 (800 u.) en Bolivianos.', 'info');
    }
    this.syncOrdersFromActiveRoutes(false);
    this.runBenchmarkOnCurrentOrders();
  }

  // --- Operaciones de Choferes y Método Húngaro (Cookies) ---

  addDriver(payload: Omit<Driver, 'id'>): void {
    const newDriver: Driver = {
      ...payload,
      id: `drv-${Date.now()}`,
      costPerKm: Math.max(0.5, Number(payload.costPerKm) || 8.5),
      avgSpeedKmh: Math.max(25, Number(payload.avgSpeedKmh) || 65),
    };
    this.drivers.update((list) => {
      const updated = [...list, newDriver];
      this.cookieStorage.saveDrivers(updated);
      return updated;
    });
    this.refreshCookieStats();
    this.showToast(`Chofer "${newDriver.name}" guardado en cookies.`);
  }

  updateDriver(updatedDriver: Driver): void {
    this.drivers.update((list) => {
      const updated = list.map((d) => (d.id === updatedDriver.id ? { ...updatedDriver } : d));
      this.cookieStorage.saveDrivers(updated);
      return updated;
    });
    this.refreshCookieStats();
    this.showToast(`Datos de "${updatedDriver.name}" actualizados en cookies.`);
  }

  deleteDriver(driverId: string): void {
    this.drivers.update((list) => {
      const updated = list.filter((d) => d.id !== driverId);
      this.cookieStorage.saveDrivers(updated);
      return updated;
    });
    this.refreshCookieStats();
    this.showToast('Chofer eliminado de cookies.', 'info');
  }

  setDriverRouteCostOverride(driverId: string, routeId: string, cost: number): void {
    const clean = Math.max(0, Math.round((Number(cost) || 0) * 100) / 100);
    const key = `${driverId}__${routeId}`;
    this.driverCustomCosts.update((prev) => ({ ...prev, [key]: clean }));
  }

  resetDriverRouteCostOverrides(): void {
    this.driverCustomCosts.set({});
    this.showToast('Matriz Chofer-Ruta restaurada a tarifas automáticas en Bs./km.', 'info');
  }

  // --- Operaciones de Despacho y Benchmark (5 Sorts) ---

  syncOrdersFromActiveRoutes(notify = true): void {
    const routes = this.realActiveRoutes();
    const assignments = this.hungarianResult().assignments;

    const generated: DispatchOrder[] = routes.map((route, idx) => {
      const assigned = assignments.find((a) => a.routeId === route.id);
      const priorityScore = Math.min(
        100,
        Math.max(15, Math.round(route.units / 2.2 + (idx % 3) * 18)),
      );
      const weightKg = Math.round(route.units * 14.5 * 10) / 10;
      const amountBs =
        Math.round(
          (route.totalCost + (assigned?.assignedCost ?? 0) + route.units * 65) * 100,
        ) / 100;

      return {
        id: `ord-route-${route.id}`,
        code: `DSP-${String(101 + idx).padStart(3, '0')}`,
        origin: route.warehouseName,
        destination: route.storeName,
        driverName: assigned && !assigned.isUnassigned ? assigned.driverName : 'Por asignar',
        priority: priorityScore,
        weightKg,
        amountBs,
        units: route.units,
      };
    });

    this.dispatchOrders.set(generated);
    this.runBenchmarkNow(generated);
    if (notify) {
      this.showToast(`Se sincronizaron ${generated.length} órdenes desde las rutas activas.`, 'info');
    }
  }

  addDispatchOrder(order: Omit<DispatchOrder, 'id' | 'code'>): void {
    const nextNum = this.dispatchOrders().length + 101;
    const created: DispatchOrder = {
      ...order,
      id: `ord-${Date.now()}`,
      code: `DSP-${String(nextNum).padStart(3, '0')}`,
    };
    this.dispatchOrders.update((list) => [...list, created]);
    this.runBenchmarkOnCurrentOrders();
    this.showToast(`Pedido ${created.code} agregado al catálogo.`);
  }

  removeDispatchOrder(orderId: string): void {
    this.dispatchOrders.update((list) => list.filter((o) => o.id !== orderId));
    this.runBenchmarkOnCurrentOrders();
  }

  loadSyntheticOrdersForBenchmark(count: number): void {
    const batch = this.sortingService.generateSyntheticBatch(count);
    this.dispatchOrders.set(batch);
    this.runBenchmarkNow(batch);
    this.showToast(`Generados ${count} pedidos en Bs. y ejecutado Benchmark de los 5 algoritmos.`, 'info');
  }

  runBenchmarkOnCurrentOrders(): void {
    this.runBenchmarkNow(this.dispatchOrders());
  }

  private runBenchmarkNow(dataset: DispatchOrder[]): void {
    const results = this.sortingService.runBenchmark(
      dataset,
      this.selectedCriterion(),
      this.selectedDirection(),
    );
    this.benchmarkResults.set(results);
    this.lastBenchmarkCount.set(dataset.length);
  }

  // --- Operaciones de Cotizaciones Guardadas (Guardar y Actualizar en Cookies) ---

  saveCurrentQuote(customName: string, mode: 'auto' | 'new' | 'update' = 'auto'): void {
    const trimmed = customName.trim();
    const quoteName =
      trimmed.length > 0
        ? trimmed
        : this.activeQuoteName() ||
          `Cotización ${new Date().toLocaleDateString('es-BO')} ${new Date().toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })}`;

    const nw = this.northwestResult();
    const hg = this.hungarianResult();

    const assignmentsSummary = this.realActiveRoutes().map((route) => {
      const driverMatch = hg.assignments.find((a) => a.routeId === route.id);
      return {
        routeLabel: `${route.warehouseName} → ${route.storeName}`,
        units: route.units,
        driverName: driverMatch ? driverMatch.driverName : 'Sin asignar',
        routeCost: route.totalCost,
        driverCost: driverMatch ? driverMatch.assignedCost : 0,
      };
    });

    const existingList = this.savedQuotes();
    const currentId = this.activeQuoteId();
    const matchingByName = existingList.find(
      (q) => q.name.trim().toLowerCase() === quoteName.toLowerCase(),
    );

    const targetUpdateId =
      mode === 'new'
        ? null
        : mode === 'update' && currentId
          ? currentId
          : matchingByName?.id ?? null;

    // Persistir también los choferes actuales en cookies para asegurar respaldo completo
    this.cookieStorage.saveDrivers(this.drivers());

    if (targetUpdateId) {
      const nowIso = new Date().toISOString();
      this.savedQuotes.update((prev) => {
        const next = prev.map((q) =>
          q.id === targetUpdateId
            ? {
                ...q,
                name: quoteName,
                updatedAt: nowIso,
                warehouses: this.warehouses().map((w) => ({ ...w })),
                stores: this.stores().map((s) => ({ ...s })),
                unitCosts: this.unitCosts().map((row) => [...row]),
                driverCustomCosts: { ...this.driverCustomCosts() },
                transportCost: nw.totalTransportCost,
                driverAssignmentCost: hg.totalAssignmentCost,
                totalCombinedCost: this.totalCombinedCost(),
                totalUnits: nw.totalAllocatedUnits,
                activeRoutesCount: this.realActiveRoutes().length,
                assignmentsSummary,
              }
            : q,
        );
        this.cookieStorage.saveQuotes(next);
        return next;
      });
      this.activeQuoteId.set(targetUpdateId);
      this.activeQuoteName.set(quoteName);
      this.refreshCookieStats();
      this.isSaveModalOpen.set(false);
      this.showToast(`Cotización "${quoteName}" actualizada en cookies.`);
      return;
    }

    const newId = `qt-${Date.now()}`;
    const newQuote: SavedQuote = {
      id: newId,
      name: quoteName,
      createdAt: new Date().toISOString(),
      warehouses: this.warehouses().map((w) => ({ ...w })),
      stores: this.stores().map((s) => ({ ...s })),
      unitCosts: this.unitCosts().map((row) => [...row]),
      driverCustomCosts: { ...this.driverCustomCosts() },
      transportCost: nw.totalTransportCost,
      driverAssignmentCost: hg.totalAssignmentCost,
      totalCombinedCost: this.totalCombinedCost(),
      totalUnits: nw.totalAllocatedUnits,
      activeRoutesCount: this.realActiveRoutes().length,
      assignmentsSummary,
    };

    this.savedQuotes.update((prev) => {
      const next = [newQuote, ...prev];
      this.cookieStorage.saveQuotes(next);
      return next;
    });

    this.activeQuoteId.set(newId);
    this.activeQuoteName.set(quoteName);
    this.refreshCookieStats();
    this.isSaveModalOpen.set(false);
    this.showToast(`Cotización "${quoteName}" guardada exitosamente en cookies.`);
  }

  loadQuote(quote: SavedQuote): void {
    this.warehouses.set(quote.warehouses.map((w) => ({ ...w })));
    this.stores.set(quote.stores.map((s) => ({ ...s })));
    this.unitCosts.set(quote.unitCosts.map((row) => [...row]));
    this.driverCustomCosts.set({ ...(quote.driverCustomCosts ?? {}) });
    this.activeQuoteId.set(quote.id);
    this.activeQuoteName.set(quote.name);
    this.pinnedRouteId.set(null);
    this.syncOrdersFromActiveRoutes(false);
    this.runBenchmarkOnCurrentOrders();
    this.currentView.set('dashboard');
    this.activeTab.set('northwest');
    this.showToast(`Cotización "${quote.name}" cargada en el Dashboard.`, 'info');
  }

  deleteQuote(quoteId: string): void {
    if (this.activeQuoteId() === quoteId) {
      this.activeQuoteId.set(null);
      this.activeQuoteName.set('');
    }
    this.savedQuotes.update((prev) => {
      const next = prev.filter((q) => q.id !== quoteId);
      this.cookieStorage.saveQuotes(next);
      return next;
    });
    this.refreshCookieStats();
    this.showToast('Cotización eliminada del historial en cookies.', 'info');
  }
}
