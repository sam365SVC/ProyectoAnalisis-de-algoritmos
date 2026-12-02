import { Injectable } from '@angular/core';
import {
  ActiveRoute,
  Driver,
  DriverAssignment,
  HungarianReductionSummary,
  HungarianResult,
} from '../models/logistics.models';

@Injectable({
  providedIn: 'root',
})
export class HungarianService {
  /**
   * Calcula el costo operativo sugerido en Bolivianos (Bs.) de asignar un chofer
   * a una ruta activa combinando tarifa Bs./km, distancia estimada y factor de carga.
   */
  estimateDriverRouteCost(driver: Driver, route: ActiveRoute): number {
    const kmCost = driver.costPerKm * route.estimatedKm;
    const loadFactor = 1 + Math.min(0.45, route.units / 600);
    const speedAdjustment = Math.max(0.82, Math.min(1.22, 65 / Math.max(30, driver.avgSpeedKmh)));
    return Math.round(kmCost * loadFactor * speedAdjustment * 100) / 100;
  }

  /**
   * Construye la matriz de costos Chofer x Ruta Activa en Bs. respetando valores
   * personalizados ingresados por el usuario cuando existan.
   */
  buildCostMatrix(
    drivers: Driver[],
    realRoutes: ActiveRoute[],
    customOverrides: Record<string, number>,
  ): number[][] {
    return drivers.map((driver) =>
      realRoutes.map((route) => {
        const key = `${driver.id}__${route.id}`;
        if (customOverrides[key] !== undefined && Number.isFinite(customOverrides[key])) {
          return Math.max(0, Math.round(customOverrides[key] * 100) / 100);
        }
        return this.estimateDriverRouteCost(driver, route);
      }),
    );
  }

