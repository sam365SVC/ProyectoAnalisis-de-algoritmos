import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Driver } from '../../models/logistics.models';
import { BsCurrencyPipe } from '../../pipes/bs-currency.pipe';
import { LogisticsStateService } from '../../services/logistics-state.service';

@Component({
  selector: 'app-hungarian-panel',
  standalone: true,
  imports: [FormsModule, BsCurrencyPipe],
  template: `
    @let hg = state.hungarianResult();
    @let routes = state.realActiveRoutes();

    <div class="space-y-5">
      <!-- Encabezado y Costo Mínimo Óptimo en Bs. -->
      <div
        class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <div>
          <h2 class="text-base font-bold text-slate-900 dark:text-white">
            Asignación Óptima de Choferes — Método Húngaro (Bs.)
          </h2>
          <p class="text-xs text-slate-500 dark:text-slate-400">
            Gestiona tu flota en cookies y asigna el mejor camión a cada ruta activa minimizando el costo en Bolivianos.
          </p>
        </div>

        <div
          class="rounded-xl border border-cyan-200 bg-cyan-50 px-3.5 py-2 text-xs font-bold text-cyan-800 dark:border-cyan-500/30 dark:bg-cyan-500/15 dark:text-cyan-200"
        >
          Costo Óptimo Choferes: {{ hg.totalAssignmentCost | bsCurrency }}
        </div>
      </div>

      @if (!hg.hasEnoughDrivers) {
        <div
          class="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200"
        >
          <strong>Atención de Flota:</strong> Existen {{ routes.length }} rutas activas pero solo
          {{ state.drivers().length }} choferes registrados. Agrega más choferes abajo para cubrir el 100% de las rutas.
        </div>
      }

      <!-- Tarjetas de Asignación Óptima Chofer -> Ruta -->
      <div
        class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <div class="mb-3 flex items-center justify-between">
          <h3 class="text-sm font-bold text-slate-900 dark:text-white">
            Rutas Activas Asignadas ({{ hg.assignments.length }})
          </h3>
          <span class="text-xs text-slate-500 dark:text-slate-400">
            Clic o cursor para resaltar en el radar
          </span>
        </div>

        @if (hg.assignments.length === 0) {
          <p class="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
            No hay rutas físicas activas en este momento. Ingresa oferta y demanda en la pestaña Distribución.
          </p>
        } @else {
          <div class="grid gap-3 sm:grid-cols-2">
            @for (item of hg.assignments; track item.routeId) {
              <div
                (mouseenter)="state.setHoverRoute(item.routeId)"
                (mouseleave)="state.setHoverRoute(null)"
                (click)="state.togglePinRoute(item.routeId)"
                [class]="
                  item.isUnassigned
                    ? 'cursor-pointer rounded-xl border border-amber-300 bg-amber-50/50 p-3.5 transition dark:border-amber-500/30 dark:bg-amber-500/10'
                    : 'cursor-pointer rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition hover:border-cyan-400 dark:border-slate-800 dark:bg-slate-800/60 dark:hover:border-cyan-500'
                "
              >
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <span
                      class="inline-block rounded-md bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300"
                    >
                      {{ item.units }} unidades
                    </span>
                    <p class="mt-1 text-xs font-bold text-slate-900 dark:text-white">
                      {{ item.warehouseName }} → {{ item.storeName }}
                    </p>
                  </div>
                  <span
                    class="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-extrabold text-emerald-700 dark:text-emerald-300"
                  >
                    {{ item.assignedCost | bsCurrency }}
                  </span>
                </div>

                <div
                  class="mt-2.5 flex items-center justify-between border-t border-slate-200/80 pt-2 text-xs dark:border-slate-700/70"
                >
                  <span class="font-semibold text-cyan-700 dark:text-cyan-300">
                    🚛 {{ item.driverName }}
                  </span>
                  <span class="text-[11px] text-slate-500 dark:text-slate-400">
                    {{ item.vehiclePlate }}
                  </span>
                </div>
              </div>
            }
          </div>
        }
      </div>

      <!-- Matriz Editable Chofer x Ruta en Bs. -->
      @if (routes.length > 0 && state.drivers().length > 0) {
        <div
          class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 class="text-sm font-bold text-slate-900 dark:text-white">
                Matriz Editable de Costos Chofer × Ruta (Bs.)
              </h3>
              <p class="text-xs text-slate-500 dark:text-slate-400">
                Las celdas en verde marcan la asignación óptima del Método Húngaro. Puedes editar cualquier monto en Bs.
              </p>
            </div>
            <button
              type="button"
              (click)="state.resetDriverRouteCostOverrides()"
              class="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              Restaurar cálculo en Bs./km
            </button>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full min-w-[580px] border-collapse text-left text-xs">
              <thead>
                <tr class="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/70">
                  <th class="p-2.5 font-bold text-slate-700 dark:text-slate-200">Chofer / Tarifa</th>
                  @for (route of routes; track route.id; let rIdx = $index) {
                    <th class="border-l border-slate-200 p-2.5 dark:border-slate-800">
                      <div class="font-bold text-slate-800 dark:text-slate-100">
                        R{{ rIdx + 1 }}: {{ route.warehouseName }}
                      </div>
                      <div class="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                        → {{ route.storeName }} (~{{ route.estimatedKm }} km)
                      </div>
                    </th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (drv of state.drivers(); track drv.id; let dIdx = $index) {
                  <tr class="border-b border-slate-200 dark:border-slate-800">
                    <td class="p-2.5">
                      <div class="font-bold text-slate-900 dark:text-white">{{ drv.name }}</div>
                      <div class="text-[11px] text-slate-500 dark:text-slate-400">
                        {{ drv.vehiclePlate }} • {{ drv.costPerKm | bsCurrency }}/km
                      </div>
                    </td>

                    @for (route of routes; track route.id; let rIdx = $index) {
                      @let isPicked = isAssignedCell(drv.id, route.id);
                      <td
                        [class]="
                          isPicked
                            ? 'border-l border-slate-200 bg-emerald-500/15 p-2 dark:border-slate-800 dark:bg-emerald-500/20'
                            : 'border-l border-slate-200 p-2 dark:border-slate-800'
                        "
                      >
                        <div class="flex items-center gap-1.5">
                          <span class="text-[10px] font-semibold text-slate-400">Bs.</span>
                          <input
                            type="number"
                            min="0"
                            step="1"
                            [value]="hg.costMatrix[dIdx]?.[rIdx] ?? 0"
                            (input)="onMatrixCellEdit(drv.id, route.id, $event)"
                            [class]="
                              isPicked
                                ? 'w-20 rounded-lg border-2 border-emerald-500 bg-white px-2 py-1 text-right text-xs font-extrabold text-emerald-800 focus:outline-none dark:bg-slate-900 dark:text-emerald-300'
                                : 'w-20 rounded-lg border border-slate-200 bg-white px-2 py-1 text-right text-xs font-semibold text-slate-700 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                            "
                          />
                          @if (isPicked) {
                            <span
                              class="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white"
                            >
                              Óptimo
                            </span>
                          }
                        </div>
                      </td>
                    }
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- SECCIÓN: RESOLUCIÓN PASO A PASO — MÉTODO HÚNGARO -->
      @if (hg.reductionSteps; as steps) {
        <div
          class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3.5 dark:border-slate-800">
            <div>
              <span
                class="rounded-full bg-cyan-100 px-2.5 py-0.5 text-[10px] font-extrabold text-cyan-800 uppercase dark:bg-cyan-500/20 dark:text-cyan-300"
              >
                Resumen Algorítmico Kuhn-Munkres
              </span>
              <h3 class="mt-1 text-base font-extrabold text-slate-900 dark:text-white">
                Resolución Paso a Paso — Método Húngaro ({{ steps.rowLabels.length }}×{{ steps.colLabels.length }})
              </h3>
            </div>

            <div class="flex flex-wrap gap-1.5">
              <button
                type="button"
                (click)="hungarianStage.set(1)"
                [class]="
                  hungarianStage() === 1
                    ? 'rounded-lg bg-cyan-600 px-2.5 py-1.5 text-xs font-bold text-white'
                    : 'rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                "
              >
                1. Reducción Filas
              </button>
              <button
                type="button"
                (click)="hungarianStage.set(2)"
                [class]="
                  hungarianStage() === 2
                    ? 'rounded-lg bg-cyan-600 px-2.5 py-1.5 text-xs font-bold text-white'
                    : 'rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                "
              >
                2. Reducción Columnas
              </button>
              <button
                type="button"
                (click)="hungarianStage.set(3)"
                [class]="
                  hungarianStage() === 3
                    ? 'rounded-lg bg-cyan-600 px-2.5 py-1.5 text-xs font-bold text-white'
                    : 'rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                "
              >
                3. Asignación Final (Bs.)
              </button>
            </div>
          </div>

          @if (hungarianStage() === 1) {
            <p class="mt-3 text-xs text-slate-600 dark:text-slate-300">
              <strong>Paso 1 — Reducción por Filas:</strong> A cada fila de la matriz cuadrada balanceada se le resta su valor mínimo en Bolivianos para generar al menos un cero de oportunidad por chofer.
            </p>
            <div class="mt-3 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table class="w-full min-w-[520px] border-collapse text-center text-[11px]">
                <thead>
                  <tr class="border-b border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800">
                    <th class="p-2 text-left font-bold">Chofer</th>
                    @for (cLabel of steps.colLabels; track cLabel) {
                      <th class="border-l border-slate-200 p-2 font-bold dark:border-slate-700">{{ cLabel }}</th>
                    }
                    <th class="border-l border-slate-200 bg-cyan-50 p-2 font-bold text-cyan-800 dark:border-slate-700 dark:bg-cyan-950/30 dark:text-cyan-300">
                      Mín. Restado
                    </th>
                  </tr>
                </thead>
                <tbody>
                  @for (rLabel of steps.rowLabels; track rLabel; let r = $index) {
                    <tr class="border-b border-slate-200 dark:border-slate-800">
                      <td class="p-2 text-left font-bold text-slate-800 dark:text-slate-200">{{ rLabel }}</td>
                      @for (val of steps.afterRowReduction[r]; track $index) {
                        <td
                          [class]="
                            val === 0
                              ? 'border-l border-slate-200 bg-cyan-500/15 p-2 font-mono font-extrabold text-cyan-800 dark:border-slate-800 dark:text-cyan-300'
                              : 'border-l border-slate-200 p-2 font-mono text-slate-600 dark:border-slate-800 dark:text-slate-300'
                          "
                        >
                          {{ val | bsCurrency }}
                        </td>
                      }
                      <td class="border-l border-slate-200 bg-cyan-50/40 p-2 font-mono font-bold text-cyan-800 dark:border-slate-800 dark:bg-cyan-950/20 dark:text-cyan-300">
                        -{{ steps.rowMinimums[r] | bsCurrency }}
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          } @else if (hungarianStage() === 2) {
            <p class="mt-3 text-xs text-slate-600 dark:text-slate-300">
              <strong>Paso 2 — Reducción por Columnas:</strong> A cada columna de la matriz reducida por filas se le resta su mínimo restante, asegurando al menos un cero por ruta.
            </p>
            <div class="mt-3 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table class="w-full min-w-[520px] border-collapse text-center text-[11px]">
                <thead>
                  <tr class="border-b border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800">
                    <th class="p-2 text-left font-bold">Chofer</th>
                    @for (cLabel of steps.colLabels; track cLabel) {
                      <th class="border-l border-slate-200 p-2 font-bold dark:border-slate-700">{{ cLabel }}</th>
                    }
                  </tr>
                </thead>
                <tbody>
                  @for (rLabel of steps.rowLabels; track rLabel; let r = $index) {
                    <tr class="border-b border-slate-200 dark:border-slate-800">
                      <td class="p-2 text-left font-bold text-slate-800 dark:text-slate-200">{{ rLabel }}</td>
                      @for (val of steps.afterColReduction[r]; track $index) {
                        <td
                          [class]="
                            val === 0
                              ? 'border-l border-slate-200 bg-indigo-500/15 p-2 font-mono font-extrabold text-indigo-800 dark:border-slate-800 dark:text-indigo-300'
                              : 'border-l border-slate-200 p-2 font-mono text-slate-600 dark:border-slate-800 dark:text-slate-300'
                          "
                        >
                          {{ val | bsCurrency }}
                        </td>
                      }
                    </tr>
                  }
                  <tr class="bg-indigo-50/50 dark:bg-indigo-950/25">
                    <td class="p-2 text-left font-bold text-indigo-800 dark:text-indigo-300">Mín. Columna</td>
                    @for (cMin of steps.colMinimums; track $index) {
                      <td class="border-l border-slate-200 p-2 font-mono font-bold text-indigo-800 dark:border-slate-800 dark:text-indigo-300">
                        -{{ cMin | bsCurrency }}
                      </td>
                    }
                  </tr>
                </tbody>
              </table>
            </div>
          } @else {
            <p class="mt-3 text-xs text-slate-600 dark:text-slate-300">
              <strong>Paso 3 — Emparejamiento Óptimo Final:</strong> Tras ajustar potenciales duales y caminos de aumento, se obtiene la asignación biyectiva de costo mínimo global:
              <strong class="text-emerald-700 dark:text-emerald-300">{{ hg.totalAssignmentCost | bsCurrency }}</strong>.
            </p>
            <div class="mt-3 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table class="w-full min-w-[520px] border-collapse text-center text-[11px]">
                <thead>
                  <tr class="border-b border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800">
                    <th class="p-2 text-left font-bold">Matriz Original (Bs.)</th>
                    @for (cLabel of steps.colLabels; track cLabel) {
                      <th class="border-l border-slate-200 p-2 font-bold dark:border-slate-700">{{ cLabel }}</th>
                    }
                  </tr>
                </thead>
                <tbody>
                  @for (rLabel of steps.rowLabels; track rLabel; let r = $index) {
                    <tr class="border-b border-slate-200 dark:border-slate-800">
                      <td class="p-2 text-left font-bold text-slate-800 dark:text-slate-200">{{ rLabel }}</td>
                      @for (val of steps.initialSquareMatrix[r]; track $index; let c = $index) {
                        @let matched = isStepPairMatched(r, c);
                        <td
                          [class]="
                            matched
                              ? 'border-l border-emerald-500 bg-emerald-600 p-2 font-mono font-extrabold text-white'
                              : 'border-l border-slate-200 p-2 font-mono text-slate-500 dark:border-slate-800 dark:text-slate-400'
                          "
                        >
                          {{ matched ? '✓ ' : '' }}{{ val | bsCurrency }}
                        </td>
                      }
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      }

      <!-- Gestor de Choferes/Vehículos en Cookies -->
      <div
        class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="text-sm font-bold text-slate-900 dark:text-white">
              Catálogo de Choferes y Vehículos (Persistido en Cookies)
            </h3>
            <p class="text-xs text-slate-500 dark:text-slate-400">
              Tarifas expresadas en Bolivianos por kilómetro (Bs./km).
            </p>
          </div>
          <button
            type="button"
            (click)="toggleDriverForm()"
            class="rounded-xl bg-cyan-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-cyan-500"
          >
            {{ showForm() ? 'Cerrar Formulario' : '+ Nuevo Chofer' }}
          </button>
        </div>

        @if (showForm()) {
          <form
            (ngSubmit)="submitDriverForm()"
            class="mb-4 grid gap-3 rounded-xl border border-cyan-200 bg-cyan-50/50 p-4 sm:grid-cols-2 lg:grid-cols-5 dark:border-cyan-500/30 dark:bg-cyan-950/20"
          >
            <div>
              <label class="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                Nombre del Chofer
              </label>
              <input
                type="text"
                name="drvName"
                [(ngModel)]="formName"
                required
                placeholder="Ej. Roberto Gómez"
                class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label class="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                Vehículo y Placa
              </label>
              <input
                type="text"
                name="drvPlate"
                [(ngModel)]="formPlate"
                required
                placeholder="Ej. Volvo FH • 4012-XYZ"
                class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label class="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                Tipo de Unidad
              </label>
              <input
                type="text"
                name="drvType"
                [(ngModel)]="formType"
                placeholder="Ej. Camión 20T"
                class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label class="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                Tarifa Base (Bs./km)
              </label>
              <input
                type="number"
                name="drvCost"
                step="0.1"
                min="0.5"
                [(ngModel)]="formCostPerKm"
                required
                class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div class="flex items-end gap-2">
              <div class="flex-1">
                <label class="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                  Vel. Est. (km/h)
                </label>
                <input
                  type="number"
                  name="drvSpeed"
                  min="30"
                  max="120"
                  [(ngModel)]="formSpeed"
                  required
                  class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <button
                type="submit"
                class="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
              >
                {{ editingDriverId() ? 'Actualizar' : 'Guardar' }}
              </button>
            </div>
          </form>
        }

        <div class="grid gap-2.5 sm:grid-cols-2">
          @for (drv of state.drivers(); track drv.id) {
            <div
              class="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/50"
            >
              <div>
                <p class="font-bold text-slate-900 dark:text-white">{{ drv.name }}</p>
                <p class="text-[11px] text-slate-500 dark:text-slate-400">
                  {{ drv.vehiclePlate }} • {{ drv.vehicleType }}
                </p>
                <p class="mt-0.5 text-[11px] font-semibold text-cyan-700 dark:text-cyan-300">
                  {{ drv.costPerKm | bsCurrency }}/km • {{ drv.avgSpeedKmh }} km/h
                </p>
              </div>
              <div class="flex items-center gap-1">
                <button
                  type="button"
                  (click)="startEditDriver(drv)"
                  class="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  Editar
                </button>
                <button
                  type="button"
                  (click)="state.deleteDriver(drv.id)"
                  class="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                >
                  Borrar
                </button>
              </div>
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class HungarianPanelComponent {
  readonly state = inject(LogisticsStateService);

  readonly showForm = signal<boolean>(false);
  readonly editingDriverId = signal<string | null>(null);
  readonly hungarianStage = signal<1 | 2 | 3>(3);

  formName = '';
  formPlate = '';
  formType = 'Camión Rígido 18T';
  formCostPerKm = 8.5;
  formSpeed = 70;

  isAssignedCell(driverId: string, routeId: string): boolean {
    return this.state
      .hungarianResult()
      .assignments.some((a) => a.driverId === driverId && a.routeId === routeId);
  }

  isStepPairMatched(rowIndex: number, colIndex: number): boolean {
    const summary = this.state.hungarianResult().reductionSteps;
    if (!summary) return false;
    return summary.assignedPairs.some(
      (p) => p.rowIndex === rowIndex && p.colIndex === colIndex && p.isReal,
    );
  }

  onMatrixCellEdit(driverId: string, routeId: string, event: Event): void {
    const val = Number.parseFloat((event.target as HTMLInputElement).value) || 0;
    this.state.setDriverRouteCostOverride(driverId, routeId, val);
  }

  toggleDriverForm(): void {
    if (this.showForm()) {
      this.showForm.set(false);
      this.editingDriverId.set(null);
    } else {
      this.resetFormFields();
      this.showForm.set(true);
    }
  }

  startEditDriver(driver: Driver): void {
    this.editingDriverId.set(driver.id);
    this.formName = driver.name;
    this.formPlate = driver.vehiclePlate;
    this.formType = driver.vehicleType;
    this.formCostPerKm = driver.costPerKm;
    this.formSpeed = driver.avgSpeedKmh;
    this.showForm.set(true);
  }

  submitDriverForm(): void {
    if (!this.formName.trim() || !this.formPlate.trim()) return;

    const editId = this.editingDriverId();
    if (editId) {
      this.state.updateDriver({
        id: editId,
        name: this.formName.trim(),
        vehiclePlate: this.formPlate.trim(),
        vehicleType: this.formType.trim() || 'Camión Logístico',
        costPerKm: Number(this.formCostPerKm) || 8.5,
        avgSpeedKmh: Number(this.formSpeed) || 68,
      });
    } else {
      this.state.addDriver({
        name: this.formName.trim(),
        vehiclePlate: this.formPlate.trim(),
        vehicleType: this.formType.trim() || 'Camión Logístico',
        costPerKm: Number(this.formCostPerKm) || 8.5,
        avgSpeedKmh: Number(this.formSpeed) || 68,
      });
    }

    this.resetFormFields();
    this.showForm.set(false);
  }

  private resetFormFields(): void {
    this.editingDriverId.set(null);
    this.formName = '';
    this.formPlate = '';
    this.formType = 'Camión Rígido 18T';
    this.formCostPerKm = 8.5;
    this.formSpeed = 70;
  }
}
