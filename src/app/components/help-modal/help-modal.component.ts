import { Component, inject, signal } from '@angular/core';
import { LogisticsStateService } from '../../services/logistics-state.service';

interface HelpStep {
  number: number;
  title: string;
  badge: string;
  summary: string;
  tips: string[];
  targetTab: 'northwest' | 'hungarian' | 'sorting' | 'quotes';
}

@Component({
  selector: 'app-help-modal',
  standalone: true,
  template: `
    @if (state.isHelpOpen()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        (click)="state.closeHelp()"
      >
        <div
          class="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          (click)="$event.stopPropagation()"
        >
          <div
            class="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4 dark:border-slate-800 dark:bg-slate-900/80"
          >
            <div class="flex items-center gap-3">
              <div
                class="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-base font-extrabold text-white"
              >
                ?
              </div>
              <div>
                <h2 class="text-lg font-bold text-slate-900 dark:text-white">
                  Guía Interactiva Paso a Paso — LogiFlow (Bs.)
                </h2>
                <p class="text-xs text-slate-500 dark:text-slate-400">
                  Matrices paso a paso, asignación de choferes, radar logístico y guardado en cookies
                </p>
              </div>
            </div>

            <button
              type="button"
              (click)="state.closeHelp()"
              class="rounded-lg p-2 text-slate-400 transition hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div
            class="grid grid-cols-2 gap-2 border-b border-slate-200 bg-white px-6 py-3 sm:grid-cols-5 dark:border-slate-800 dark:bg-slate-900"
          >
            @for (step of steps; track step.number; let idx = $index) {
              <button
                type="button"
                (click)="activeStepIndex.set(idx)"
                [class]="
                  activeStepIndex() === idx
                    ? 'flex items-center gap-2 rounded-xl bg-indigo-600 px-3 py-2 text-left text-xs font-bold text-white shadow-xs'
                    : 'flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-left text-xs font-medium text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                "
              >
                <span
                  class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/20 text-[11px] font-extrabold"
                >
                  {{ step.number }}
                </span>
                <span class="truncate">{{ step.badge }}</span>
              </button>
            }
          </div>

          @let current = steps[activeStepIndex()];
          <div class="overflow-y-auto p-6">
            <span
              class="rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300"
            >
              Paso {{ current.number }} de {{ steps.length }} • {{ current.badge }}
            </span>

            <h3 class="mt-3 text-xl font-extrabold text-slate-900 dark:text-white">
              {{ current.title }}
            </h3>
            <p class="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {{ current.summary }}
            </p>

            <div class="mt-5 space-y-2.5">
              @for (tip of current.tips; track tip) {
                <div
                  class="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-200"
                >
                  <span
                    class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-700 dark:text-emerald-300"
                  >
                    ✓
                  </span>
                  <span>{{ tip }}</span>
                </div>
              }
            </div>
          </div>

          <div
            class="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4 dark:border-slate-800 dark:bg-slate-900/80"
          >
            <div class="flex items-center gap-2">
              <button
                type="button"
                [disabled]="activeStepIndex() === 0"
                (click)="prevStep()"
                class="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                ← Anterior
              </button>
              <button
                type="button"
                [disabled]="activeStepIndex() === steps.length - 1"
                (click)="nextStep()"
                class="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                Siguiente →
              </button>
            </div>

            <button
              type="button"
              (click)="goToModule(current.targetTab)"
              class="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-500"
            >
              Ir a esta sección en el Dashboard
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class HelpModalComponent {
  readonly state = inject(LogisticsStateService);
  readonly activeStepIndex = signal<number>(0);

  readonly steps: HelpStep[] = [
    {
      number: 1,
      badge: 'Noroeste y Pasos',
      title: 'Matriz de Distribución en Bs. y Resolución Paso a Paso',
      summary:
        'En "1. Distribución" ingresas Oferta, Demanda y costos unitarios en Bolivianos (Bs.). Debajo de la tabla cuentas con el explorador interactivo de Resolución Paso a Paso.',
      tips: [
        'Usa "Limpiar" en la barra superior si deseas empezar una matriz completamente en blanco, o "Cargar Ejemplo" para restaurar datos de muestra.',
        'Recorre cada iteración con "Anterior / Siguiente" para ver qué celda se evalúa, el cálculo min(Oferta, Demanda), el subtotal en Bs. y qué fila o columna queda tachada.',
        'Si Oferta ≠ Demanda, pulsa "Balancear Oferta = Demanda" para añadir el nodo ficticio con costo Bs. 0,00.',
      ],
      targetTab: 'northwest',
    },
    {
      number: 2,
      badge: 'Choferes (Húngaro)',
      title: 'Asignación Óptima y Reducción Húngara en Bs.',
      summary:
        'En "2. Choferes" registras tu flota con tarifas en Bs./km y resuelves el Problema de Asignación mediante Kuhn-Munkres.',
      tips: [
        'Edita cualquier celda de la matriz Chofer × Ruta en Bolivianos o restaura las tarifas automáticas por km.',
        'Consulta la sección "Resolución Paso a Paso — Método Húngaro" para inspeccionar la reducción por filas, reducción por columnas y la asignación óptima final.',
      ],
      targetTab: 'hungarian',
    },
    {
      number: 3,
      badge: 'Radar Visual',
      title: 'Cómo usar el Radar Logístico de Distribución',
      summary:
        'El simulador derecho muestra tarjetas enriquecidas con barras de progreso de stock despachado vs. demanda cubierta y camiones SVG orientados sobre curvas Bézier.',
      tips: [
        'Las etiquetas de ruta (unidades · Bs. · chofer) se ubican elevadas fuera de la vía para que ningún camión tape el texto; también puedes alternar a modo "Etiquetas: Hover".',
        'Haz clic o pasa el cursor sobre una ruta para resaltarla y atenuar el resto (opacity-25), o usa los botones de Zoom (- / +) y Velocidad.',
      ],
      targetTab: 'northwest',
    },
    {
      number: 4,
      badge: '5 Ordenamientos',
      title: 'Despacho y Benchmark Comparativo en Bolivianos',
      summary:
        'En "3. Ordenamientos" priorizas tus pedidos por urgencia, peso (kg) o monto comercial en Bs. usando 5 métodos clásicos.',
      tips: [
        'Compara Bubble, Selection, Insertion, Merge y Quick Sort ejecutándose sobre los mismos datos.',
        'Prueba los lotes de 120, 350 o 700 pedidos para visualizar la diferencia de milisegundos y comparaciones.',
      ],
      targetTab: 'sorting',
    },
    {
      number: 5,
      badge: 'Guardar Cookies',
      title: 'Guardar, Actualizar y Ver tu Actividad al Iniciar',
      summary:
        'Usa el botón verde "Guardar Cotización" visible siempre arriba en el Dashboard para almacenar o actualizar tus cotizaciones en cookies.',
      tips: [
        'En la Pantalla de Inicio ("Tu Actividad Guardada") verás automáticamente tus cotizaciones previas en Bs. y tus choferes registrados al abrir la web.',
        'Si los datos superan 4 KB, LogiFlow los divide automáticamente en cookies indexadas (logiflow_quotes_0, _1...).',
      ],
      targetTab: 'quotes',
    },
  ];

  prevStep(): void {
    this.activeStepIndex.update((i) => Math.max(0, i - 1));
  }

  nextStep(): void {
    this.activeStepIndex.update((i) => Math.min(this.steps.length - 1, i + 1));
  }

  goToModule(tab: 'northwest' | 'hungarian' | 'sorting' | 'quotes'): void {
    this.state.closeHelp();
    this.state.navigateTo('dashboard', tab);
  }
}
