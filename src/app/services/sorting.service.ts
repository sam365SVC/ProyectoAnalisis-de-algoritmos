import { Injectable } from '@angular/core';
import {
  DispatchOrder,
  SortAlgorithmKey,
  SortCriterion,
  SortDirection,
  SortExecutionResult,
} from '../models/logistics.models';

interface MetricsCounter {
  comparisons: number;
  swapsOrWrites: number;
}

@Injectable({
  providedIn: 'root',
})
export class SortingService {
  readonly algorithmMetadata: Record<
    SortAlgorithmKey,
    { label: string; complexity: string; description: string }
  > = {
    bubble: {
      label: 'Bubble Sort',
      complexity: 'O(n²)',
      description: 'Intercambia pares adyacentes repetidamente con corte temprano si ya está ordenado.',
    },
    selection: {
      label: 'Selection Sort',
      complexity: 'O(n²)',
      description: 'Busca el elemento extremo en cada pasada y lo coloca en su posición final.',
    },
    insertion: {
      label: 'Insertion Sort',
      complexity: 'O(n²) / O(n) mejor caso',
      description: 'Construye el arreglo ordenado insertando cada pedido en el lugar correspondiente.',
    },
    merge: {
      label: 'Merge Sort',
      complexity: 'O(n log n)',
      description: 'Divide recursivamente en mitades y fusiona subarreglos ordenados de forma estable.',
    },
    quick: {
      label: 'Quick Sort',
      complexity: 'O(n log n) prom.',
      description: 'Particiona el arreglo alrededor de un pivote por mediana de tres con alta velocidad en caché.',
    },
  };

  sort(
    orders: DispatchOrder[],
    algorithm: SortAlgorithmKey,
    criterion: SortCriterion,
    direction: SortDirection,
  ): SortExecutionResult {
    const clone = orders.map((o) => ({ ...o }));
    const counter: MetricsCounter = { comparisons: 0, swapsOrWrites: 0 };

    const start = performance.now();

    switch (algorithm) {
      case 'bubble':
        this.bubbleSort(clone, criterion, direction, counter);
        break;
      case 'selection':
        this.selectionSort(clone, criterion, direction, counter);
        break;
      case 'insertion':
        this.insertionSort(clone, criterion, direction, counter);
        break;
      case 'merge': {
        const merged = this.mergeSort(clone, criterion, direction, counter);
        for (let i = 0; i < merged.length; i++) {
          clone[i] = merged[i];
        }
        break;
      }
      case 'quick':
        if (clone.length > 1) {
          this.quickSort(clone, 0, clone.length - 1, criterion, direction, counter);
        }
        break;
    }

    const end = performance.now();
    const meta = this.algorithmMetadata[algorithm];

    return {
      algorithm,
      algorithmLabel: meta.label,
      complexity: meta.complexity,
      sortedOrders: clone,
      elapsedMs: Math.round((end - start) * 10000) / 10000,
      comparisons: counter.comparisons,
      swapsOrWrites: counter.swapsOrWrites,
    };
  }

  /**
   * Ejecuta los 5 algoritmos reales sobre una copia idéntica de los mismos datos
   * para generar una comparativa justa de milisegundos y número de comparaciones.
   */
  runBenchmark(
    orders: DispatchOrder[],
    criterion: SortCriterion,
    direction: SortDirection,
  ): SortExecutionResult[] {
    const keys: SortAlgorithmKey[] = ['bubble', 'selection', 'insertion', 'merge', 'quick'];
    return keys.map((alg) => this.sort(orders, alg, criterion, direction));
  }

  /**
   * Genera un lote sintético determinista/realista de pedidos en Bolivianos (Bs.)
   * para pruebas de carga del Benchmark.
   */
  generateSyntheticBatch(count: number): DispatchOrder[] {
    const origins = ['Bodega El Alto', 'CD Santa Cruz Norte', 'Hub Cochabamba', 'Planta Viacha', 'Almacén Warnes'];
    const destinations = ['Sucursal Prado', 'Tienda Equipetrol', 'Sucursal Cala Cala', 'Punto Zona Sur', 'MegaTienda Tarija', 'Tienda Oruro'];
    const drivers = ['Carlos Mendoza', 'Valeria Rojas', 'Andrés Silva', 'Elena Vargas', 'Marco Paredes'];

    const batch: DispatchOrder[] = [];
    let seed = 48271;
    const nextRand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < count; i++) {
      const units = Math.floor(nextRand() * 240) + 10;
      const weightKg = Math.round(units * (2.4 + nextRand() * 6.5) * 10) / 10;
      const amountBs = Math.round(units * (45 + nextRand() * 140) * 100) / 100;
      const priority = Math.floor(nextRand() * 100) + 1;

      batch.push({
        id: `bench-${i + 1}`,
        code: `PED-${String(1001 + i).padStart(4, '0')}`,
        origin: origins[i % origins.length],
        destination: destinations[(i * 3 + 1) % destinations.length],
        driverName: drivers[(i * 2) % drivers.length],
        priority,
        weightKg,
        amountBs,
        units,
      });
    }

