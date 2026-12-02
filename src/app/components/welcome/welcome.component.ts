import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { BsCurrencyPipe } from '../../pipes/bs-currency.pipe';
import { LogisticsStateService } from '../../services/logistics-state.service';

@Component({
  selector: 'app-welcome',
  standalone: true,
  imports: [DatePipe, BsCurrencyPipe],
  template: `
    <section class="relative overflow-hidden py-10 sm:py-14">
      <!-- Decoración de fondo -->
      <div
        class="pointer-events-none absolute inset-x-0 -top-32 -z-10 flex justify-center overflow-hidden blur-3xl"
      >
        <div
          class="h-72 w-[48rem] rounded-full bg-gradient-to-r from-indigo-500/20 via-cyan-400/20 to-emerald-400/20 dark:from-indigo-500/15 dark:via-cyan-500/15 dark:to-emerald-500/15"
        ></div>
      </div>

      <div class="mx-auto max-w-6xl px-4 sm:px-6">
        <!-- Hero Principal -->
        <div class="mx-auto max-w-3xl text-center">
          <div
            class="mb-4 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/80 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300"
          >
            <span class="h-2 w-2 animate-pulse rounded-full bg-emerald-500"></span>
            Moneda oficial en Bolivianos (Bs.) • Persistencia en Cookies • Simulación en vivo
          </div>

          <h1
            class="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl dark:text-white"
          >
            Optimiza tu Red Multi-Bodega con
            <span
              class="bg-gradient-to-r from-indigo-600 via-cyan-500 to-emerald-500 bg-clip-text text-transparent dark:from-indigo-400 dark:via-cyan-300 dark:to-emerald-300"
            >
              LogiFlow
            </span>
          </h1>

          <p class="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
            Plataforma integral de análisis de algoritmos para calcular la
            <strong>distribución óptima de mercadería</strong> desde múltiples almacenes hacia
            sucursales, <strong>asignar choferes</strong> minimizando costos en
            <strong>Bolivianos (Bs.)</strong> y <strong>ordenar despachos</strong> con comparativa
            de rendimiento en tiempo real.
          </p>

          <!-- Botones Principales -->
          <div class="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              (click)="state.navigateTo('dashboard', 'northwest')"
              class="group inline-flex items-center gap-2.5 rounded-xl bg-indigo-600 px-7 py-3.5 text-base font-bold text-white shadow-lg shadow-indigo-600/30 transition hover:-translate-y-0.5 hover:bg-indigo-500 focus:outline-none"
            >
              <span>Comenzar a Cotizar</span>
              <svg
                class="h-5 w-5 transition-transform group-hover:translate-x-1"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                stroke-width="2.2"
              >
                <path stroke-linecap="round" stroke-linejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </button>

            <button
              type="button"
              (click)="startBlankFromHome()"
              class="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <span>Nueva Cotización en Blanco</span>
            </button>

            <button
              type="button"
              (click)="state.openHelp()"
              class="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-5 py-3.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300"
            >
              <span>Guía Paso a Paso</span>
            </button>
          </div>
        </div>

        <!-- SECCIÓN DESTACADA: TU ACTIVIDAD GUARDADA (Lectura Automática de Cookies) -->
        <div
          class="mt-12 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7 dark:border-slate-800 dark:bg-slate-900"
        >
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div>
              <div class="flex items-center gap-2">
                <span
                  class="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-500/15 text-xs font-extrabold text-emerald-700 dark:text-emerald-300"
                >
                  ★
                </span>
                <h2 class="text-lg font-extrabold text-slate-900 sm:text-xl dark:text-white">
                  Tu Actividad Guardada
                </h2>
              </div>
              <p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Sincronizada automáticamente desde las cookies locales de tu navegador
              </p>
            </div>

            <div class="flex items-center gap-2">
              <button
                type="button"
                (click)="state.navigateTo('dashboard', 'quotes')"
                class="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                Panel de Cookies ({{ state.savedQuotes().length }})
              </button>
            </div>
          </div>

          @if (!state.hasAnySavedCookieActivity()) {
            <!-- Estado Vacío Amigable para Primera Visita sin Cookies -->
            <div
              class="mt-5 rounded-2xl border border-dashed border-indigo-300 bg-indigo-50/50 p-6 text-center dark:border-indigo-500/30 dark:bg-indigo-950/20"
            >
              <div
                class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-sm"
              >
                <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
              </div>
              <h3 class="mt-3 text-base font-extrabold text-slate-900 dark:text-white">
                ¡Bienvenido a LogiFlow! Aún no tienes cotizaciones guardadas en cookies
              </h3>
              <p class="mx-auto mt-1 max-w-xl text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Hemos precargado una flota base de <strong>{{ state.drivers().length }} choferes</strong> y
                un escenario de demostración en Bolivianos para que pruebes al instante, o inicies tu
                primera cotización desde cero y la guardes en tu navegador.
              </p>
              <div class="mt-4 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  (click)="state.navigateTo('dashboard', 'northwest')"
                  class="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-500"
                >
                  Crear mi primera cotización →
                </button>
                <button
                  type="button"
                  (click)="state.navigateTo('dashboard', 'hungarian')"
                  class="rounded-xl border border-cyan-300 bg-white px-4 py-2.5 text-xs font-bold text-cyan-800 transition hover:bg-cyan-50 dark:border-cyan-500/40 dark:bg-slate-800 dark:text-cyan-300"
                >
                  Revisar Flota Inicial ({{ state.drivers().length }} choferes)
                </button>
              </div>
            </div>
          } @else {
            <!-- Vista con Actividad Guardada: Cotizaciones + Choferes Registrados -->
            <div class="mt-5 grid gap-6 lg:grid-cols-12">
              <!-- Subpanel Izquierdo: Cotizaciones Guardadas (7/12) -->
              <div class="lg:col-span-7">
                <div class="mb-3 flex items-center justify-between">
                  <h3 class="text-sm font-extrabold text-slate-800 dark:text-slate-100">
                    Cotizaciones Guardadas ({{ state.savedQuotes().length }})
                  </h3>
                  <button
                    type="button"
                    (click)="state.navigateTo('dashboard', 'northwest')"
                    class="text-xs font-bold text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    + Nueva cotización
                  </button>
                </div>

                @if (state.savedQuotes().length === 0) {
                  <div
                    class="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center dark:border-slate-700 dark:bg-slate-800/40"
                  >
                    <p class="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Ya personalizaste tu flota, pero aún no guardaste ninguna cotización.
                    </p>
                    <button
                      type="button"
                      (click)="state.navigateTo('dashboard', 'northwest')"
                      class="mt-3 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500"
                    >
                      Ir al Dashboard y Guardar Cotización
                    </button>
                  </div>
                } @else {
                  <div class="grid max-h-72 gap-3 overflow-y-auto pr-1 sm:grid-cols-2">
                    @for (qt of state.savedQuotes(); track qt.id) {
                      <div
                        class="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/80 p-4 transition hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-800/60 dark:hover:border-indigo-500"
                      >
                        <div>
                          <div class="flex items-start justify-between gap-2">
                            <h4 class="line-clamp-1 text-sm font-extrabold text-slate-900 dark:text-white">
                              {{ qt.name }}
                            </h4>
                            <span
                              class="shrink-0 rounded-lg bg-emerald-500/15 px-2 py-0.5 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300"
                            >
                              {{ qt.totalCombinedCost | bsCurrency }}
                            </span>
                          </div>
                          <p class="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                            {{ (qt.updatedAt || qt.createdAt) | date: 'dd/MM/yyyy HH:mm' }}
                          </p>
                          <p class="mt-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                            {{ qt.warehouses.length }} almacenes × {{ qt.stores.length }} sucursales •
                            {{ qt.totalUnits }} u.
                          </p>
                        </div>

                        <div class="mt-3.5 flex items-center gap-2 border-t border-slate-200/80 pt-2.5 dark:border-slate-700/70">
                          <button
                            type="button"
                            (click)="state.loadQuote(qt)"
                            class="flex-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-indigo-500"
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
                    }
                  </div>
                }
              </div>

              <!-- Subpanel Derecho: Resumen de Choferes Registrados (5/12) -->
              <div
                class="flex flex-col justify-between rounded-2xl border border-cyan-200/80 bg-cyan-50/40 p-4 lg:col-span-5 dark:border-cyan-500/25 dark:bg-cyan-950/15"
              >
                <div>
                  <div class="flex items-center justify-between">
                    <h3 class="text-sm font-extrabold text-slate-900 dark:text-white">
                      Choferes Registrados ({{ state.drivers().length }})
                    </h3>
                    <span
                      class="rounded-full bg-cyan-500/15 px-2.5 py-0.5 text-[10px] font-bold text-cyan-800 dark:text-cyan-300"
                    >
                      Flota Activa
                    </span>
                  </div>
                  <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Conductores y vehículos disponibles para el Método Húngaro:
                  </p>

                  <div class="mt-3 space-y-2">
                    @for (drv of state.drivers().slice(0, 4); track drv.id) {
                      <div
                        class="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-xs shadow-2xs dark:bg-slate-900"
                      >
                        <div class="min-w-0">
                          <p class="truncate font-bold text-slate-800 dark:text-slate-100">
                            🚛 {{ drv.name }}
                          </p>
                          <p class="truncate text-[11px] text-slate-500 dark:text-slate-400">
                            {{ drv.vehiclePlate }}
                          </p>
                        </div>
                        <span class="shrink-0 font-mono text-[11px] font-bold text-cyan-700 dark:text-cyan-300">
                          {{ drv.costPerKm | bsCurrency }}/km
                        </span>
                      </div>
                    }
                    @if (state.drivers().length > 4) {
                      <p class="text-center text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        + {{ state.drivers().length - 4 }} chofer(es) adicional(es) registrado(s)
                      </p>
                    }
                  </div>
                </div>

                <button
                  type="button"
                  (click)="state.navigateTo('dashboard', 'hungarian')"
                  class="mt-4 w-full rounded-xl bg-cyan-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-cyan-500"
                >
                  Gestionar Choferes y Vehículos →
                </button>
              </div>
            </div>
          }
        </div>

        <!-- Resumen Visual de los 3 Módulos / Algoritmos -->
        <div class="mt-12">
          <div class="mb-6 text-center">
            <h2 class="text-xl font-bold text-slate-900 sm:text-2xl dark:text-white">
              Tres Motores Algorítmicos Integrados en Bolivianos (Bs.)
            </h2>
            <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Selecciona cualquier módulo para abrirlo directamente en el área de trabajo.
            </p>
          </div>

          <div class="grid gap-6 md:grid-cols-3">
            <!-- Módulo 1 -->
            <div
              (click)="state.navigateTo('dashboard', 'northwest')"
              class="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:-translate-y-1 hover:border-indigo-400 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500"
            >
              <div class="flex items-center justify-between">
                <div
                  class="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300"
                >
                  <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                    />
                  </svg>
                </div>
                <span
                  class="rounded-full bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  O(m + n)
                </span>
              </div>
              <h3 class="mt-4 text-lg font-bold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
                1. Método de la Esquina Noroeste
              </h3>
              <p class="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Calcula al instante la distribución entre Almacenes y Sucursales en Bs., con balanceo
                automático y <strong>Resolución Paso a Paso</strong> interactiva mostrando filas y
                columnas tachadas.
              </p>
            </div>

            <!-- Módulo 2 -->
            <div
              (click)="state.navigateTo('dashboard', 'hungarian')"
              class="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:-translate-y-1 hover:border-cyan-400 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900 dark:hover:border-cyan-500"
            >
              <div class="flex items-center justify-between">
                <div
                  class="flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-100 text-cyan-700 dark:bg-cyan-500/20 dark:text-cyan-300"
                >
                  <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z"
                    />
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1"
                    />
                  </svg>
                </div>
                <span
                  class="rounded-full bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  O(n³)
                </span>
              </div>
              <h3 class="mt-4 text-lg font-bold text-slate-900 group-hover:text-cyan-600 dark:text-white dark:group-hover:text-cyan-400">
                2. Método Húngaro (Choferes)
              </h3>
              <p class="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Asigna el camión óptimo a cada ruta activa minimizando el gasto en Bolivianos,
                mostrando la reducción por filas, reducción por columnas y asignación final.
              </p>
            </div>

            <!-- Módulo 3 -->
            <div
              (click)="state.navigateTo('dashboard', 'sorting')"
              class="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:-translate-y-1 hover:border-emerald-400 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-500"
            >
              <div class="flex items-center justify-between">
                <div
                  class="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                >
                  <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12"
                    />
                  </svg>
                </div>
                <span
                  class="rounded-full bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  5 Algoritmos
                </span>
              </div>
              <h3 class="mt-4 text-lg font-bold text-slate-900 group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-400">
                3. Despacho & Benchmark
              </h3>
              <p class="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Ordena despachos por prioridad, peso o monto en Bs. con Bubble, Selection, Insertion,
                Merge y Quick Sort midiendo milisegundos y comparaciones exactas.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class WelcomeComponent {
  readonly state = inject(LogisticsStateService);

  startBlankFromHome(): void {
    this.state.clearCurrentQuoteToBlank();
    this.state.navigateTo('dashboard', 'northwest');
  }
}
