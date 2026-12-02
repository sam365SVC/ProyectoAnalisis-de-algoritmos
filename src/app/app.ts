import { Component, inject } from '@angular/core';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { HelpModalComponent } from './components/help-modal/help-modal.component';
import { NavbarComponent } from './components/navbar/navbar.component';
import { WelcomeComponent } from './components/welcome/welcome.component';
import { LogisticsStateService } from './services/logistics-state.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [NavbarComponent, WelcomeComponent, DashboardComponent, HelpModalComponent],
  template: `
    <div class="flex min-h-screen flex-col">
      <app-navbar />

      <main class="flex-1">
        @if (state.currentView() === 'welcome') {
          <app-welcome />
        } @else {
          <app-dashboard />
        }
      </main>

      <!-- Pie de página compacto -->
      <footer
        class="mt-12 border-t border-slate-200 bg-white/70 py-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400"
      >
        <strong>LogiFlow</strong> — Dashboard de Logística y Distribución Multi-Bodega • Angular + Bun + Tailwind CSS
      </footer>

      <!-- Modal de Ayuda Paso a Paso -->
      <app-help-modal />

      <!-- Notificación flotante (Toast) -->
      @if (state.toast(); as notice) {
        <div class="fixed right-4 bottom-4 z-50 max-w-sm">
          <div
            [class]="
              notice.tone === 'warning'
                ? 'flex items-center gap-2.5 rounded-xl border border-amber-300 bg-amber-600 px-4 py-3 text-xs font-bold text-white shadow-lg'
                : notice.tone === 'info'
                  ? 'flex items-center gap-2.5 rounded-xl border border-indigo-400 bg-slate-900 px-4 py-3 text-xs font-bold text-white shadow-lg dark:bg-indigo-600'
                  : 'flex items-center gap-2.5 rounded-xl border border-emerald-400 bg-emerald-600 px-4 py-3 text-xs font-bold text-white shadow-lg'
            "
          >
            <span>✓</span>
            <span>{{ notice.message }}</span>
          </div>
        </div>
      }
    </div>
  `,
})
export class App {
  readonly state = inject(LogisticsStateService);
}