    return batch;
  }

  private shouldComeFirst(
    a: DispatchOrder,
    b: DispatchOrder,
    criterion: SortCriterion,
    direction: SortDirection,
    counter: MetricsCounter,
  ): boolean {
    counter.comparisons++;
    const valA = a[criterion];
    const valB = b[criterion];
    return direction === 'asc' ? valA <= valB : valA >= valB;
  }

  private isOutOfOrder(
    a: DispatchOrder,
    b: DispatchOrder,
    criterion: SortCriterion,
    direction: SortDirection,
    counter: MetricsCounter,
  ): boolean {
    counter.comparisons++;
    const valA = a[criterion];
    const valB = b[criterion];
    return direction === 'asc' ? valA > valB : valA < valB;
  }

  // 1. Bubble Sort
  private bubbleSort(
    arr: DispatchOrder[],
    criterion: SortCriterion,
    direction: SortDirection,
    counter: MetricsCounter,
  ): void {
    const n = arr.length;
    for (let i = 0; i < n - 1; i++) {
      let swapped = false;
      for (let j = 0; j < n - 1 - i; j++) {
        if (this.isOutOfOrder(arr[j], arr[j + 1], criterion, direction, counter)) {
          const temp = arr[j];
          arr[j] = arr[j + 1];
          arr[j + 1] = temp;
          counter.swapsOrWrites++;
          swapped = true;
        }
      }
      if (!swapped) break;
    }
  }

  // 2. Selection Sort
  private selectionSort(
    arr: DispatchOrder[],
    criterion: SortCriterion,
    direction: SortDirection,
    counter: MetricsCounter,
  ): void {
    const n = arr.length;
    for (let i = 0; i < n - 1; i++) {
      let targetIdx = i;
      for (let j = i + 1; j < n; j++) {
        if (this.isOutOfOrder(arr[targetIdx], arr[j], criterion, direction, counter)) {
          targetIdx = j;
        }
      }
      if (targetIdx !== i) {
        const temp = arr[i];
        arr[i] = arr[targetIdx];
        arr[targetIdx] = temp;
        counter.swapsOrWrites++;
      }
    }
  }

  // 3. Insertion Sort
  private insertionSort(
    arr: DispatchOrder[],
    criterion: SortCriterion,
    direction: SortDirection,
    counter: MetricsCounter,
  ): void {
    const n = arr.length;
    for (let i = 1; i < n; i++) {
      const current = arr[i];
      let j = i - 1;
      while (j >= 0 && this.isOutOfOrder(arr[j], current, criterion, direction, counter)) {
        arr[j + 1] = arr[j];
        counter.swapsOrWrites++;
        j--;
      }
      arr[j + 1] = current;
    }
  }

  // 4. Merge Sort
  private mergeSort(
    arr: DispatchOrder[],
    criterion: SortCriterion,
    direction: SortDirection,
    counter: MetricsCounter,
  ): DispatchOrder[] {
    if (arr.length <= 1) {
      return arr;
    }

    const mid = Math.floor(arr.length / 2);
    const left = this.mergeSort(arr.slice(0, mid), criterion, direction, counter);
    const right = this.mergeSort(arr.slice(mid), criterion, direction, counter);

    return this.merge(left, right, criterion, direction, counter);
  }

  private merge(
    left: DispatchOrder[],
    right: DispatchOrder[],
    criterion: SortCriterion,
    direction: SortDirection,
    counter: MetricsCounter,
  ): DispatchOrder[] {
    const result: DispatchOrder[] = [];
    let i = 0;
    let j = 0;

    while (i < left.length && j < right.length) {
      if (this.shouldComeFirst(left[i], right[j], criterion, direction, counter)) {
        result.push(left[i++]);
      } else {
        result.push(right[j++]);
      }
      counter.swapsOrWrites++;
    }

    while (i < left.length) {
      result.push(left[i++]);
      counter.swapsOrWrites++;
    }

    while (j < right.length) {
      result.push(right[j++]);
      counter.swapsOrWrites++;
    }

    return result;
  }

  // 5. Quick Sort (esquema de Niklaus Wirth con pivote por mediana de tres)
  private quickSort(
    arr: DispatchOrder[],
    low: number,
    high: number,
    criterion: SortCriterion,
    direction: SortDirection,
    counter: MetricsCounter,
  ): void {
    if (low >= high) return;

    const mid = Math.floor((low + high) / 2);
    if (this.isOutOfOrder(arr[low], arr[mid], criterion, direction, counter)) {
      this.swap(arr, low, mid, counter);
    }
    if (this.isOutOfOrder(arr[low], arr[high], criterion, direction, counter)) {
      this.swap(arr, low, high, counter);
    }
    if (this.isOutOfOrder(arr[mid], arr[high], criterion, direction, counter)) {
      this.swap(arr, mid, high, counter);
    }

    const pivot = arr[mid];
    let i = low;
    let j = high;

    while (i <= j) {
      while (this.isOutOfOrder(pivot, arr[i], criterion, direction, counter)) {
        i++;
      }
      while (this.isOutOfOrder(arr[j], pivot, criterion, direction, counter)) {
        j--;
      }
      if (i <= j) {
        if (i !== j) {
          this.swap(arr, i, j, counter);
        }
        i++;
        j--;
      }
    }

    if (low < j) {
      this.quickSort(arr, low, j, criterion, direction, counter);
    }
    if (i < high) {
      this.quickSort(arr, i, high, criterion, direction, counter);
    }
  }

  private swap(arr: DispatchOrder[], i: number, j: number, counter: MetricsCounter): void {
    const temp = arr[i];
    arr[i] = arr[j];
    arr[j] = temp;
    counter.swapsOrWrites++;
  }
}
