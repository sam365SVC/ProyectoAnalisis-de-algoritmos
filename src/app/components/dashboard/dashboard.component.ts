import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BsCurrencyPipe } from '../../pipes/bs-currency.pipe';
import { LogisticsStateService } from '../../services/logistics-state.service';
import { HungarianPanelComponent } from '../hungarian-panel/hungarian-panel.component';
import { NorthwestPanelComponent } from '../northwest-panel/northwest-panel.component';
import { QuotesPanelComponent } from '../quotes-panel/quotes-panel.component';
import { RouteSimulatorComponent } from '../route-simulator/route-simulator.component';
import { SortingPanelComponent } from '../sorting-panel/sorting-panel.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    FormsModule,
    BsCurrencyPipe,
    NorthwestPanelComponent,
    HungarianPanelComponent,
    SortingPanelComponent,
    QuotesPanelComponent,
    RouteSimulatorComponent,
  ],
  template: `
    @let nw = state.northwestResult();
    @let hg = state.hungarianResult();

    <div class="mx-auto max-w-[1640px] px-4 py-5 sm:px-6">
      <!-- Barra Superior de KPIs + Botones Visibles Desde el Inicio (Guardar, Limpiar, Cargar Ejemplo) -->
      <div
        class="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center dark:border-slate-800 dark:bg-slate-900"
      >
        <!-- Métricas Principales en Bolivianos -->
        <div class="grid flex-1 grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div class="rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-800/60">
            <p class="text-[11px] font-medium text-slate-500 dark:text-slate-400">Carga Distribuida</p>
            <p class="mt-0.5 text-base font-extrabold text-slate-900 sm:text-lg dark:text-white">
              {{ nw.totalAllocatedUnits }} <span class="text-xs font-semibold text-slate-400">u.</span>
            </p>
          </div>

          <div class="rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-800/60">
            <p class="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Transporte (Noroeste)
            </p>
            <p class="mt-0.5 text-base font-extrabold text-indigo-600 sm:text-lg dark:text-indigo-400">
              {{ nw.totalTransportCost | bsCurrency }}
            </p>
          </div>

          <div class="rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-800/60">
            <p class="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Choferes (Húngaro)
            </p>
            <p class="mt-0.5 text-base font-extrabold text-cyan-600 sm:text-lg dark:text-cyan-400">
              {{ hg.totalAssignmentCost | bsCurrency }}
            </p>
          </div>

          <div class="rounded-xl bg-emerald-50/80 px-3.5 py-2.5 dark:bg-emerald-500/10">
            <p class="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
              Costo Total (Bs.)
            </p>
            <p class="mt-0.5 text-base font-extrabold text-emerald-700 sm:text-lg dark:text-emerald-300">
              {{ state.totalCombinedCost() | bsCurrency }}
            </p>
          </div>
        </div>

        <!-- Botones de Acción Directa Siempre Visibles Desde el Inicio -->
        <div class="flex flex-wrap items-center gap-2 lg:border-l lg:border-slate-200 lg:pl-4 dark:lg:border-slate-800">
          @if (state.activeQuoteName()) {
            <span
              class="rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
            >
              Editando: {{ state.activeQuoteName() }}
            </span>
          }

          <!-- Botón Guardar Cotización -->
          <button
            type="button"
            (click)="openQuickSave()"
            class="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-500"
          >
            <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"
              />
            </svg>
            <span>Guardar Cotización</span>
          </button>

          <!-- Botón Limpiar / Nueva Cotización -->
          <button
            type="button"
            (click)="state.openClearConfirm()"
            class="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20"
          >
            <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
            <span>Limpiar</span>
          </button>

          <!-- Botón Secundario Cargar Ejemplo -->
          <button
            type="button"
            (click)="state.loadExampleScenario('balanced')"
            class="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <span>Cargar Ejemplo</span>
          </button>
        </div>
      </div>

      <!-- Interfaz Principal Dividida en 2 Columnas -->
      <div class="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        <!-- COLUMNA IZQUIERDA (7/12): Panel de Cotización y Control -->
        <div class="space-y-4 xl:col-span-7">
          <div
            class="grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-200 bg-slate-100/80 p-1.5 sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <button
              type="button"
              (click)="state.activeTab.set('northwest')"
              [class]="
                state.activeTab() === 'northwest'
                  ? 'rounded-xl bg-white px-3 py-2.5 text-xs font-extrabold text-indigo-600 shadow-xs dark:bg-slate-800 dark:text-indigo-300'
                  : 'rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              "
            >
              1. Distribución
            </button>

            <button
              type="button"
              (click)="state.activeTab.set('hungarian')"
              [class]="
                state.activeTab() === 'hungarian'
                  ? 'rounded-xl bg-white px-3 py-2.5 text-xs font-extrabold text-cyan-600 shadow-xs dark:bg-slate-800 dark:text-cyan-300'
                  : 'rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              "
            >
              2. Choferes ({{ state.drivers().length }})
            </button>

            <button
              type="button"
              (click)="state.activeTab.set('sorting')"
              [class]="
                state.activeTab() === 'sorting'
                  ? 'rounded-xl bg-white px-3 py-2.5 text-xs font-extrabold text-emerald-600 shadow-xs dark:bg-slate-800 dark:text-emerald-300'
                  : 'rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              "
            >
              3. Ordenamientos
            </button>

            <button
              type="button"
              (click)="state.activeTab.set('quotes')"
              [class]="
                state.activeTab() === 'quotes'
                  ? 'rounded-xl bg-white px-3 py-2.5 text-xs font-extrabold text-amber-600 shadow-xs dark:bg-slate-800 dark:text-amber-300'
                  : 'rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              "
            >
              4. Resumen & Cookies
            </button>
          </div>

          @switch (state.activeTab()) {
            @case ('northwest') {
              <app-northwest-panel />
            }
            @case ('hungarian') {
              <app-hungarian-panel />
            }
            @case ('sorting') {
              <app-sorting-panel />
            }
            @case ('quotes') {
              <app-quotes-panel />
            }
          }
        </div>

        <!-- COLUMNA DERECHA (5/12): Simulador Visual Rediseñado -->
        <div class="xl:sticky xl:top-20 xl:col-span-5">
          <app-route-simulator />
        </div>
      </div>
    </div>

    <!-- Modal Rápido para Guardar o Actualizar Cotización en Cookies -->
    @if (state.isSaveModalOpen()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        (click)="state.closeSaveModal()"
      >
        <div
          class="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          (click)="$event.stopPropagation()"
        >
          <h3 class="text-lg font-extrabold text-slate-900 dark:text-white">
            Guardar Cotización en Cookies
          </h3>
          <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Se guardará la matriz actual, costos en Bolivianos ({{ state.totalCombinedCost() | bsCurrency }})
            y asignación de choferes.
          </p>

          <div class="mt-4">
            <label class="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Nombre de la cotización
            </label>
            <input
              type="text"
              [(ngModel)]="modalQuoteName"
              placeholder="Ej. Distribución Mensual Eje Troncal"
              class="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div class="mt-5 flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              (click)="state.closeSaveModal()"
              class="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              Cancelar
            </button>

            @if (state.activeQuoteId()) {
              <button
                type="button"
                (click)="state.saveCurrentQuote(modalQuoteName(), 'new')"
                class="rounded-xl border border-indigo-300 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-300"
              >
                Guardar como Copia
              </button>
              <button
                type="button"
                (click)="state.saveCurrentQuote(modalQuoteName(), 'update')"
                class="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
              >
                Actualizar Existente
              </button>
            } @else {
              <button
                type="button"
                (click)="state.saveCurrentQuote(modalQuoteName(), 'auto')"
                class="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
              >
                Guardar en Cookies
              </button>
            }
          </div>
        </div>
      </div>
    }

    <!-- Modal de Confirmación Rápida para Limpiar / Nueva Cotización -->
    @if (state.isClearConfirmOpen()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        (click)="state.closeClearConfirm()"
      >
        <div
          class="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          (click)="$event.stopPropagation()"
        >
          <div class="flex items-center gap-3">
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300"
            >
              !
            </div>
            <div>
              <h3 class="text-base font-extrabold text-slate-900 dark:text-white">
                ¿Limpiar e iniciar nueva cotización?
              </h3>
              <p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Se borrarán los montos, nombres y asignaciones actuales en pantalla (tus cotizaciones
                guardadas en cookies no se verán afectadas).
              </p>
            </div>
          </div>

          <div class="mt-5 flex items-center justify-end gap-2">
            <button
              type="button"
              (click)="state.closeClearConfirm()"
              class="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              Cancelar
            </button>
            <button
              type="button"
              (click)="state.clearCurrentQuoteToBlank()"
              class="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500"
            >
              Sí, limpiar matriz
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class DashboardComponent {
  readonly state = inject(LogisticsStateService);
  readonly modalQuoteName = signal<string>('');

  constructor() {
    effect(() => {
      if (this.state.isSaveModalOpen()) {
        this.modalQuoteName.set(this.state.activeQuoteName());
      }
    });
  }

  openQuickSave(): void {
    this.modalQuoteName.set(this.state.activeQuoteName());
    this.state.openSaveModal();
  }
}
