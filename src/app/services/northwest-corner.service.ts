import { Injectable } from '@angular/core';
import {
  ActiveRoute,
  NorthwestResult,
  NorthwestStep,
  SatisfiedAxis,
  StoreBranch,
  Warehouse,
} from '../models/logistics.models';

@Injectable({
  providedIn: 'root',
})
export class NorthwestCornerService {
  /**
   * Balancea explícitamente las listas editables agregando una fila o columna ficticia
   * con costo unitario Bs. 0 cuando la Oferta Total difiere de la Demanda Total.
   */
  balanceProblemExplicitly(
    warehouses: Warehouse[],
    stores: StoreBranch[],
    costs: number[][],
  ): { warehouses: Warehouse[]; stores: StoreBranch[]; costs: number[][] } {
    const realWarehouses: Warehouse[] = [];
    const realWarehouseIndices: number[] = [];
    warehouses.forEach((w, idx) => {
      if (!w.isDummy) {
        realWarehouses.push({ ...w, supply: Math.max(0, Number(w.supply) || 0) });
        realWarehouseIndices.push(idx);
      }
    });

    const realStores: StoreBranch[] = [];
    const realStoreIndices: number[] = [];
    stores.forEach((s, idx) => {
      if (!s.isDummy) {
        realStores.push({ ...s, demand: Math.max(0, Number(s.demand) || 0) });
        realStoreIndices.push(idx);
      }
    });

    const cleanCosts: number[][] = realWarehouseIndices.map((rIdx) =>
      realStoreIndices.map((cIdx) => Math.max(0, Number(costs[rIdx]?.[cIdx]) || 0)),
    );

    const totalSupply = realWarehouses.reduce((acc, w) => acc + w.supply, 0);
    const totalDemand = realStores.reduce((acc, s) => acc + s.demand, 0);

    if (totalSupply === totalDemand) {
      return { warehouses: realWarehouses, stores: realStores, costs: cleanCosts };
    }

    if (totalSupply > totalDemand) {
      const diff = totalSupply - totalDemand;
      const dummyStore: StoreBranch = {
        id: 'store-dummy',
        name: 'Sucursal Ficticia (Excedente)',
        demand: diff,
        isDummy: true,
      };
      const nextStores = [...realStores, dummyStore];
      const nextCosts = cleanCosts.map((row) => [...row, 0]);
      return { warehouses: realWarehouses, stores: nextStores, costs: nextCosts };
    } else {
      const diff = totalDemand - totalSupply;
      const dummyWarehouse: Warehouse = {
        id: 'wh-dummy',
        name: 'Almacén Ficticio (Déficit)',
        supply: diff,
        isDummy: true,
      };
      const nextWarehouses = [...realWarehouses, dummyWarehouse];
      const zeroRow = new Array<number>(realStores.length).fill(0);
      const nextCosts = [...cleanCosts, zeroRow];
      return { warehouses: nextWarehouses, stores: realStores, costs: nextCosts };
    }
  }

