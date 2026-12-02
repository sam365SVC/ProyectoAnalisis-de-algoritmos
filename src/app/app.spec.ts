import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { BsCurrencyPipe } from './pipes/bs-currency.pipe';
import { CookieStorageService } from './services/cookie-storage.service';
import { HungarianService } from './services/hungarian.service';
import { LogisticsStateService } from './services/logistics-state.service';
import { NorthwestCornerService } from './services/northwest-corner.service';
import { SortingService } from './services/sorting.service';

describe('LogiFlow Application, Bs. Currency & Step-by-Step Algorithms', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
    }).compileComponents();
  });

  it('should render LogiFlow welcome screen with Tu Actividad Guardada section', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('LogiFlow');
    expect(compiled.textContent).toContain('Tu Actividad Guardada');
  });

  it('should format Bolivianos consistently using BsCurrencyPipe', () => {
    const pipe = new BsCurrencyPipe();
    expect(pipe.transform(1250)).toBe('Bs. 1.250,00');
    expect(pipe.transform(450, 0)).toBe('Bs. 450');
  });

  it('should compute Northwest Corner distribution and step-by-step snapshots', () => {
    const nw = TestBed.inject(NorthwestCornerService);
    const res = nw.solve(
      [
        { id: 'w1', name: 'A1', supply: 100 },
        { id: 'w2', name: 'A2', supply: 150 },
      ],
      [
        { id: 's1', name: 'T1', demand: 120 },
        { id: 's2', name: 'T2', demand: 130 },
      ],
      [
        [5, 8],
        [6, 4],
      ],
    );

    expect(res.totalTransportCost).toBe(1140);
    expect(res.steps.length).toBe(3);
    expect(res.steps[0].availableSupplyBefore).toBe(100);
    expect(res.steps[0].remainingDemandBefore).toBe(120);
    expect(res.steps[0].allocated).toBe(100);
    expect(res.steps[0].exhaustedRows[0]).toBe(true);
    expect(res.steps[0].exhaustedCols[0]).toBe(false);
  });

  it('should solve Hungarian assignment and build row/column reduction summary', () => {
    const hg = TestBed.inject(HungarianService);
    const drivers = [
      { id: 'd1', name: 'D1', vehiclePlate: 'P1', vehicleType: 'T', costPerKm: 8, avgSpeedKmh: 60 },
      { id: 'd2', name: 'D2', vehiclePlate: 'P2', vehicleType: 'T', costPerKm: 8, avgSpeedKmh: 60 },
      { id: 'd3', name: 'D3', vehiclePlate: 'P3', vehicleType: 'T', costPerKm: 8, avgSpeedKmh: 60 },
    ];
    const routes = [
      {
        id: 'r1',
        warehouseIndex: 0,
        storeIndex: 0,
        warehouseId: 'w1',
        storeId: 's1',
        warehouseName: 'W1',
        storeName: 'S1',
        units: 50,
        unitCost: 10,
        totalCost: 500,
        estimatedKm: 40,
        isDummy: false,
      },
      {
        id: 'r2',
        warehouseIndex: 0,
        storeIndex: 1,
        warehouseId: 'w1',
        storeId: 's2',
        warehouseName: 'W1',
        storeName: 'S2',
        units: 50,
        unitCost: 10,
        totalCost: 500,
        estimatedKm: 40,
        isDummy: false,
      },
    ];
    const overrides = {
      d1__r1: 100,
      d1__r2: 110,
      d2__r1: 120,
      d2__r2: 500,
      d3__r1: 400,
      d3__r2: 150,
    };

    const res = hg.solve(drivers, routes, overrides);
    expect(res.totalAssignmentCost).toBe(230);
    expect(res.reductionSteps).not.toBeNull();
    expect(res.reductionSteps?.afterRowReduction.length).toBe(3);
  });

  it('should sort orders by amountBs across all 5 algorithms and clear/update quotes in cookies', () => {
    const sorting = TestBed.inject(SortingService);
    const sample = sorting.generateSyntheticBatch(40);
    const bench = sorting.runBenchmark(sample, 'amountBs', 'desc');

    expect(bench.length).toBe(5);
    for (const run of bench) {
      for (let i = 1; i < run.sortedOrders.length; i++) {
        expect(run.sortedOrders[i - 1].amountBs).toBeGreaterThanOrEqual(
          run.sortedOrders[i].amountBs,
        );
      }
    }

    const state = TestBed.inject(LogisticsStateService);
    const cookies = TestBed.inject(CookieStorageService);
    state.saveCurrentQuote('Prueba La Paz', 'new');
    expect(cookies.loadQuotes().some((q) => q.name === 'Prueba La Paz')).toBe(true);

    state.clearCurrentQuoteToBlank();
    expect(state.northwestResult().totalAllocatedUnits).toBe(0);
  });
});
