import { Component, computed, inject, signal } from '@angular/core';
import { BsCurrencyPipe } from '../../pipes/bs-currency.pipe';
import { LogisticsStateService } from '../../services/logistics-state.service';

@Component({
  selector: 'app-northwest-panel',
  standalone: true,
  imports: [BsCurrencyPipe],
  template: `
    @let nw = state.northwestResult();

    <div class="space-y-5">
      <!-- Barra superior de escenarios rápidos -->
      <div
        class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <div>
          <h2 class="text-base font-bold text-slate-900 dark:text-white">
            Matriz de Distribución — Método de la Esquina Noroeste (Bs.)
          </h2>
          <p class="text-xs text-slate-500 dark:text-slate-400">
            Ingresa oferta, demanda y costos unitarios en Bolivianos. El modelo recalcula al instante.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            (click)="loadPresetResetStep('balanced')"
            class="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Ejemplo 3×4
          </button>
          <button
            type="button"
            (click)="loadPresetResetStep('unbalanced')"
            class="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Desbalanceado
          </button>
          <button
            type="button"
            (click)="loadPresetResetStep('megahub')"
            class="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Red 4×5
          </button>
        </div>
      </div>

      <!-- Indicador de Equilibrio Oferta vs Demanda -->
      <div
        [class]="
          nw.isBalancedInput
            ? 'flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs dark:border-emerald-500/30 dark:bg-emerald-500/10'
            : 'flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50/80 px-4 py-3 text-xs dark:border-amber-500/40 dark:bg-amber-500/10'
        "
      >
        <div class="flex items-center gap-2.5">
          <span
            [class]="
              nw.isBalancedInput
                ? 'flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500 font-bold text-white'
                : 'flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-500 font-bold text-white'
            "
          >
            {{ nw.isBalancedInput ? '✓' : '!' }}
          </span>
          <div>
            <p
              [class]="
                nw.isBalancedInput
                  ? 'font-bold text-emerald-900 dark:text-emerald-200'
                  : 'font-bold text-amber-900 dark:text-amber-200'
              "
            >
              Oferta Total: {{ nw.totalSupply }} u. • Demanda Total: {{ nw.totalDemand }} u.
            </p>
            <p
              [class]="
                nw.isBalancedInput
                  ? 'text-emerald-700 dark:text-emerald-300/90'
                  : 'text-amber-800 dark:text-amber-300/90'
              "
            >
              {{ nw.balanceMessage }}
            </p>
          </div>
        </div>

        @if (!nw.isBalancedInput) {
          <button
            type="button"
            (click)="state.balanceMatrixNow()"
            class="rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-amber-500"
          >
            Balancear en Tabla (Agregar Ficticio)
          </button>
        }
      </div>

      <!-- Controles para agregar Almacenes / Sucursales -->
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            (click)="state.addWarehouse()"
            class="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-500"
          >
            <span>+ Agregar Almacén (Fila)</span>
          </button>
          <button
            type="button"
            (click)="state.addStore()"
            class="inline-flex items-center gap-1.5 rounded-xl bg-cyan-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-cyan-500"
          >
            <span>+ Agregar Sucursal (Columna)</span>
          </button>
          <button
            type="button"
            (click)="state.balanceMatrixNow()"
            class="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <span>Balancear Oferta = Demanda</span>
          </button>
        </div>

        <div
          class="rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-800 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-200"
        >
          Costo Transporte: {{ nw.totalTransportCost | bsCurrency }}
        </div>
      </div>

      <!-- Tabla Editable de Matriz de Transporte en Bs. -->
      <div
        class="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <table class="w-full min-w-[660px] border-collapse text-left text-xs">
          <thead>
            <tr class="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/70">
              <th class="p-3 font-bold text-slate-700 dark:text-slate-200">
                Almacén / Sucursal
              </th>

              @for (store of state.stores(); track store.id; let j = $index) {
                <th class="min-w-[148px] border-l border-slate-200 p-2.5 dark:border-slate-800">
                  <div class="flex items-center justify-between gap-1">
                    <input
                      type="text"
                      [value]="store.name"
                      [placeholder]="'Sucursal ' + (j + 1)"
                      (input)="state.updateStoreName(j, asInputValue($event))"
                      class="w-full rounded-md border border-transparent bg-transparent px-1.5 py-1 text-xs font-bold text-slate-800 placeholder:font-normal placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:text-slate-100 dark:focus:bg-slate-900"
                    />
                    <button
                      type="button"
                      title="Eliminar sucursal"
                      (click)="state.removeStore(j)"
                      class="rounded p-1 text-slate-400 hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-500/20 dark:hover:text-rose-400"
                    >
                      ✕
                    </button>
                  </div>
                  @if (store.isDummy) {
                    <span
                      class="mt-0.5 inline-block rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300"
                    >
                      Nodo Ficticio
                    </span>
                  }
                </th>
              }

              <th
                class="min-w-[115px] border-l border-slate-200 bg-indigo-50/70 p-3 text-center font-extrabold text-indigo-900 dark:border-slate-800 dark:bg-indigo-950/40 dark:text-indigo-300"
              >
                Oferta (Stock)
              </th>
            </tr>
          </thead>

          <tbody>
            @for (wh of state.warehouses(); track wh.id; let i = $index) {
              <tr class="border-b border-slate-200 transition hover:bg-slate-50/60 dark:border-slate-800 dark:hover:bg-slate-800/30">
                <td class="min-w-[175px] p-2.5 align-middle">
                  <div class="flex items-center justify-between gap-1">
                    <input
                      type="text"
                      [value]="wh.name"
                      [placeholder]="'Almacén ' + (i + 1)"
                      (input)="state.updateWarehouseName(i, asInputValue($event))"
                      class="w-full rounded-md border border-transparent bg-transparent px-1.5 py-1 text-xs font-bold text-slate-800 placeholder:font-normal placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:text-slate-100 dark:focus:bg-slate-900"
                    />
                    <button
                      type="button"
                      title="Eliminar almacén"
                      (click)="state.removeWarehouse(i)"
                      class="rounded p-1 text-slate-400 hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-500/20 dark:hover:text-rose-400"
                    >
                      ✕
                    </button>
                  </div>
                  @if (wh.isDummy) {
                    <span
                      class="mt-0.5 inline-block rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300"
                    >
                      Nodo Ficticio
                    </span>
                  }
                </td>

                @for (store of state.stores(); track store.id; let j = $index) {
                  @let alloc = nw.allocations[i]?.[j] ?? 0;
                  @let routeId = 'route-' + wh.id + '-' + store.id;
                  @let unitCostVal = state.unitCosts()[i]?.[j] ?? 0;
                  <td
                    (mouseenter)="alloc > 0 ? state.setHoverRoute(routeId) : null"
                    (mouseleave)="state.setHoverRoute(null)"
                    [class]="
                      alloc > 0
                        ? 'border-l border-slate-200 bg-indigo-50/60 p-2.5 align-top transition dark:border-slate-800 dark:bg-indigo-500/10'
                        : 'border-l border-slate-200 p-2.5 align-top dark:border-slate-800'
                    "
                  >
                    <div class="flex items-center justify-between gap-1.5">
                      <span class="text-[11px] font-semibold text-slate-400">Bs./u:</span>
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        [value]="unitCostVal"
                        (input)="state.updateUnitCost(i, j, asNumberValue($event))"
                        class="w-18 rounded-lg border border-slate-200 bg-white px-2 py-1 text-right text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>

                    @if (alloc > 0) {
                      <div
                        (click)="state.togglePinRoute(routeId)"
                        class="mt-2 flex cursor-pointer items-center justify-between gap-1 rounded-lg bg-indigo-600 px-2 py-1 text-[10.5px] font-bold text-white shadow-xs dark:bg-indigo-500"
                      >
                        <span>{{ alloc }} u.</span>
                        <span>{{ alloc * unitCostVal | bsCurrency: 0 }}</span>
                      </div>
                    } @else {
                      <div class="mt-2 py-1 text-center text-[11px] text-slate-300 dark:text-slate-600">
                        Sin envío
                      </div>
                    }
                  </td>
                }

                <td
                  class="border-l border-slate-200 bg-indigo-50/40 p-2.5 text-center align-middle dark:border-slate-800 dark:bg-indigo-950/25"
                >
                  <input
                    type="number"
                    min="0"
                    [value]="wh.supply"
                    (input)="state.updateWarehouseSupply(i, asNumberValue($event))"
                    class="w-20 rounded-lg border border-indigo-200 bg-white px-2 py-1.5 text-center text-xs font-extrabold text-indigo-700 focus:border-indigo-500 focus:outline-none dark:border-indigo-500/40 dark:bg-slate-800 dark:text-indigo-300"
                  />
                </td>
              </tr>
            }

            <tr class="bg-cyan-50/50 dark:bg-cyan-950/20">
              <td class="p-3 font-extrabold text-cyan-900 dark:text-cyan-300">
                Demanda (Requerida)
              </td>
              @for (store of state.stores(); track store.id; let j = $index) {
                <td class="border-l border-slate-200 p-2.5 text-center dark:border-slate-800">
                  <input
                    type="number"
                    min="0"
                    [value]="store.demand"
                    (input)="state.updateStoreDemand(j, asNumberValue($event))"
                    class="w-24 rounded-lg border border-cyan-200 bg-white px-2 py-1.5 text-center text-xs font-extrabold text-cyan-800 focus:border-cyan-500 focus:outline-none dark:border-cyan-500/40 dark:bg-slate-800 dark:text-cyan-300"
                  />
                </td>
              }
              <td
                class="border-l border-slate-200 bg-slate-900 p-2.5 text-center font-extrabold text-white dark:border-slate-800 dark:bg-slate-800"
              >
                <div class="text-[10px] font-normal text-slate-300">Volumen Activo</div>
                <div class="text-sm">{{ nw.totalAllocatedUnits }} u.</div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- SECCIÓN INTERACTIVA: RESOLUCIÓN PASO A PASO — MÉTODO DE LA ESQUINA NOROESTE -->
      <div
        class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3.5 dark:border-slate-800">
          <div>
            <span
              class="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[10px] font-extrabold text-indigo-700 uppercase dark:bg-indigo-500/20 dark:text-indigo-300"
            >
              Análisis Algorítmico Interactivo
            </span>
            <h3 class="mt-1 text-base font-extrabold text-slate-900 dark:text-white">
              Resolución Paso a Paso — Esquina Noroeste ({{ nw.steps.length }} iteraciones)
            </h3>
          </div>

          @if (nw.steps.length > 0) {
            <div class="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                [disabled]="clampedStepIndex() === 0 || viewAllSteps()"
                (click)="prevStep()"
                class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                ← Anterior
              </button>
              <button
                type="button"
                [disabled]="clampedStepIndex() >= nw.steps.length - 1 || viewAllSteps()"
                (click)="nextStep(nw.steps.length)"
                class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                Siguiente →
              </button>
              <button
                type="button"
                (click)="viewAllSteps.update((v) => !v)"
                [class]="
                  viewAllSteps()
                    ? 'rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white'
                    : 'rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300'
                "
              >
                {{ viewAllSteps() ? 'Modo Paso Individual' : 'Ver todos los pasos' }}
              </button>
            </div>
          }
        </div>

        @if (nw.steps.length === 0) {
          <p class="mt-4 rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
            Ingresa oferta y demanda mayores a cero arriba para inspeccionar la resolución paso a paso.
          </p>
        } @else if (!viewAllSteps()) {
          @let activeStep = nw.steps[clampedStepIndex()];

          <!-- Selector Rápido de Píldoras de Paso -->
          <div class="mt-3.5 flex flex-wrap gap-1.5">
            @for (st of nw.steps; track st.stepNumber; let idx = $index) {
              <button
                type="button"
                (click)="currentStepIndex.set(idx)"
                [class]="
                  clampedStepIndex() === idx
                    ? 'rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-extrabold text-white shadow-2xs'
                    : 'rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                "
              >
                Paso {{ st.stepNumber }}
              </button>
            }
          </div>

          <!-- Detalle Matemático del Paso Actual -->
          <div class="mt-4 grid gap-3 sm:grid-cols-2">
            <div class="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 text-xs dark:border-indigo-500/30 dark:bg-indigo-950/20">
              <p class="text-[10px] font-extrabold tracking-wider text-indigo-600 uppercase dark:text-indigo-300">
                1. Celda Evaluada (Paso {{ activeStep.stepNumber }} de {{ nw.steps.length }})
              </p>
              <p class="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">
                ({{ activeStep.warehouseName }}, {{ activeStep.storeName }})
              </p>
              <p class="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
                Posición matricial: Fila {{ activeStep.warehouseIndex + 1 }}, Columna {{ activeStep.storeIndex + 1 }}
              </p>
            </div>

            <div class="rounded-xl border border-cyan-200 bg-cyan-50/50 p-3.5 text-xs dark:border-cyan-500/30 dark:bg-cyan-950/20">
              <p class="text-[10px] font-extrabold tracking-wider text-cyan-700 uppercase dark:text-cyan-300">
                2. Cálculo Exacto de Asignación
              </p>
              <p class="mt-1 font-mono text-xs font-extrabold text-slate-900 dark:text-white">
                min({{ activeStep.availableSupplyBefore }}, {{ activeStep.remainingDemandBefore }}) = {{ activeStep.allocated }} unidades
              </p>
              <p class="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
                Oferta disp.: {{ activeStep.availableSupplyBefore }} u. vs Demanda rest.: {{ activeStep.remainingDemandBefore }} u.
              </p>
            </div>

            <div class="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 text-xs dark:border-emerald-500/30 dark:bg-emerald-950/20">
              <p class="text-[10px] font-extrabold tracking-wider text-emerald-700 uppercase dark:text-emerald-300">
                3. Costo Parcial Generado en Bs.
              </p>
              <p class="mt-1 font-mono text-xs font-extrabold text-emerald-800 dark:text-emerald-300">
                {{ activeStep.allocated }} u. × {{ activeStep.unitCost | bsCurrency }} = {{ activeStep.stepCost | bsCurrency }}
              </p>
              <p class="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
                Costo real acumulado hasta este paso: <strong>{{ activeStep.accumulatedCost | bsCurrency }}</strong>
              </p>
            </div>

            <div class="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 text-xs dark:border-amber-500/30 dark:bg-amber-950/20">
              <p class="text-[10px] font-extrabold tracking-wider text-amber-700 uppercase dark:text-amber-300">
                4. Fila o Columna Satisfecha (Tachada)
              </p>
              <p class="mt-1 text-xs font-bold text-slate-800 dark:text-slate-100">
                {{ activeStep.satisfiedDescription }}
              </p>
            </div>
          </div>

          <!-- Mini-Matriz Instantánea con Filas y Columnas Tachadas -->
          <div class="mt-4 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table class="w-full min-w-[520px] border-collapse text-center text-[11px]">
              <thead>
                <tr class="border-b border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800">
                  <th class="p-2 text-left font-bold text-slate-700 dark:text-slate-200">
                    Estado en Paso #{{ activeStep.stepNumber }}
                  </th>
                  @for (st of nw.stores; track st.id; let cIdx = $index) {
                    <th
                      [class]="
                        activeStep.exhaustedCols[cIdx]
                          ? 'border-l border-slate-200 bg-slate-200/70 p-2 font-semibold text-slate-400 line-through dark:border-slate-700 dark:bg-slate-800/80'
                          : 'border-l border-slate-200 p-2 font-bold text-slate-700 dark:border-slate-700 dark:text-slate-200'
                      "
                    >
                      {{ st.name }}
                    </th>
                  }
                  <th class="border-l border-slate-200 bg-indigo-50 p-2 font-bold text-indigo-800 dark:border-slate-700 dark:bg-indigo-950/40 dark:text-indigo-300">
                    Oferta Rest.
                  </th>
                </tr>
              </thead>
              <tbody>
                @for (wh of nw.warehouses; track wh.id; let rIdx = $index) {
                  <tr class="border-b border-slate-200 dark:border-slate-800">
                    <td
                      [class]="
                        activeStep.exhaustedRows[rIdx]
                          ? 'bg-slate-100 p-2 text-left font-semibold text-slate-400 line-through dark:bg-slate-800/60'
                          : 'p-2 text-left font-bold text-slate-800 dark:text-slate-200'
                      "
                    >
                      {{ wh.name }}
                    </td>

                    @for (st of nw.stores; track st.id; let cIdx = $index) {
                      @let isCurrent =
                        activeStep.warehouseIndex === rIdx && activeStep.storeIndex === cIdx;
                      @let snapVal = activeStep.allocationsSnapshot[rIdx]?.[cIdx] ?? -1;
                      @let isCrossed =
                        !isCurrent &&
                        snapVal === -1 &&
                        (activeStep.exhaustedRows[rIdx] || activeStep.exhaustedCols[cIdx]);

                      <td
                        [class]="
                          isCurrent
                            ? 'border-l border-indigo-400 bg-indigo-600 p-2 font-extrabold text-white ring-2 ring-indigo-400 ring-inset'
                            : snapVal > 0
                              ? 'border-l border-slate-200 bg-emerald-500/15 p-2 font-extrabold text-emerald-800 dark:border-slate-800 dark:text-emerald-300'
                              : isCrossed
                                ? 'border-l border-slate-200 bg-slate-100/90 p-2 text-slate-400 line-through dark:border-slate-800 dark:bg-slate-800/70'
                                : 'border-l border-slate-200 p-2 text-slate-300 dark:border-slate-800 dark:text-slate-600'
                        "
                      >
                        @if (isCurrent) {
                          <span>★ {{ snapVal }} u.</span>
                        } @else if (snapVal >= 0) {
                          <span>{{ snapVal }} u.</span>
                        } @else if (isCrossed) {
                          <span>✕</span>
                        } @else {
                          <span>—</span>
                        }
                      </td>
                    }

                    <td class="border-l border-slate-200 bg-indigo-50/40 p-2 font-mono font-bold text-indigo-700 dark:border-slate-800 dark:bg-indigo-950/20 dark:text-indigo-300">
                      {{ activeStep.supplySnapshot[rIdx] }} u.
                    </td>
                  </tr>
                }

                <tr class="bg-cyan-50/40 dark:bg-cyan-950/20">
                  <td class="p-2 text-left font-bold text-cyan-800 dark:text-cyan-300">
                    Demanda Rest.
                  </td>
                  @for (st of nw.stores; track st.id; let cIdx = $index) {
                    <td class="border-l border-slate-200 p-2 font-mono font-bold text-cyan-800 dark:border-slate-800 dark:text-cyan-300">
                      {{ activeStep.demandSnapshot[cIdx] }} u.
                    </td>
                  }
                  <td class="border-l border-slate-200 bg-slate-900 p-2 font-mono font-bold text-emerald-300 dark:border-slate-800">
                    {{ activeStep.accumulatedCost | bsCurrency: 0 }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        } @else {
          <!-- Vista Completa de Todos los Pasos -->
          <div class="mt-4 space-y-2.5">
            @for (step of nw.steps; track step.stepNumber; let idx = $index) {
              <div
                (click)="selectSpecificStep(idx)"
                class="cursor-pointer rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-xs transition hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-800/60"
              >
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span class="rounded bg-indigo-600 px-2 py-0.5 text-[10px] font-extrabold text-white">
                      Paso {{ step.stepNumber }}
                    </span>
                    <span class="ml-2 font-extrabold text-slate-900 dark:text-white">
                      ({{ step.warehouseName }} → {{ step.storeName }})
                    </span>
                  </div>
                  <span class="rounded-lg bg-emerald-500/15 px-2.5 py-1 font-mono font-extrabold text-emerald-700 dark:text-emerald-300">
                    {{ step.stepCost | bsCurrency }}
                  </span>
                </div>
                <p class="mt-1.5 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                  Cálculo: min({{ step.availableSupplyBefore }}, {{ step.remainingDemandBefore }}) =
                  <strong>{{ step.allocated }} u.</strong> × {{ step.unitCost | bsCurrency }}
                </p>
                <p class="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  {{ step.satisfiedDescription }}
                </p>
              </div>
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class NorthwestPanelComponent {
  readonly state = inject(LogisticsStateService);

  readonly currentStepIndex = signal<number>(0);
  readonly viewAllSteps = signal<boolean>(false);

  readonly clampedStepIndex = computed(() => {
    const total = this.state.northwestResult().steps.length;
    if (total === 0) return 0;
    return Math.min(this.currentStepIndex(), total - 1);
  });

  prevStep(): void {
    this.currentStepIndex.set(Math.max(0, this.clampedStepIndex() - 1));
  }

  nextStep(totalSteps: number): void {
    this.currentStepIndex.set(Math.min(totalSteps - 1, this.clampedStepIndex() + 1));
  }

  selectSpecificStep(idx: number): void {
    this.currentStepIndex.set(idx);
    this.viewAllSteps.set(false);
  }

  loadPresetResetStep(preset: 'balanced' | 'unbalanced' | 'megahub'): void {
    this.currentStepIndex.set(0);
    this.state.loadExampleScenario(preset);
  }

  asInputValue(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  asNumberValue(event: Event): number {
    return Number.parseFloat((event.target as HTMLInputElement).value) || 0;
  }
}
