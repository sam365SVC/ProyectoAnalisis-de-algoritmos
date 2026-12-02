import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  SortAlgorithmKey,
  SortCriterion,
  SortDirection,
} from '../../models/logistics.models';
import { BsCurrencyPipe } from '../../pipes/bs-currency.pipe';
import { LogisticsStateService } from '../../services/logistics-state.service';

@Component({
  selector: 'app-sorting-panel',
  standalone: true,
  imports: [DecimalPipe, FormsModule, BsCurrencyPipe],
  template: `
    @let sortRes = state.currentSortResult();
    @let bench = state.benchmarkResults();

    <div class="space-y-5">
      <!-- Encabezado y Acciones de Carga de Pedidos -->
      <div
        class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <div>
          <h2 class="text-base font-bold text-slate-900 dark:text-white">
            Despacho de Pedidos & Benchmark — 5 Métodos de Ordenamiento (Bs.)
          </h2>
          <p class="text-xs text-slate-500 dark:text-slate-400">
            Ordena por prioridad, peso o monto en Bolivianos y compara tiempos y comparaciones reales.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            (click)="state.syncOrdersFromActiveRoutes(true)"
            class="rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-500"
          >
            Sincronizar Rutas Activas
          </button>
          <button
            type="button"
            (click)="showOrderForm.update((v) => !v)"
            class="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {{ showOrderForm() ? 'Cerrar Formulario' : '+ Agregar Pedido' }}
          </button>
        </div>
      </div>

      <!-- Formulario Rápido para Agregar Pedido Manual en Bs. -->
      @if (showOrderForm()) {
        <form
          (ngSubmit)="addManualOrder()"
          class="grid gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 sm:grid-cols-3 lg:grid-cols-6 dark:border-emerald-500/30 dark:bg-emerald-950/20"
        >
          <div>
            <label class="block text-[11px] font-bold text-slate-700 dark:text-slate-300">Origen</label>
            <input
              type="text"
              name="ordOrigin"
              [(ngModel)]="newOrigin"
              required
              class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label class="block text-[11px] font-bold text-slate-700 dark:text-slate-300">Destino</label>
            <input
              type="text"
              name="ordDest"
              [(ngModel)]="newDestination"
              required
              class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label class="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
              Prioridad (1-100)
            </label>
            <input
              type="number"
              name="ordPrio"
              min="1"
              max="100"
              [(ngModel)]="newPriority"
              required
              class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label class="block text-[11px] font-bold text-slate-700 dark:text-slate-300">Peso (kg)</label>
            <input
              type="number"
              name="ordWeight"
              min="1"
              step="0.5"
              [(ngModel)]="newWeight"
              required
              class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label class="block text-[11px] font-bold text-slate-700 dark:text-slate-300">Monto (Bs.)</label>
            <input
              type="number"
              name="ordAmount"
              min="1"
              step="10"
              [(ngModel)]="newAmountBs"
              required
              class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div class="flex items-end">
            <button
              type="submit"
              class="w-full rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
            >
              Añadir Pedido
            </button>
          </div>
        </form>
      }

      <!-- Controles de Criterio, Algoritmo y Dirección -->
      <div
        class="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-900"
      >
        <div>
          <label class="block text-xs font-bold text-slate-700 dark:text-slate-300">
            Algoritmo para la Tabla
          </label>
          <select
            [ngModel]="state.selectedAlgorithm()"
            (ngModelChange)="onAlgorithmChange($event)"
            class="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="bubble">1. Bubble Sort — O(n²)</option>
            <option value="selection">2. Selection Sort — O(n²)</option>
            <option value="insertion">3. Insertion Sort — O(n²)</option>
            <option value="merge">4. Merge Sort — O(n log n)</option>
            <option value="quick">5. Quick Sort — O(n log n)</option>
          </select>
        </div>

        <div>
          <label class="block text-xs font-bold text-slate-700 dark:text-slate-300">
            Criterio de Ordenamiento
          </label>
          <select
            [ngModel]="state.selectedCriterion()"
            (ngModelChange)="onCriterionChange($event)"
            class="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="priority">Prioridad de Despacho (Urgencia)</option>
            <option value="weightKg">Peso de Carga (kg)</option>
            <option value="amountBs">Monto Comercial (Bs.)</option>
          </select>
        </div>

        <div>
          <label class="block text-xs font-bold text-slate-700 dark:text-slate-300">
            Dirección
          </label>
          <div class="mt-1.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              (click)="onDirectionChange('desc')"
              [class]="
                state.selectedDirection() === 'desc'
                  ? 'rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white'
                  : 'rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              "
            >
              Mayor a Menor ↓
            </button>
            <button
              type="button"
              (click)="onDirectionChange('asc')"
              [class]="
                state.selectedDirection() === 'asc'
                  ? 'rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white'
                  : 'rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              "
            >
              Menor a Mayor ↑
            </button>
          </div>
        </div>
      </div>

      <!-- Benchmark Comparativo de los 5 Métodos -->
      <div
        class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="text-sm font-bold text-slate-900 dark:text-white">
              Benchmark Comparativo — 5 Algoritmos sobre {{ state.dispatchOrders().length }} pedidos
            </h3>
            <p class="text-xs text-slate-500 dark:text-slate-400">
              Genera lotes de estrés en Bs. para comparar rendimiento real en ms y comparaciones
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              (click)="state.runBenchmarkOnCurrentOrders()"
              class="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
            >
              Re-ejecutar Benchmark
            </button>
            <button
              type="button"
              (click)="state.loadSyntheticOrdersForBenchmark(120)"
              class="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              Lote 120
            </button>
            <button
              type="button"
              (click)="state.loadSyntheticOrdersForBenchmark(350)"
              class="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              Lote 350
            </button>
            <button
              type="button"
              (click)="state.loadSyntheticOrdersForBenchmark(700)"
              class="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              Lote 700
            </button>
          </div>
        </div>

        <div class="mt-4 space-y-3">
          @for (item of bench; track item.algorithm) {
            @let isBest = item.algorithm === fastestAlgorithm();
            <div
              [class]="
                isBest
                  ? 'rounded-xl border border-emerald-300 bg-emerald-50/50 p-3 dark:border-emerald-500/40 dark:bg-emerald-500/10'
                  : 'rounded-xl border border-slate-200 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-800/50'
              "
            >
              <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div class="flex items-center gap-2">
                  <span class="font-extrabold text-slate-900 dark:text-white">
                    {{ item.algorithmLabel }}
                  </span>
                  <span
                    class="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-300"
                  >
                    {{ item.complexity }}
                  </span>
                  @if (isBest) {
                    <span
                      class="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white"
                    >
                      Más Eficiente
                    </span>
                  }
                </div>

                <div class="flex items-center gap-4 font-mono text-xs">
                  <span class="font-bold text-indigo-600 dark:text-indigo-400">
                    {{ item.elapsedMs | number: '1.4-4' }} ms
                  </span>
                  <span class="text-slate-600 dark:text-slate-300">
                    <strong>{{ item.comparisons | number }}</strong> comp.
                  </span>
                  <span class="hidden text-slate-400 sm:inline">
                    {{ item.swapsOrWrites | number }} mov.
                  </span>
                </div>
              </div>

              <div class="mt-2 grid gap-1.5 sm:grid-cols-2">
                <div class="flex items-center gap-2">
                  <span class="w-14 text-[10px] font-medium text-slate-500">Tiempo</span>
                  <div class="h-2 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div
                      class="h-full rounded-full bg-indigo-500 transition-all duration-300"
                      [style.width.%]="barPercentTime(item.elapsedMs)"
                    ></div>
                  </div>
                </div>
                <div class="flex items-center gap-2">
                  <span class="w-14 text-[10px] font-medium text-slate-500">Comparac.</span>
                  <div class="h-2 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div
                      class="h-full rounded-full bg-emerald-500 transition-all duration-300"
                      [style.width.%]="barPercentComparisons(item.comparisons)"
                    ></div>
                  </div>
                </div>
              </div>
            </div>
          }
        </div>
      </div>

      <!-- Catálogo de Pedidos Ordenados en Bs. -->
      <div
        class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="text-sm font-bold text-slate-900 dark:text-white">
              Cola de Despacho Ordenada con {{ sortRes.algorithmLabel }}
            </h3>
            <p class="text-xs text-slate-500 dark:text-slate-400">
              Tiempo: {{ sortRes.elapsedMs | number: '1.4-4' }} ms • {{ sortRes.comparisons | number }} comparaciones
            </p>
          </div>

          @if (sortRes.sortedOrders.length > 20) {
            <button
              type="button"
              (click)="showAllOrders.update((v) => !v)"
              class="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              {{ showAllOrders() ? 'Mostrar primeros 20' : 'Ver los ' + sortRes.sortedOrders.length + ' pedidos' }}
            </button>
          }
        </div>

        <div class="overflow-x-auto">
          <table class="w-full min-w-[580px] border-collapse text-left text-xs">
            <thead>
              <tr class="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/70">
                <th class="p-2.5 font-bold text-slate-600 dark:text-slate-300"># / Código</th>
                <th class="p-2.5 font-bold text-slate-600 dark:text-slate-300">Ruta (Origen → Destino)</th>
                <th class="p-2.5 font-bold text-slate-600 dark:text-slate-300">Chofer</th>
                <th class="p-2.5 font-bold text-slate-600 dark:text-slate-300">Prioridad</th>
                <th class="p-2.5 font-bold text-slate-600 dark:text-slate-300">Peso (kg)</th>
                <th class="p-2.5 font-bold text-slate-600 dark:text-slate-300">Monto (Bs.)</th>
                <th class="p-2.5"></th>
              </tr>
            </thead>
            <tbody>
              @for (ord of visibleOrders(); track ord.id; let idx = $index) {
                <tr class="border-b border-slate-100 hover:bg-slate-50/70 dark:border-slate-800/70 dark:hover:bg-slate-800/40">
                  <td class="p-2.5 font-mono font-bold text-slate-700 dark:text-slate-200">
                    {{ idx + 1 }}. {{ ord.code }}
                  </td>
                  <td class="p-2.5">
                    <span class="font-semibold text-slate-900 dark:text-white">{{ ord.origin }}</span>
                    <span class="text-slate-400"> → </span>
                    <span class="text-slate-700 dark:text-slate-300">{{ ord.destination }}</span>
                  </td>
                  <td class="p-2.5 text-cyan-700 dark:text-cyan-300">{{ ord.driverName }}</td>
                  <td class="p-2.5">
                    <span [class]="priorityBadgeClass(ord.priority)">
                      {{ ord.priority }} pts
                    </span>
                  </td>
                  <td class="p-2.5 font-mono text-slate-700 dark:text-slate-200">
                    {{ ord.weightKg | number: '1.1-1' }} kg
                  </td>
                  <td class="p-2.5 font-mono font-bold text-emerald-700 dark:text-emerald-300">
                    {{ ord.amountBs | bsCurrency }}
                  </td>
                  <td class="p-2.5 text-right">
                    <button
                      type="button"
                      (click)="state.removeDispatchOrder(ord.id)"
                      class="rounded px-1.5 py-0.5 text-slate-400 hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-500/20 dark:hover:text-rose-400"
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
})
export class SortingPanelComponent {
  readonly state = inject(LogisticsStateService);

  readonly showOrderForm = signal<boolean>(false);
  readonly showAllOrders = signal<boolean>(false);

  newOrigin = 'Bodega El Alto';
  newDestination = 'Sucursal El Prado';
  newPriority = 85;
  newWeight = 420;
  newAmountBs = 4850;

  readonly visibleOrders = computed(() => {
    const list = this.state.currentSortResult().sortedOrders;
    return this.showAllOrders() ? list : list.slice(0, 20);
  });

  readonly maxBenchTime = computed(() => {
    const times = this.state.benchmarkResults().map((r) => r.elapsedMs);
    return Math.max(0.0001, ...times);
  });

  readonly maxBenchComparisons = computed(() => {
    const comps = this.state.benchmarkResults().map((r) => r.comparisons);
    return Math.max(1, ...comps);
  });

  readonly fastestAlgorithm = computed(() => {
    const results = this.state.benchmarkResults();
    if (results.length === 0) return 'quick';
    return results.reduce((best, cur) =>
      cur.comparisons < best.comparisons ||
      (cur.comparisons === best.comparisons && cur.elapsedMs < best.elapsedMs)
        ? cur
        : best,
    ).algorithm;
  });

  onAlgorithmChange(alg: SortAlgorithmKey): void {
    this.state.selectedAlgorithm.set(alg);
  }

  onCriterionChange(criterion: SortCriterion): void {
    this.state.selectedCriterion.set(criterion);
    this.state.runBenchmarkOnCurrentOrders();
  }

  onDirectionChange(direction: SortDirection): void {
    this.state.selectedDirection.set(direction);
    this.state.runBenchmarkOnCurrentOrders();
  }

  barPercentTime(ms: number): number {
    return Math.max(4, Math.min(100, (ms / this.maxBenchTime()) * 100));
  }

  barPercentComparisons(comps: number): number {
    return Math.max(4, Math.min(100, (comps / this.maxBenchComparisons()) * 100));
  }

  priorityBadgeClass(priority: number): string {
    if (priority >= 80) {
      return 'inline-block rounded-md bg-rose-500/15 px-2 py-0.5 text-[11px] font-bold text-rose-700 dark:text-rose-300';
    }
    if (priority >= 50) {
      return 'inline-block rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300';
    }
    return 'inline-block rounded-md bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-300';
  }

  addManualOrder(): void {
    if (!this.newOrigin.trim() || !this.newDestination.trim()) return;
    this.state.addDispatchOrder({
      origin: this.newOrigin.trim(),
      destination: this.newDestination.trim(),
      driverName: this.state.drivers()[0]?.name ?? 'Asignación directa',
      priority: Math.min(100, Math.max(1, Number(this.newPriority) || 50)),
      weightKg: Math.max(1, Number(this.newWeight) || 100),
      amountBs: Math.max(1, Number(this.newAmountBs) || 1200),
      units: Math.max(1, Math.round((Number(this.newWeight) || 100) / 12)),
    });
    this.showOrderForm.set(false);
  }
}
