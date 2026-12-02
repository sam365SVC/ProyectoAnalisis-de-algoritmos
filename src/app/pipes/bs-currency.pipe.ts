import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'bsCurrency',
  standalone: true,
})
export class BsCurrencyPipe implements PipeTransform {
  /**
   * Formatea cualquier valor numérico en Bolivianos (Bs.), p.ej.:
   * 1250.5 -> "Bs. 1.250,50"
   * (con decimals = 0 -> "Bs. 1.251")
   */
  transform(value: number | null | undefined, decimals = 2): string {
    const safeNumber = Number.isFinite(Number(value)) ? Number(value) : 0;
    const clampedDecimals = Math.max(0, Math.min(4, Math.trunc(decimals)));

    const isNegative = safeNumber < 0;
    const absVal = Math.abs(safeNumber);
    const fixed = absVal.toFixed(clampedDecimals);
    const [intPart, decPart] = fixed.split('.');

    const withThousands = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const sign = isNegative ? '-' : '';

    if (clampedDecimals === 0) {
      return `${sign}Bs. ${withThousands}`;
    }
    return `${sign}Bs. ${withThousands},${decPart}`;
  }
}
