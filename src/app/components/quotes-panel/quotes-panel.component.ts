import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BsCurrencyPipe } from '../../pipes/bs-currency.pipe';
import { LogisticsStateService } from '../../services/logistics-state.service';

@Component({
  selector: 'app-quotes-panel',
  standalone: true,
  imports: [DecimalPipe, DatePipe, FormsModule, BsCurrencyPipe],
  template: `
    @let nw = state.northwestResult();
    @let hg = state.hungarianResult();
    @let stats = state.cookieStats();

    <div class="space-y-5">
      <!-- Desglose Financiero en Bolivianos (Bs.) -->
      <div
        class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span
              class="rounded-full bg-indigo-100 px-2.5 py-1 text-[11px] font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300"
            >
              Resumen Ejecutivo en Bolivianos
            </span>
            <h2 class="mt-2 text-lg font-extrabold text-slate-900 dark:text-white">
              Desglose Integral de Cotización Multi-Bodega
            </h2>
          </div>

          <div class="text-right">
            <p class="text-xs font-medium text-slate-500 dark:text-slate-400">Costo Logístico Total</p>
            <p class="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
              {{ state.totalCombinedCost() | bsCurrency }}
            </p>
          </div>
        </div>

        <div class="mt-4 grid gap-3 sm:grid-cols-3">
          <div class="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/60">
            <p class="text-xs text-slate-500 dark:text-slate-400">Transporte (Esquina Noroeste)</p>
            <p class="mt-1 text-base font-extrabold text-indigo-600 dark:text-indigo-400">
              {{ nw.totalTransportCost | bsCurrency }}
            </p>
            <p class="text-[11px] text-slate-400">{{ nw.totalAllocatedUnits }} unidades movidas</p>
          </div>

          <div class="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/60">
            <p class="text-xs text-slate-500 dark:text-slate-400">Asignación Flota (Método Húngaro)</p>
            <p class="mt-1 text-base font-extrabold text-cyan-600 dark:text-cyan-400">
              {{ hg.totalAssignmentCost | bsCurrency }}
            </p>
            <p class="text-[11px] text-slate-400">{{ state.realActiveRoutes().length }} rutas activas</p>
          </div>

          <div class="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/60">
            <p class="text-xs text-slate-500 dark:text-slate-400">Estado de Cookies Indexadas</p>
            <p class="mt-1 text-base font-extrabold text-slate-800 dark:text-slate-100">
              {{ stats.quotesChunks + stats.driversChunks }} fragmentos
            </p>
            <p class="text-[11px] text-slate-400">
              {{ (stats.quotesBytes + stats.driversBytes) / 1024 | number: '1.2-2' }} KB persistidos
            </p>
          </div>
        </div>

        <!-- Formulario Guardar / Actualizar Cotización en Cookies -->
        <form
          (ngSubmit)="onSaveQuote()"
          class="mt-5 flex flex-col gap-2.5 border-t border-slate-200 pt-4 sm:flex-row dark:border-slate-800"
        >
          <input
            type="text"
            name="quoteName"
            [(ngModel)]="quoteNameInput"
            [placeholder]="
              state.activeQuoteName()
                ? 'Actualizar: ' + state.activeQuoteName()
                : 'Nombre personalizado (ej. Distribución Trimestral Eje Central)'
            "
            class="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <button
            type="submit"
            class="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-500"
          >
            <span>
              {{ state.activeQuoteId() ? 'Guardar / Actualizar en Cookies' : 'Guardar Cotización en Cookies' }}
            </span>
          </button>
        </form>
      </div>

      <!-- Historial de Cotizaciones Guardadas en Cookies -->
      <div
        class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="text-sm font-bold text-slate-900 dark:text-white">
              Historial de Cotizaciones Guardadas ({{ state.savedQuotes().length }})
            </h3>
            <p class="text-xs text-slate-500 dark:text-slate-400">
              Almacenadas en cookies (logiflow_quotes_0, _1...) con soporte automático mayor a 4 KB.
            </p>
          </div>
        </div>

        @if (state.savedQuotes().length === 0) {
          <div
            class="rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-8 text-center dark:border-slate-700 dark:bg-slate-800/30"
          >
            <p class="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Aún no has guardado cotizaciones personalizadas
            </p>
            <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Escribe un nombre arriba o usa el botón "Guardar Cotización" de la barra superior.
            </p>
          </div>
        } @else {
          <div class="space-y-3">
            @for (qt of state.savedQuotes(); track qt.id) {
              <div
                class="rounded-xl border border-slate-200 bg-slate-50/70 p-4 transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-800/50 dark:hover:border-indigo-500/50"
              >
                <div class="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div class="flex items-center gap-2">
                      <h4 class="text-sm font-bold text-slate-900 dark:text-white">
                        {{ qt.name }}
                      </h4>
                      @if (state.activeQuoteId() === qt.id) {
                        <span
                          class="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white"
                        >
                          Activa
                        </span>
                      }
                    </div>
                    <p class="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {{ (qt.updatedAt || qt.createdAt) | date: 'dd/MM/yyyy HH:mm' }} •
                      {{ qt.warehouses.length }} almacenes × {{ qt.stores.length }} sucursales •
                      {{ qt.totalUnits }} u. en {{ qt.activeRoutesCount }} rutas
                    </p>
                  </div>

                  <div class="flex items-center gap-2">
                    <span
                      class="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-extrabold text-emerald-700 dark:text-emerald-300"
                    >
                      {{ qt.totalCombinedCost | bsCurrency }}
                    </span>
                    <button
                      type="button"
                      (click)="state.loadQuote(qt)"
                      class="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-indigo-500"
                    >
                      Abrir en Dashboard
                    </button>
                    <button
                      type="button"
                      (click)="state.deleteQuote(qt.id)"
                      class="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>

                @if (qt.assignmentsSummary.length > 0) {
                  <div class="mt-3 flex flex-wrap gap-1.5 border-t border-slate-200/80 pt-2.5 dark:border-slate-700/60">
                    @for (r of qt.assignmentsSummary; track r.routeLabel) {
                      <span
                        class="rounded-md bg-white px-2 py-1 text-[10px] font-medium text-slate-600 shadow-2xs dark:bg-slate-900 dark:text-slate-300"
                      >
                        {{ r.routeLabel }} ({{ r.units }}u • {{ r.routeCost + r.driverCost | bsCurrency: 0 }} • {{ r.driverName }})
                      </span>
                    }
                  </div>
                }
              </div>
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class QuotesPanelComponent {
  readonly state = inject(LogisticsStateService);
  quoteNameInput = '';

  onSaveQuote(): void {
    const mode = this.state.activeQuoteId() && !this.quoteNameInput.trim() ? 'update' : 'auto';
    this.state.saveCurrentQuote(this.quoteNameInput, mode);
    this.quoteNameInput = '';
  }
}