  /**
   * Ejecuta el Método de la Esquina Noroeste O(m + n) guardando la instantánea completa
   * de cada iteración (celda activa, cálculo min, subtotal en Bs., filas/columnas tachadas
   * y mini-matriz acumulada).
   */
  solve(
    inputWarehouses: Warehouse[],
    inputStores: StoreBranch[],
    inputCosts: number[][],
  ): NorthwestResult {
    const sanitizedWarehouses = inputWarehouses.map((w, idx) => ({
      ...w,
      name: w.name?.trim() ? w.name : `Almacén ${idx + 1}`,
      supply: Math.max(0, Number(w.supply) || 0),
    }));
    const sanitizedStores = inputStores.map((s, idx) => ({
      ...s,
      name: s.name?.trim() ? s.name : `Sucursal ${idx + 1}`,
      demand: Math.max(0, Number(s.demand) || 0),
    }));

    const rawSupply = sanitizedWarehouses.reduce((sum, w) => sum + w.supply, 0);
    const rawDemand = sanitizedStores.reduce((sum, s) => sum + s.demand, 0);
    const isBalancedInput = rawSupply === rawDemand;

    const workingWarehouses = sanitizedWarehouses.map((w) => ({ ...w }));
    const workingStores = sanitizedStores.map((s) => ({ ...s }));
    const workingCosts = sanitizedWarehouses.map((_, i) =>
      sanitizedStores.map((__, j) => Math.max(0, Number(inputCosts[i]?.[j]) || 0)),
    );

    let autoBalanced = false;
    let balanceMessage =
      rawSupply === 0 && rawDemand === 0
        ? 'Matriz en blanco lista para ingresar valores de Oferta y Demanda.'
        : 'Oferta y Demanda en equilibrio exacto.';

    if (rawSupply > rawDemand) {
      const diff = rawSupply - rawDemand;
      autoBalanced = true;
      balanceMessage = `Oferta supera a Demanda por ${diff} u. Se incluyó una Sucursal Ficticia (Bs. 0,00) para absorber el excedente.`;
      workingStores.push({
        id: 'virtual-dummy-store',
        name: 'Sucursal Ficticia (Auto)',
        demand: diff,
        isDummy: true,
      });
      workingCosts.forEach((row) => row.push(0));
    } else if (rawDemand > rawSupply) {
      const diff = rawDemand - rawSupply;
      autoBalanced = true;
      balanceMessage = `Demanda supera a Oferta por ${diff} u. Se incluyó un Almacén Ficticio (Bs. 0,00) para cubrir el déficit.`;
      workingWarehouses.push({
        id: 'virtual-dummy-warehouse',
        name: 'Almacén Ficticio (Auto)',
        supply: diff,
        isDummy: true,
      });
      workingCosts.push(new Array<number>(workingStores.length).fill(0));
    }

    const m = workingWarehouses.length;
    const n = workingStores.length;

    const allocations: number[][] = Array.from({ length: m }, () => new Array<number>(n).fill(0));
    const snapshotTracker: number[][] = Array.from({ length: m }, () =>
      new Array<number>(n).fill(-1),
    );
    const exhaustedRows = new Array<boolean>(m).fill(false);
    const exhaustedCols = new Array<boolean>(n).fill(false);

    const remSupply = workingWarehouses.map((w) => w.supply);
    const remDemand = workingStores.map((s) => s.demand);

    const steps: NorthwestStep[] = [];
    const activeRoutes: ActiveRoute[] = [];
    let runningRealCost = 0;

    if (m > 0 && n > 0 && (rawSupply > 0 || rawDemand > 0)) {
      let i = 0;
      let j = 0;
      let stepCounter = 1;

      while (i < m && j < n) {
        const supplyBefore = remSupply[i];
        const demandBefore = remDemand[j];
        const allocated = Math.min(supplyBefore, demandBefore);

        allocations[i][j] = allocated;
        snapshotTracker[i][j] = allocated;
        remSupply[i] -= allocated;
        remDemand[j] -= allocated;

        const unitCost = workingCosts[i][j];
        const isDummyRoute = Boolean(workingWarehouses[i].isDummy || workingStores[j].isDummy);
        const stepCost = Math.round(allocated * unitCost * 100) / 100;
        if (!isDummyRoute) {
          runningRealCost = Math.round((runningRealCost + stepCost) * 100) / 100;
        }

        let satisfiedAxis: SatisfiedAxis;
        let satisfiedDescription: string;

        if (remSupply[i] === 0 && remDemand[j] === 0) {
          if (i === m - 1 && j === n - 1) {
            satisfiedAxis = 'both';
            exhaustedRows[i] = true;
            exhaustedCols[j] = true;
            satisfiedDescription = `Se satisfacen simultáneamente la fila "${workingWarehouses[i].name}" y la columna "${workingStores[j].name}" (cierre exacto).`;
            i++;
            j++;
          } else if (i + 1 < m) {
            satisfiedAxis = 'row';
            exhaustedRows[i] = true;
            satisfiedDescription = `Se agota la oferta de "${workingWarehouses[i].name}" (0 u. restantes); se tacha su fila y se avanza hacia abajo.`;
            i++;
          } else {
            satisfiedAxis = 'col';
            exhaustedCols[j] = true;
            satisfiedDescription = `Se cubre la demanda de "${workingStores[j].name}" (0 u. restantes); se tacha su columna y se avanza a la derecha.`;
            j++;
          }
        } else if (remSupply[i] === 0) {
          satisfiedAxis = 'row';
          exhaustedRows[i] = true;
          satisfiedDescription = `Se agota la oferta de "${workingWarehouses[i].name}" (quedan ${remDemand[j]} u. pendientes en "${workingStores[j].name}"). Se tacha la fila.`;
          i++;
        } else {
          satisfiedAxis = 'col';
          exhaustedCols[j] = true;
          satisfiedDescription = `Se cubre el 100% de "${workingStores[j].name}" (quedan ${remSupply[i]} u. disponibles en "${workingWarehouses[i].name}"). Se tacha la columna.`;
          j++;
        }

        const whIndexEvaluated =
          satisfiedAxis === 'row' || (satisfiedAxis === 'both' && i > 0) ? i - 1 : i;
        const stIndexEvaluated =
          satisfiedAxis === 'col' || (satisfiedAxis === 'both' && j > 0) ? j - 1 : j;

        if (allocated > 0 || supplyBefore > 0 || demandBefore > 0) {
          steps.push({
            stepNumber: stepCounter++,
            warehouseIndex: whIndexEvaluated,
            storeIndex: stIndexEvaluated,
            warehouseName: workingWarehouses[whIndexEvaluated].name,
            storeName: workingStores[stIndexEvaluated].name,
            availableSupplyBefore: supplyBefore,
            remainingDemandBefore: demandBefore,
            allocated,
            unitCost,
            stepCost,
            accumulatedCost: runningRealCost,
            remainingSupplyAfter: remSupply[whIndexEvaluated],
            remainingDemandAfter: remDemand[stIndexEvaluated],
            satisfiedAxis,
            satisfiedDescription,
            allocationsSnapshot: snapshotTracker.map((row) => [...row]),
            exhaustedRows: [...exhaustedRows],
            exhaustedCols: [...exhaustedCols],
            supplySnapshot: [...remSupply],
            demandSnapshot: [...remDemand],
          });
        }

        if (allocated > 0) {
          const estimatedKm = isDummyRoute
            ? 0
            : Math.max(
                15,
                Math.round(unitCost * 2.5 + (whIndexEvaluated + 1) * 12 + (stIndexEvaluated + 1) * 9),
              );

          activeRoutes.push({
            id: `route-${workingWarehouses[whIndexEvaluated].id}-${workingStores[stIndexEvaluated].id}`,
            warehouseIndex: whIndexEvaluated,
            storeIndex: stIndexEvaluated,
            warehouseId: workingWarehouses[whIndexEvaluated].id,
            storeId: workingStores[stIndexEvaluated].id,
            warehouseName: workingWarehouses[whIndexEvaluated].name,
            storeName: workingStores[stIndexEvaluated].name,
            units: allocated,
            unitCost,
            totalCost: stepCost,
            estimatedKm,
            isDummy: isDummyRoute,
          });
        }
      }
    }

    // Unidades reales despachadas por almacén y recibidas por sucursal
    const dispatchedByWarehouse = workingWarehouses.map((_, rIdx) =>
      workingStores.reduce(
        (sum, st, cIdx) => sum + (st.isDummy ? 0 : (allocations[rIdx]?.[cIdx] ?? 0)),
        0,
      ),
    );

    const receivedByStore = workingStores.map((_, cIdx) =>
      workingWarehouses.reduce(
        (sum, wh, rIdx) => sum + (wh.isDummy ? 0 : (allocations[rIdx]?.[cIdx] ?? 0)),
        0,
      ),
    );

    const totalTransportCost =
      Math.round(
        activeRoutes
          .filter((r) => !r.isDummy)
          .reduce((sum, r) => sum + r.totalCost, 0) * 100,
      ) / 100;

    const totalAllocatedUnits = activeRoutes
      .filter((r) => !r.isDummy)
      .reduce((sum, r) => sum + r.units, 0);

    return {
      warehouses: workingWarehouses,
      stores: workingStores,
      costs: workingCosts,
      allocations,
      activeRoutes,
      steps,
      totalTransportCost,
      totalSupply: rawSupply,
      totalDemand: rawDemand,
      totalAllocatedUnits,
      dispatchedByWarehouse,
      receivedByStore,
      isBalancedInput,
      autoBalanced,
      balanceMessage,
    };
  }
}
