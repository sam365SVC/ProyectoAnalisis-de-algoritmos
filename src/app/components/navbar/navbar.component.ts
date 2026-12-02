import { Component, inject } from '@angular/core';
import { LogisticsStateService } from '../../services/logistics-state.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  template: `
    <header
      class="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md transition-colors dark:border-slate-800 dark:bg-slate-900/90"
    >
      <div class="mx-auto flex max-w-[1600px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <!-- Brand / Logo -->
        <button
          type="button"
          (click)="state.navigateTo('welcome')"
          class="group flex items-center gap-3 text-left focus:outline-none"
        >
          <div
            class="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white shadow-md shadow-indigo-500/25 transition-transform group-hover:scale-105"
          >
            <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"
              />
            </svg>
          </div>
          <div>
            <div class="flex items-center gap-2">
              <span class="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                LogiFlow
              </span>
              <span
                class="hidden rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 sm:inline-block dark:bg-indigo-500/20 dark:text-indigo-300"
              >
                Multi-Bodega
              </span>
            </div>
            <p class="hidden text-xs text-slate-500 md:block dark:text-slate-400">
              Distribución, Asignación Húngara y Despacho Inteligente
            </p>
          </div>
        </button>

        <!-- Navigation Links -->
        <nav class="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            (click)="state.navigateTo('welcome')"
            [class]="
              state.currentView() === 'welcome'
                ? 'rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white shadow-sm sm:text-sm dark:bg-white dark:text-slate-900'
                : 'rounded-lg px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 sm:text-sm dark:text-slate-300 dark:hover:bg-slate-800'
            "
          >
            Inicio
          </button>

          <button
            type="button"
            (click)="state.navigateTo('dashboard')"
            [class]="
              state.currentView() === 'dashboard' && state.activeTab() !== 'quotes'
                ? 'rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-500/25 sm:text-sm'
                : 'rounded-lg px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 sm:text-sm dark:text-slate-300 dark:hover:bg-slate-800'
            "
          >
            Dashboard
          </button>

          <button
            type="button"
            (click)="state.navigateTo('dashboard', 'quotes')"
            [class]="
              state.currentView() === 'dashboard' && state.activeTab() === 'quotes'
                ? 'flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-sm sm:text-sm'
                : 'flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 sm:text-sm dark:text-slate-300 dark:hover:bg-slate-800'
            "
          >
            <span class="hidden sm:inline">Cotizaciones</span>
            <span class="sm:hidden">Guardadas</span>
            <span
              class="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-500/20 px-1.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-400/20 dark:text-emerald-300"
            >
              {{ state.savedQuotes().length }}
            </span>
          </button>

          <div class="mx-1 h-5 w-px bg-slate-200 dark:bg-slate-700"></div>

          <!-- Dark / Light Toggle -->
          <button
            type="button"
            (click)="state.toggleTheme()"
            title="Cambiar modo claro/oscuro"
            class="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700"
          >
            @if (state.isDarkMode()) {
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
                />
              </svg>
            } @else {
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
                />
              </svg>
            }
          </button>

          <!-- Botón de Ayuda Siempre Visible -->
          <button
            type="button"
            (click)="state.openHelp()"
            class="flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 shadow-xs transition hover:bg-indigo-100 sm:text-sm dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25"
          >
            <span
              class="flex h-4 w-4 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-extrabold text-white dark:bg-indigo-400 dark:text-slate-950"
            >
              ?
            </span>
            <span>Ayuda</span>
          </button>
        </nav>
      </div>
    </header>
  `,
})
export class NavbarComponent {
  readonly state = inject(LogisticsStateService);
}
