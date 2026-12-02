import {
  Component,
  DestroyRef,
  afterNextRender,
  computed,
  inject,
  signal,
} from '@angular/core';
import { BsCurrencyPipe } from '../../pipes/bs-currency.pipe';
import { LogisticsStateService } from '../../services/logistics-state.service';

interface Point2D {
  x: number;
  y: number;
}

interface EnrichedNode {
  id: string;
  indexLabel: string;
  name: string;
  totalAmount: number;
  coveredAmount: number;
  percent: number;
  statusLabel: string;
  statusTone: 'active' | 'done' | 'dummy' | 'idle';
  isDummy: boolean;
  y: number;
}

interface EnrichedRoute {
  id: string;
  warehouseName: string;
  storeName: string;
  units: number;
  transportCostBs: number;
  driverCostBs: number;
  combinedRouteCostBs: number;
  driverName: string;
  driverShort: string;
  vehiclePlate: string;
  isDummy: boolean;
  color: string;
  strokeWidth: number;
  pathD: string;
  anchorPos: Point2D;
  badgePos: Point2D;
  badgeWidth: number;
  badgeText: string;
  truckPos: Point2D;
  truckAngle: number;
}

@Component({
  selector: 'app-route-simulator',
  standalone: true,
  imports: [BsCurrencyPipe],
  template: `
    @let nw = state.northwestResult();
    @let focusedId = state.highlightedRouteId();

    <div
      class="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <!-- Barra Superior con Métricas en Vivo -->
      <div
        class="border-b border-slate-200 bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 px-4 py-3.5 text-white dark:border-slate-800"
      >
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2.5">
            <div
              class="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/25 ring-1 ring-indigo-400/40"
            >
              <svg class="h-4 w-4 text-cyan-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
                />
              </svg>
            </div>
            <div>
              <div class="flex items-center gap-2">
                <h2 class="text-sm font-extrabold tracking-tight">Radar Logístico de Distribución</h2>
                @if (realRouteCount() === 0) {
                  <span
                    class="inline-flex items-center gap-1 rounded-full bg-slate-700 px-2 py-0.5 text-[10px] font-bold text-slate-300"
                  >
                    <span class="h-1.5 w-1.5 rounded-full bg-slate-400"></span>
                    En espera
                  </span>
                } @else if (isPlaying()) {
                  <span
                    class="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300 ring-1 ring-emerald-400/30"
                  >
                    <span class="h-1.5 w-1.5 animate-ping rounded-full bg-emerald-400"></span>
                    Flujo activo
                  </span>
                } @else {
                  <span
                    class="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300"
                  >
                    <span class="h-1.5 w-1.5 rounded-full bg-amber-400"></span>
                    Pausado
                  </span>
                }
              </div>
              <p class="text-[11px] text-slate-300/80">
                Haz clic o pasa el cursor sobre cualquier ruta para aislar su recorrido
              </p>
            </div>
          </div>

          <!-- Píldoras de Métricas en Vivo -->
          <div class="flex flex-wrap items-center gap-2 text-xs">
            <div class="rounded-lg bg-white/10 px-2.5 py-1 backdrop-blur-xs">
              <span class="text-[10px] text-slate-300">En tránsito: </span>
              <strong class="font-extrabold text-cyan-300">{{ nw.totalAllocatedUnits }} u.</strong>
            </div>
            <div class="rounded-lg bg-white/10 px-2.5 py-1 backdrop-blur-xs">
              <span class="text-[10px] text-slate-300">Rutas: </span>
              <strong class="font-extrabold text-indigo-300">{{ realRouteCount() }}</strong>
            </div>
            <div class="rounded-lg bg-white/10 px-2.5 py-1 backdrop-blur-xs">
              <span class="text-[10px] text-slate-300">Ciclo: </span>
              <strong class="font-extrabold text-emerald-300">{{ progressPercent() }}%</strong>
            </div>
          </div>
        </div>

        <!-- Barra de Progreso Global del Envío -->
        <div class="mt-2.5 flex items-center gap-2.5">
          <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-700/80">
            <div
              class="h-full rounded-full bg-gradient-to-r from-indigo-400 via-cyan-400 to-emerald-400"
              [style.width.%]="progressPercent()"
            ></div>
          </div>
          <span class="text-[10px] font-semibold text-slate-300">{{ statusStageLabel() }}</span>
        </div>
      </div>

      <!-- Barra de Controles: Reproducción, Velocidad, Etiquetas y Zoom -->
      <div
        class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-900/90"
      >
        <div class="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            (click)="togglePlay()"
            [class]="
              isPlaying()
                ? 'inline-flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1.5 text-[11px] font-bold text-white shadow-2xs transition hover:bg-amber-400'
                : 'inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white shadow-2xs transition hover:bg-emerald-500'
            "
          >
            <span>{{ isPlaying() ? '⏸ Pausar' : '▶ Reproducir' }}</span>
          </button>

          <button
            type="button"
            (click)="cycleSpeed()"
            title="Velocidad de los camiones"
            class="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            Vel: {{ speedMultiplier() }}x
          </button>

          <button
            type="button"
            (click)="toggleLabelMode()"
            title="Alternar visibilidad de etiquetas sobre el mapa"
            [class]="
              labelMode() === 'all'
                ? 'rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300'
                : 'rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            "
          >
            {{ labelMode() === 'all' ? 'Etiquetas: Fijas' : 'Etiquetas: Hover' }}
          </button>

          @if (state.pinnedRouteId()) {
            <button
              type="button"
              (click)="state.pinnedRouteId.set(null)"
              class="rounded-lg bg-indigo-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-indigo-500"
            >
              Ver todas ✕
            </button>
          }
        </div>

        <!-- Controles de Zoom -->
        <div class="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-800">
          <button
            type="button"
            (click)="adjustZoom(-15)"
            title="Alejar mapa"
            class="rounded px-2 py-1 text-xs font-extrabold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            −
          </button>
          <button
            type="button"
            (click)="zoomPercent.set(100)"
            title="Restablecer zoom al 100%"
            class="px-1.5 font-mono text-[11px] font-bold text-slate-700 dark:text-slate-200"
          >
            {{ zoomPercent() }}%
          </button>
          <button
            type="button"
            (click)="adjustZoom(15)"
            title="Acercar mapa"
            class="rounded px-2 py-1 text-xs font-extrabold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            +
          </button>
        </div>
      </div>

      <!-- Contenedor con Cuadrícula Tipo Plano Logístico / Radar -->
      <div
        class="relative overflow-auto bg-slate-50/90 bg-[linear-gradient(to_right,#cbd5e155_1px,transparent_1px),linear-gradient(to_bottom,#cbd5e155_1px,transparent_1px)] bg-[size:24px_24px] p-3 dark:bg-slate-950 dark:bg-[linear-gradient(to_right,#1e293b88_1px,transparent_1px),linear-gradient(to_bottom,#1e293b88_1px,transparent_1px)]"
      >
        <div
          class="mx-auto origin-top-left transition-all duration-150"
          [style.width.%]="zoomPercent()"
          [style.min-width.px]="zoomPercent() > 100 ? 680 : 0"
        >
          <svg
            [attr.viewBox]="'0 0 1060 ' + svgHeight()"
            class="w-full select-none overflow-visible"
          >
            <defs>
              <filter id="vehicleShadow" x="-30%" y="-30%" width="160%" height="160%">
                <feDropShadow dx="0" dy="3" stdDeviation="3" flood-opacity="0.32" />
              </filter>
              <filter id="routeGlow" x="-15%" y="-15%" width="130%" height="130%">
                <feGaussianBlur stdDeviation="3.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <!-- Encabezados Superiores de Zona -->
            <g>
              <rect
                x="16"
                y="10"
                width="268"
                height="28"
                rx="8"
                class="fill-indigo-600/10 stroke-indigo-500/25 dark:fill-indigo-500/15"
                stroke-width="1"
              />
              <text
                x="150"
                y="28"
                text-anchor="middle"
                class="fill-indigo-700 text-[11px] font-extrabold tracking-wider uppercase dark:fill-indigo-300"
              >
                Zona de Despacho • Almacenes ({{ warehouseNodes().length }})
              </text>

              <rect
                x="776"
                y="10"
                width="268"
                height="28"
                rx="8"
                class="fill-cyan-600/10 stroke-cyan-500/25 dark:fill-cyan-500/15"
                stroke-width="1"
              />
              <text
                x="910"
                y="28"
                text-anchor="middle"
                class="fill-cyan-800 text-[11px] font-extrabold tracking-wider uppercase dark:fill-cyan-300"
              >
                Zona de Recepción • Sucursales ({{ storeNodes().length }})
              </text>
            </g>

            <!-- Red Base Tenue (Rutas sin unidades asignadas) -->
            @for (line of inactivePaths(); track line.key) {
              <path
                [attr.d]="line.d"
                fill="none"
                stroke="currentColor"
                stroke-width="1.1"
                stroke-dasharray="4 7"
                class="text-slate-300/60 dark:text-slate-800"
              />
            }

            <!-- CAPA 1: Curvas Bézier Activas y Flujo Direccional Animado -->
            @for (route of visualRoutes(); track route.id) {
              @let isDimmed = focusedId !== null && focusedId !== route.id;
              @let isFocused = focusedId === route.id;

              <g
                class="cursor-pointer transition-opacity duration-200"
                [class.opacity-25]="isDimmed"
                (mouseenter)="state.setHoverRoute(route.id)"
                (mouseleave)="state.setHoverRoute(null)"
                (click)="state.togglePinRoute(route.id)"
              >
                <!-- Halo exterior suave cuando está resaltada -->
                @if (isFocused) {
                  <path
                    [attr.d]="route.pathD"
                    fill="none"
                    [attr.stroke]="route.color"
                    [attr.stroke-width]="route.strokeWidth + 8"
                    stroke-linecap="round"
                    opacity="0.22"
                  />
                }

                <!-- Área invisible ancha para facilitar clic y hover -->
                <path
                  [attr.d]="route.pathD"
                  fill="none"
                  stroke="transparent"
                  stroke-width="18"
                />

                <!-- Curva principal con grosor proporcional a la carga -->
                <path
                  [attr.d]="route.pathD"
                  fill="none"
                  [attr.stroke]="route.color"
                  [attr.stroke-width]="isFocused ? route.strokeWidth + 2 : route.strokeWidth"
                  [attr.stroke-dasharray]="route.isDummy ? '7 6' : null"
                  stroke-linecap="round"
                  [attr.opacity]="route.isDummy ? 0.5 : 0.88"
                />

                <!-- Línea punteada luminosa de flujo direccional -->
                @if (!route.isDummy) {
                  <path
                    [attr.d]="route.pathD"
                    fill="none"
                    stroke="#ffffff"
                    [attr.stroke-width]="Math.max(1.4, route.strokeWidth * 0.36)"
                    stroke-dasharray="6 16"
                    [attr.stroke-dashoffset]="flowDashOffset()"
                    stroke-linecap="round"
                    opacity="0.78"
                  />
                }
              </g>
            }

            <!-- CAPA 2: Vehículos / Tractocamiones Estilizados Orientados según Tangente -->
            @for (route of visualRoutes(); track route.id) {
              @if (!route.isDummy) {
                @let isDimmed = focusedId !== null && focusedId !== route.id;
                @let isFocused = focusedId === route.id;

                <g
                  class="cursor-pointer transition-opacity duration-200"
                  [class.opacity-25]="isDimmed"
                  (mouseenter)="state.setHoverRoute(route.id)"
                  (mouseleave)="state.setHoverRoute(null)"
                  (click)="state.togglePinRoute(route.id)"
                  [attr.transform]="
                    'translate(' +
                    route.truckPos.x +
                    ',' +
                    route.truckPos.y +
                    ') rotate(' +
                    route.truckAngle +
                    ')'
                  "
                  filter="url(#vehicleShadow)"
                >
                  <!-- Haz de luces delanteras -->
                  <polygon
                    points="18,-4 32,-11 32,11 18,4"
                    fill="#fde047"
                    opacity="0.22"
                  />

                  <!-- Ruedas del remolque y tracto -->
                  <rect x="-19" y="-10.5" width="6" height="2.5" rx="1" fill="#0f172a" />
                  <rect x="-11" y="-10.5" width="6" height="2.5" rx="1" fill="#0f172a" />
                  <rect x="8" y="-10" width="6" height="2.5" rx="1" fill="#0f172a" />
                  <rect x="-19" y="8" width="6" height="2.5" rx="1" fill="#0f172a" />
                  <rect x="-11" y="8" width="6" height="2.5" rx="1" fill="#0f172a" />
                  <rect x="8" y="7.5" width="6" height="2.5" rx="1" fill="#0f172a" />

                  <!-- Chasis de acople -->
                  <rect x="1" y="-3" width="6" height="6" fill="#334155" />

                  <!-- Contenedor / Remolque con nervaduras -->
                  <rect
                    x="-22"
                    y="-8.5"
                    width="25"
                    height="17"
                    rx="3"
                    [attr.fill]="route.color"
                    stroke="#ffffff"
                    stroke-width="1.2"
                  />
                  <line x1="-15" y1="-6.5" x2="-15" y2="6.5" stroke="#ffffff" stroke-opacity="0.35" stroke-width="1" />
                  <line x1="-8" y1="-6.5" x2="-8" y2="6.5" stroke="#ffffff" stroke-opacity="0.35" stroke-width="1" />

                  <!-- Cabina aerodinámica -->
                  <path
                    d="M 5 -7.5 L 14 -7.5 Q 19 -7.5 20 -3.5 L 20 3.5 Q 19 7.5 14 7.5 L 5 7.5 Z"
                    fill="#f8fafc"
                    stroke="#1e293b"
                    stroke-width="1.2"
                  />
                  <!-- Parabrisas panorámico -->
                  <path
                    d="M 10 -5.5 L 15.5 -4.5 L 16.8 0 L 15.5 4.5 L 10 5.5 Z"
                    fill="#0ea5e9"
                  />
                  <!-- Espejos laterales -->
                  <line x1="13" y1="-7.5" x2="15" y2="-10.5" stroke="#475569" stroke-width="1.3" />
                  <line x1="13" y1="7.5" x2="15" y2="10.5" stroke="#475569" stroke-width="1.3" />

                  @if (isFocused) {
                    <circle cx="0" cy="0" r="25" fill="none" [attr.stroke]="route.color" stroke-width="1.5" stroke-dasharray="3 3" />
                  }
                </g>
              }
            }

            <!-- CAPA 3 (SUPERIOR): Badges de Ruta Desacoplados de la Vía (Sin Superposición con Camiones) -->
            @for (route of visualRoutes(); track route.id) {
              @if (!route.isDummy) {
                @let isFocused = focusedId === route.id;
                @let isDimmed = focusedId !== null && !isFocused;
                @let shouldRenderBadge = labelMode() === 'all' || isFocused;

                @if (shouldRenderBadge) {
                  <g
                    class="cursor-pointer transition-opacity duration-200"
                    [class.opacity-25]="isDimmed"
                    (mouseenter)="state.setHoverRoute(route.id)"
                    (mouseleave)="state.setHoverRoute(null)"
                    (click)="state.togglePinRoute(route.id)"
                  >
                    <!-- Pin conector sutil desde el badge elevado hacia el punto exacto de la curva -->
                    <line
                      [attr.x1]="route.badgePos.x"
                      [attr.y1]="route.badgePos.y + 12"
                      [attr.x2]="route.anchorPos.x"
                      [attr.y2]="route.anchorPos.y"
                      [attr.stroke]="route.color"
                      stroke-width="1.2"
                      stroke-dasharray="2 2"
                      opacity="0.7"
                    />
                    <circle
                      [attr.cx]="route.anchorPos.x"
                      [attr.cy]="route.anchorPos.y"
                      r="3"
                      [attr.fill]="route.color"
                    />

                    <!-- Etiqueta tipo píldora elevada -->
                    <g
                      [attr.transform]="
                        'translate(' + route.badgePos.x + ',' + route.badgePos.y + ')'
                      "
                    >
                      <rect
                        [attr.x]="-route.badgeWidth / 2"
                        y="-12"
                        [attr.width]="route.badgeWidth"
                        height="24"
                        rx="12"
                        [attr.stroke]="route.color"
                        [attr.stroke-width]="isFocused ? 2 : 1.2"
                        class="fill-white/95 shadow-sm dark:fill-slate-900/95"
                      />
                      <circle
                        [attr.cx]="-route.badgeWidth / 2 + 11"
                        cy="0"
                        r="4"
                        [attr.fill]="route.color"
                      />
                      <text
                        x="5"
                        y="3.5"
                        text-anchor="middle"
                        class="fill-slate-800 text-[10.5px] font-extrabold dark:fill-slate-100"
                      >
                        {{ route.badgeText }}
                      </text>
                    </g>
                  </g>
                }
              }
            }

            <!-- CAPA 4: Tarjetas Enriquecidas de Almacenes (Izquierda) -->
            @for (wh of warehouseNodes(); track wh.id) {
              <g>
                <!-- Puerto conector derecho -->
                <circle
                  cx="284"
                  [attr.cy]="wh.y"
                  r="6"
                  [attr.class]="
                    wh.isDummy
                      ? 'fill-amber-500 stroke-white dark:stroke-slate-900'
                      : 'fill-indigo-600 stroke-white dark:fill-indigo-400 dark:stroke-slate-900'
                  "
                  stroke-width="2"
                />

                <foreignObject x="16" [attr.y]="wh.y - 46" width="268" height="92">
                  <div
                    xmlns="http://www.w3.org/1999/xhtml"
                    [title]="wh.name + ' • Oferta: ' + wh.totalAmount + ' u.'"
                    [class]="
                      wh.isDummy
                        ? 'flex h-full w-full flex-col justify-between overflow-hidden rounded-xl border border-amber-400/80 bg-amber-50/95 shadow-xs dark:bg-slate-900/95'
                        : 'flex h-full w-full flex-col justify-between overflow-hidden rounded-xl border border-slate-200/90 bg-white/95 shadow-xs dark:border-slate-700 dark:bg-slate-900/95'
                    "
                  >
                    <!-- Cabecera de Color con Ícono Vectorial Industrial y Estado -->
                    <div
                      [class]="
                        wh.isDummy
                          ? 'flex items-center justify-between bg-gradient-to-r from-amber-600 to-amber-500 px-2.5 py-1 text-white'
                          : 'flex items-center justify-between bg-gradient-to-r from-indigo-600 to-indigo-500 px-2.5 py-1 text-white'
                      "
                    >
                      <div class="flex items-center gap-1.5">
                        <!-- SVG Edificio de Bodega con Techo Industrial -->
                        <svg class="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M3 21V8l6 4V8l6 4V6l6 4v11H3z" />
                          <path stroke-linecap="round" stroke-linejoin="round" d="M9 21v-5h6v5" />
                        </svg>
                        <span class="text-[10px] font-extrabold tracking-wide uppercase">
                          {{ wh.indexLabel }}
                        </span>
                      </div>
                      <span class="rounded-full bg-white/20 px-2 py-0.5 text-[9.5px] font-bold">
                        {{ wh.statusLabel }}
                      </span>
                    </div>

                    <!-- Nombre Completo y Barra de Stock Despachado vs Total -->
                    <div class="px-2.5 py-1.5">
                      <p class="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                        {{ wh.name }}
                      </p>
                      <div class="mt-1 flex items-center justify-between text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                        <span>Despachado: {{ wh.coveredAmount }} / {{ wh.totalAmount }} u.</span>
                        <span class="font-bold text-indigo-600 dark:text-indigo-400">{{ wh.percent }}%</span>
                      </div>
                      <div class="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                        <div
                          [class]="
                            wh.isDummy
                              ? 'h-full rounded-full bg-amber-500'
                              : 'h-full rounded-full bg-indigo-600 dark:bg-indigo-400'
                          "
                          [style.width.%]="wh.percent"
                        ></div>
                      </div>
                    </div>
                  </div>
                </foreignObject>
              </g>
            }

            <!-- CAPA 5: Tarjetas Enriquecidas de Sucursales / Tiendas (Derecha) -->
            @for (st of storeNodes(); track st.id) {
              <g>
                <!-- Puerto conector izquierdo -->
                <circle
                  cx="776"
                  [attr.cy]="st.y"
                  r="6"
                  [attr.class]="
                    st.isDummy
                      ? 'fill-amber-500 stroke-white dark:stroke-slate-900'
                      : 'fill-cyan-600 stroke-white dark:fill-cyan-400 dark:stroke-slate-900'
                  "
                  stroke-width="2"
                />

                <foreignObject x="776" [attr.y]="st.y - 46" width="268" height="92">
                  <div
                    xmlns="http://www.w3.org/1999/xhtml"
                    [title]="st.name + ' • Demanda: ' + st.totalAmount + ' u.'"
                    [class]="
                      st.isDummy
                        ? 'flex h-full w-full flex-col justify-between overflow-hidden rounded-xl border border-amber-400/80 bg-amber-50/95 shadow-xs dark:bg-slate-900/95'
                        : 'flex h-full w-full flex-col justify-between overflow-hidden rounded-xl border border-slate-200/90 bg-white/95 shadow-xs dark:border-slate-700 dark:bg-slate-900/95'
                    "
                  >
                    <!-- Cabecera de Color con Ícono Vectorial de Escaparate Comercial -->
                    <div
                      [class]="
                        st.isDummy
                          ? 'flex items-center justify-between bg-gradient-to-r from-amber-600 to-amber-500 px-2.5 py-1 text-white'
                          : 'flex items-center justify-between bg-gradient-to-r from-cyan-600 to-teal-500 px-2.5 py-1 text-white'
                      "
                    >
                      <div class="flex items-center gap-1.5">
                        <!-- SVG Escaparate de Tienda -->
                        <svg class="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M3 9l1.5-5h15L21 9M3 9c0 1.657 1.343 3 3 3s3-1.343 3-3c0 1.657 1.343 3 3 3s3-1.343 3-3c0 1.657 1.343 3 3 3s3-1.343 3-3M5 12v9h14v-9" />
                          <path stroke-linecap="round" stroke-linejoin="round" d="M10 21v-5h4v5" />
                        </svg>
                        <span class="text-[10px] font-extrabold tracking-wide uppercase">
                          {{ st.indexLabel }}
                        </span>
                      </div>
                      <span class="rounded-full bg-white/20 px-2 py-0.5 text-[9.5px] font-bold">
                        {{ st.statusLabel }}
                      </span>
                    </div>

                    <!-- Nombre Completo y Barra de Demanda Cubierta vs Total -->
                    <div class="px-2.5 py-1.5">
                      <p class="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                        {{ st.name }}
                      </p>
                      <div class="mt-1 flex items-center justify-between text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                        <span>Cubierto: {{ st.coveredAmount }} / {{ st.totalAmount }} u.</span>
                        <span class="font-bold text-cyan-700 dark:text-cyan-400">{{ st.percent }}%</span>
                      </div>
                      <div class="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                        <div
                          [class]="
                            st.isDummy
                              ? 'h-full rounded-full bg-amber-500'
                              : 'h-full rounded-full bg-cyan-600 dark:bg-cyan-400'
                          "
                          [style.width.%]="st.percent"
                        ></div>
                      </div>
                    </div>
                  </div>
                </foreignObject>
              </g>
            }
          </svg>
        </div>
      </div>

      <!-- Manifiesto Interactivo de Rutas en Bolivianos (Bs.) -->
      <div class="border-t border-slate-200 px-4 py-3 dark:border-slate-800">
        <div class="mb-2 flex items-center justify-between">
          <p class="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
            Manifiesto de Rutas Activas (Clic para fijar ruta)
          </p>
          <span class="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
            Total: {{ state.totalCombinedCost() | bsCurrency }}
          </span>
        </div>

        @if (visualRoutes().length === 0) {
          <p class="rounded-xl bg-slate-50 px-3 py-3 text-center text-xs text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
            Ingresa cantidades mayores a cero en Oferta y Demanda para activar las rutas y camiones.
          </p>
        } @else {
          <div class="max-h-52 space-y-1.5 overflow-y-auto pr-1">
            @for (r of visualRoutes(); track r.id) {
              @let isActive = focusedId === r.id;
              <div
                (mouseenter)="state.setHoverRoute(r.id)"
                (mouseleave)="state.setHoverRoute(null)"
                (click)="state.togglePinRoute(r.id)"
                [class]="
                  isActive
                    ? 'flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-indigo-400 bg-indigo-50/80 px-3 py-2 text-xs shadow-2xs dark:border-indigo-500 dark:bg-indigo-500/15'
                    : 'flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-800/50 dark:hover:border-slate-700'
                "
              >
                <div class="flex min-w-0 items-center gap-2">
                  <span
                    class="h-2.5 w-2.5 shrink-0 rounded-full"
                    [style.background-color]="r.color"
                  ></span>
                  <div class="min-w-0">
                    <p class="truncate font-bold text-slate-800 dark:text-slate-100">
                      {{ r.warehouseName }} → {{ r.storeName }}
                    </p>
                    @if (!r.isDummy) {
                      <p class="truncate text-[11px] text-cyan-700 dark:text-cyan-300">
                        🚛 {{ r.driverName }}
                        @if (r.vehiclePlate && r.vehiclePlate !== 'N/A') {
                          <span class="text-slate-400"> • {{ r.vehiclePlate }}</span>
                        }
                      </p>
                    } @else {
                      <p class="text-[11px] text-amber-600 dark:text-amber-400">
                        Nodo de balanceo ficticio (Bs. 0,00)
                      </p>
                    }
                  </div>
                </div>

                <div class="shrink-0 text-right font-mono text-[11px]">
                  <span class="block font-extrabold text-slate-800 dark:text-slate-100">
                    {{ r.units }} u.
                  </span>
                  @if (!r.isDummy) {
                    <span class="font-bold text-emerald-700 dark:text-emerald-300">
                      {{ r.combinedRouteCostBs | bsCurrency }}
                    </span>
                  }
                </div>
              </div>
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class RouteSimulatorComponent {
  protected readonly Math = Math;
  readonly state = inject(LogisticsStateService);
  private readonly destroyRef = inject(DestroyRef);

  readonly isPlaying = signal<boolean>(true);
  readonly speedMultiplier = signal<number>(1);
  readonly zoomPercent = signal<number>(100);
  readonly labelMode = signal<'all' | 'hover'>('all');
  readonly animPhase = signal<number>(0);

  private readonly palette = [
    '#4f46e5', // indigo-600
    '#0891b2', // cyan-600
    '#059669', // emerald-600
    '#d97706', // amber-600
    '#db2777', // pink-600
    '#7c3aed', // violet-600
    '#2563eb', // blue-600
  ];

  readonly svgHeight = computed(() => {
    const nw = this.state.northwestResult();
    const maxNodes = Math.max(nw.warehouses.length, nw.stores.length, 2);
    return Math.max(360, maxNodes * 116 + 70);
  });

  readonly flowDashOffset = computed(() => -Math.round(this.animPhase() * 132 * 10) / 10);

  readonly warehouseNodes = computed<EnrichedNode[]>(() => {
    const nw = this.state.northwestResult();
    const h = this.svgHeight();

    return nw.warehouses.map((w, idx) => {
      const dispatched = w.isDummy
        ? nw.allocations[idx]?.reduce((acc, v) => acc + v, 0) ?? 0
        : nw.dispatchedByWarehouse[idx] ?? 0;
      const pct =
        w.supply > 0 ? Math.min(100, Math.round((dispatched / w.supply) * 100)) : 0;

      let statusLabel = 'En espera';
      let statusTone: EnrichedNode['statusTone'] = 'idle';
      if (w.isDummy) {
        statusLabel = 'Ficticio';
        statusTone = 'dummy';
      } else if (w.supply > 0 && dispatched >= w.supply) {
        statusLabel = 'Completado';
        statusTone = 'done';
      } else if (dispatched > 0) {
        statusLabel = 'Despachando';
        statusTone = 'active';
      }

      return {
        id: w.id,
        indexLabel: w.isDummy ? 'Ajuste Oferta' : `Almacén #${idx + 1}`,
        name: w.name,
        totalAmount: w.supply,
        coveredAmount: dispatched,
        percent: pct,
        statusLabel,
        statusTone,
        isDummy: Boolean(w.isDummy),
        y: this.computeNodeY(idx, nw.warehouses.length, h),
      };
    });
  });

  readonly storeNodes = computed<EnrichedNode[]>(() => {
    const nw = this.state.northwestResult();
    const h = this.svgHeight();

    return nw.stores.map((s, idx) => {
      const received = s.isDummy
        ? nw.warehouses.reduce((acc, _, rIdx) => acc + (nw.allocations[rIdx]?.[idx] ?? 0), 0)
        : nw.receivedByStore[idx] ?? 0;
      const pct =
        s.demand > 0 ? Math.min(100, Math.round((received / s.demand) * 100)) : 0;

      let statusLabel = 'Pendiente';
      let statusTone: EnrichedNode['statusTone'] = 'idle';
      if (s.isDummy) {
        statusLabel = 'Ficticio';
        statusTone = 'dummy';
      } else if (s.demand > 0 && received >= s.demand) {
        statusLabel = 'Completado';
        statusTone = 'done';
      } else if (received > 0) {
        statusLabel = 'Despachando';
        statusTone = 'active';
      }

      return {
        id: s.id,
        indexLabel: s.isDummy ? 'Ajuste Demanda' : `Sucursal #${idx + 1}`,
        name: s.name,
        totalAmount: s.demand,
        coveredAmount: received,
        percent: pct,
        statusLabel,
        statusTone,
        isDummy: Boolean(s.isDummy),
        y: this.computeNodeY(idx, nw.stores.length, h),
      };
    });
  });

  readonly inactivePaths = computed(() => {
    const nw = this.state.northwestResult();
    const wNodes = this.warehouseNodes();
    const sNodes = this.storeNodes();
    const lines: { key: string; d: string }[] = [];

    for (let i = 0; i < wNodes.length; i++) {
      for (let j = 0; j < sNodes.length; j++) {
        if ((nw.allocations[i]?.[j] ?? 0) === 0) {
          const p0 = { x: 284, y: wNodes[i].y };
          const p3 = { x: 776, y: sNodes[j].y };
          lines.push({
            key: `${wNodes[i].id}-${sNodes[j].id}`,
            d: this.buildBezierPath(p0, p3),
          });
        }
      }
    }
    return lines;
  });

  readonly visualRoutes = computed<EnrichedRoute[]>(() => {
    const nw = this.state.northwestResult();
    const hg = this.state.hungarianResult();
    const wNodes = this.warehouseNodes();
    const sNodes = this.storeNodes();
    const phase = this.animPhase();

    const maxUnits = Math.max(1, ...nw.activeRoutes.map((r) => r.units));

    // Construcción inicial con anclas escalonadas y desplazamiento vertical fuera de la vía
    const occupiedBadgePoints: Point2D[] = [];

    return nw.activeRoutes.map((route, idx) => {
      const startY = wNodes[route.warehouseIndex]?.y ?? 100;
      const endY = sNodes[route.storeIndex]?.y ?? 100;

      const p0: Point2D = { x: 284, y: startY };
      const p1: Point2D = { x: 452, y: startY };
      const p2: Point2D = { x: 608, y: endY };
      const p3: Point2D = { x: 776, y: endY };

      const assigned = hg.assignments.find((a) => a.routeId === route.id);
      const driverName = assigned ? assigned.driverName : 'Sin chofer';
      const driverShort =
        assigned && !assigned.isUnassigned
          ? this.shortenDriverName(assigned.driverName)
          : 'Sin chofer';

      const driverCostBs = assigned?.assignedCost ?? 0;
      const combinedCost = Math.round((route.totalCost + driverCostBs) * 100) / 100;

      // Posición y orientación del camión en la curva
      const tTruck = (phase + idx * 0.19) % 1;
      const truckPos = this.evalCubicBezier(p0, p1, p2, p3, tTruck);
      const truckAngle = this.evalCubicBezierAngle(p0, p1, p2, p3, tTruck);

      // Ancla en la curva escalonada en 3 columnas centrales y elevada fuera del paso del camión
      const tAnchor = 0.28 + (idx % 3) * 0.22;
      const anchorPos = this.evalCubicBezier(p0, p1, p2, p3, tAnchor);
      let candidateY = Math.max(52, anchorPos.y - 28);
      const candidateX = anchorPos.x;

      // Evitar colisión vertical entre etiquetas cercanas
      for (let pass = 0; pass < 6; pass++) {
        const collision = occupiedBadgePoints.find(
          (pt) => Math.abs(pt.x - candidateX) < 155 && Math.abs(pt.y - candidateY) < 28,
        );
        if (!collision) break;
        candidateY = collision.y + 30;
      }
      const badgePos: Point2D = { x: candidateX, y: candidateY };
      if (!route.isDummy) {
        occupiedBadgePoints.push(badgePos);
      }

      const formattedBs = Math.round(combinedCost)
        .toString()
        .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
      const badgeText = `${route.units} u. · Bs. ${formattedBs} · ${driverShort}`;
      const badgeWidth = Math.max(158, badgeText.length * 6.2 + 28);

      const strokeWidth = route.isDummy
        ? 2
        : Math.round((2.8 + (route.units / maxUnits) * 4.2) * 10) / 10;

      return {
        id: route.id,
        warehouseName: route.warehouseName,
        storeName: route.storeName,
        units: route.units,
        transportCostBs: route.totalCost,
        driverCostBs,
        combinedRouteCostBs: combinedCost,
        driverName,
        driverShort,
        vehiclePlate: assigned?.vehiclePlate ?? '',
        isDummy: route.isDummy,
        color: route.isDummy ? '#f59e0b' : this.palette[idx % this.palette.length],
        strokeWidth,
        pathD: this.buildBezierPath(p0, p3),
        anchorPos,
        badgePos,
        badgeWidth,
        badgeText,
        truckPos,
        truckAngle,
      };
    });
  });

  readonly realRouteCount = computed(
    () => this.visualRoutes().filter((r) => !r.isDummy).length,
  );

  readonly progressPercent = computed(() => Math.round(this.animPhase() * 100));

  readonly statusStageLabel = computed(() => {
    const p = this.animPhase();
    if (p < 0.25) return 'Carga en andén';
    if (p < 0.75) return 'Ruta troncal';
    return 'Arribo a tienda';
  });

  constructor() {
    afterNextRender(() => {
      let rafId = 0;
      let lastTime = performance.now();

      const tick = (now: number) => {
        const dtSeconds = Math.min(0.1, (now - lastTime) / 1000);
        lastTime = now;

        if (this.isPlaying() && this.realRouteCount() > 0) {
          const step = dtSeconds * 0.2 * this.speedMultiplier();
          this.animPhase.update((cur) => (cur + step) % 1);
        }

        rafId = window.requestAnimationFrame(tick);
      };

      rafId = window.requestAnimationFrame(tick);
      this.destroyRef.onDestroy(() => {
        window.cancelAnimationFrame(rafId);
      });
    });
  }

  togglePlay(): void {
    this.isPlaying.update((v) => !v);
  }

  cycleSpeed(): void {
    const cur = this.speedMultiplier();
    if (cur === 1) {
      this.speedMultiplier.set(2);
    } else if (cur === 2) {
      this.speedMultiplier.set(0.5);
    } else {
      this.speedMultiplier.set(1);
    }
  }

  toggleLabelMode(): void {
    this.labelMode.update((m) => (m === 'all' ? 'hover' : 'all'));
  }

  adjustZoom(delta: number): void {
    this.zoomPercent.update((z) => Math.max(75, Math.min(145, z + delta)));
  }

  private computeNodeY(index: number, total: number, height: number): number {
    const topMargin = 96;
    const bottomMargin = 62;
    const usable = Math.max(90, height - topMargin - bottomMargin);
    if (total <= 1) {
      return Math.round(topMargin + usable / 2);
    }
    return Math.round(topMargin + (index / (total - 1)) * usable);
  }

  private buildBezierPath(p0: Point2D, p3: Point2D): string {
    const c1x = 452;
    const c2x = 608;
    return `M ${p0.x} ${p0.y} C ${c1x} ${p0.y}, ${c2x} ${p3.y}, ${p3.x} ${p3.y}`;
  }

  private evalCubicBezier(
    p0: Point2D,
    p1: Point2D,
    p2: Point2D,
    p3: Point2D,
    t: number,
  ): Point2D {
    const u = 1 - t;
    const tt = t * t;
    const uu = u * u;
    const uuu = uu * u;
    const ttt = tt * t;

    const x = uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x;
    const y = uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y;
    return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
  }

  private evalCubicBezierAngle(
    p0: Point2D,
    p1: Point2D,
    p2: Point2D,
    p3: Point2D,
    t: number,
  ): number {
    const u = 1 - t;
    const dx =
      3 * u * u * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * t * t * (p3.x - p2.x);
    const dy =
      3 * u * u * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * t * t * (p3.y - p2.y);
    return Math.round(((Math.atan2(dy, dx) * 180) / Math.PI) * 10) / 10;
  }

  private shortenDriverName(fullName: string): string {
    const parts = fullName.trim().split(/\s+/);
    if (parts.length === 1) {
      return parts[0].length > 11 ? `${parts[0].slice(0, 10)}.` : parts[0];
    }
    const short = `${parts[0]} ${parts[1][0]}.`;
    return short.length > 14 ? `${short.slice(0, 13)}.` : short;
  }
}