  /**
   * Resuelve el Problema de Asignación Óptima mediante el Método Húngaro
   * (Kuhn-Munkres O(n^3)) y construye además el resumen pedagógico paso a paso
   * (reducción de filas, reducción de columnas y emparejamiento óptimo en Bs.).
   */
  solve(
    drivers: Driver[],
    allRoutes: ActiveRoute[],
    customOverrides: Record<string, number> = {},
  ): HungarianResult {
    const realRoutes = allRoutes.filter((r) => !r.isDummy);
    const numDrivers = drivers.length;
    const numRoutes = realRoutes.length;
    const costMatrix = this.buildCostMatrix(drivers, realRoutes, customOverrides);

    if (numRoutes === 0) {
      return {
        assignments: [],
        totalAssignmentCost: 0,
        costMatrix,
        unassignedDrivers: [...drivers],
        hasEnoughDrivers: true,
        reductionSteps: null,
      };
    }

    if (numDrivers === 0) {
      return {
        assignments: realRoutes.map((route, idx) => ({
          routeId: route.id,
          routeIndex: idx,
          warehouseName: route.warehouseName,
          storeName: route.storeName,
          units: route.units,
          driverId: null,
          driverName: 'Sin chofer disponible',
          vehiclePlate: 'Agrega choferes',
          assignedCost: 0,
          isUnassigned: true,
        })),
        totalAssignmentCost: 0,
        costMatrix: [],
        unassignedDrivers: [],
        hasEnoughDrivers: false,
        reductionSteps: null,
      };
    }

    const n = Math.max(numDrivers, numRoutes);

    const initialSquareMatrix: number[][] = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (__, j) => {
        if (i < numDrivers && j < numRoutes) {
          return costMatrix[i][j];
        }
        return 0;
      }),
    );

    const squareIntMatrix: number[][] = initialSquareMatrix.map((row) =>
      row.map((val) => Math.round(val * 100)),
    );

    const rowForCol = this.kuhnMunkres(squareIntMatrix, n);

    const assignedDriverIds = new Set<string>();
    const assignments: DriverAssignment[] = realRoutes.map((route, routeIdx) => {
      const matchedRow = rowForCol[routeIdx];

      if (matchedRow !== undefined && matchedRow < numDrivers) {
        const driver = drivers[matchedRow];
        const cost = costMatrix[matchedRow][routeIdx];
        assignedDriverIds.add(driver.id);

        return {
          routeId: route.id,
          routeIndex: routeIdx,
          warehouseName: route.warehouseName,
          storeName: route.storeName,
          units: route.units,
          driverId: driver.id,
          driverName: driver.name,
          vehiclePlate: driver.vehiclePlate,
          assignedCost: cost,
          isUnassigned: false,
        };
      }

      return {
        routeId: route.id,
        routeIndex: routeIdx,
        warehouseName: route.warehouseName,
        storeName: route.storeName,
        units: route.units,
        driverId: null,
        driverName: 'Ruta sin chofer (flota insuficiente)',
        vehiclePlate: 'N/A',
        assignedCost: 0,
        isUnassigned: true,
      };
    });

    const totalAssignmentCost =
      Math.round(assignments.reduce((sum, a) => sum + a.assignedCost, 0) * 100) / 100;

    const unassignedDrivers = drivers.filter((d) => !assignedDriverIds.has(d.id));

    // Construir resumen paso a paso: Reducción por filas -> Reducción por columnas -> Asignación
    const rowLabels = Array.from({ length: n }, (_, i) =>
      i < numDrivers ? drivers[i].name : `Chofer Ficticio #${i - numDrivers + 1}`,
    );
    const colLabels = Array.from({ length: n }, (_, j) =>
      j < numRoutes
        ? `R${j + 1}: ${realRoutes[j].warehouseName} → ${realRoutes[j].storeName}`
        : `Ruta Ficticia #${j - numRoutes + 1}`,
    );

    const rowMinimums = initialSquareMatrix.map((row) =>
      Math.round(Math.min(...row) * 100) / 100,
    );
    const afterRowReduction = initialSquareMatrix.map((row, i) =>
      row.map((val) => Math.round((val - rowMinimums[i]) * 100) / 100),
    );

    const colMinimums = Array.from({ length: n }, (_, j) => {
      let minVal = Number.POSITIVE_INFINITY;
      for (let i = 0; i < n; i++) {
        if (afterRowReduction[i][j] < minVal) {
          minVal = afterRowReduction[i][j];
        }
      }
      return Math.round(minVal * 100) / 100;
    });

    const afterColReduction = afterRowReduction.map((row) =>
      row.map((val, j) => Math.round((val - colMinimums[j]) * 100) / 100),
    );

    const assignedPairs = rowForCol.map((rowIndex, colIndex) => ({
      rowIndex,
      colIndex,
      isReal: rowIndex < numDrivers && colIndex < numRoutes,
      costBs: initialSquareMatrix[rowIndex]?.[colIndex] ?? 0,
    }));

    const reductionSteps: HungarianReductionSummary = {
      rowLabels,
      colLabels,
      initialSquareMatrix,
      rowMinimums,
      afterRowReduction,
      colMinimums,
      afterColReduction,
      assignedPairs,
    };

    return {
      assignments,
      totalAssignmentCost,
      costMatrix,
      unassignedDrivers,
      hasEnoughDrivers: numDrivers >= numRoutes,
      reductionSteps,
    };
  }

  /**
   * Implementación exacta Kuhn-Munkres O(n^3).
   * Retorna `rowForCol` de longitud `n` donde `rowForCol[col] = row` (0-indexado).
   */
  private kuhnMunkres(matrix: number[][], n: number): number[] {
    const u = new Array<number>(n + 1).fill(0);
    const v = new Array<number>(n + 1).fill(0);
    const p = new Array<number>(n + 1).fill(0);
    const way = new Array<number>(n + 1).fill(0);

    for (let i = 1; i <= n; i++) {
      p[0] = i;
      let j0 = 0;
      const minv = new Array<number>(n + 1).fill(Number.POSITIVE_INFINITY);
      const used = new Array<boolean>(n + 1).fill(false);

      do {
        used[j0] = true;
        const i0 = p[j0];
        let delta = Number.POSITIVE_INFINITY;
        let j1 = 0;

        for (let j = 1; j <= n; j++) {
          if (!used[j]) {
            const cur = matrix[i0 - 1][j - 1] - u[i0] - v[j];
            if (cur < minv[j]) {
              minv[j] = cur;
              way[j] = j0;
            }
            if (minv[j] < delta) {
              delta = minv[j];
              j1 = j;
            }
          }
        }

        for (let j = 0; j <= n; j++) {
          if (used[j]) {
            u[p[j]] += delta;
            v[j] -= delta;
          } else {
            minv[j] -= delta;
          }
        }

        j0 = j1;
      } while (p[j0] !== 0);

      do {
        const j1 = way[j0];
        p[j0] = p[j1];
        j0 = j1;
      } while (j0 !== 0);
    }

    const rowForCol = new Array<number>(n).fill(0);
    for (let j = 1; j <= n; j++) {
      rowForCol[j - 1] = p[j] - 1;
    }
    return rowForCol;
  }
}
