import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { CookieChunkStats, Driver, SavedQuote } from '../models/logistics.models';

@Injectable({
  providedIn: 'root',
})
export class CookieStorageService {
  private readonly doc = inject(DOCUMENT);

  private readonly DRIVERS_PREFIX = 'logiflow_drivers';
  private readonly QUOTES_PREFIX = 'logiflow_quotes';
  private readonly THEME_KEY = 'logiflow_theme';

  /**
   * Límite seguro de bytes codificados por cookie individual (< 4096 bytes estándar RFC 6265,
   * dejando margen holgado para nombre de cookie y atributos Path/Max-Age/SameSite).
   */
  private readonly MAX_ENCODED_CHUNK_BYTES = 3400;
  private readonly MAX_AGE_SECONDS = 60 * 60 * 24 * 365; // 1 año

  saveDrivers(drivers: Driver[]): void {
    this.writeChunkedJson(this.DRIVERS_PREFIX, drivers);
  }

  loadDrivers(): Driver[] | null {
    return this.readChunkedJson<Driver[]>(this.DRIVERS_PREFIX);
  }

  saveQuotes(quotes: SavedQuote[]): void {
    this.writeChunkedJson(this.QUOTES_PREFIX, quotes);
  }

  loadQuotes(): SavedQuote[] {
    return this.readChunkedJson<SavedQuote[]>(this.QUOTES_PREFIX) ?? [];
  }

  saveTheme(theme: 'light' | 'dark'): void {
    this.setRawCookie(this.THEME_KEY, theme);
  }

  loadTheme(): 'light' | 'dark' | null {
    const val = this.getRawCookie(this.THEME_KEY);
    return val === 'dark' || val === 'light' ? val : null;
  }

  getChunkStats(): CookieChunkStats {
    const driversInfo = this.measurePrefix(this.DRIVERS_PREFIX);
    const quotesInfo = this.measurePrefix(this.QUOTES_PREFIX);
    return {
      driversChunks: driversInfo.chunks,
      driversBytes: driversInfo.bytes,
      quotesChunks: quotesInfo.chunks,
      quotesBytes: quotesInfo.bytes,
      hasCustomDriversCookie: driversInfo.chunks > 0,
      hasSavedQuotesCookie: quotesInfo.chunks > 0,
    };
  }

  /**
   * Serializa un objeto en JSON compacto y lo divide automáticamente en múltiples
   * cookies indexadas (ej. logiflow_quotes_0, logiflow_quotes_1, ...) sin cortar
   * secuencias UTF-8 ni escapes URL.
   */
  private writeChunkedJson<T>(prefix: string, data: T): void {
    const previousCount = this.getStoredChunkCount(prefix);
    const json = JSON.stringify(data);
    const rawChunks = this.splitByEncodedByteLimit(json, this.MAX_ENCODED_CHUNK_BYTES);

    rawChunks.forEach((chunk, index) => {
      this.setRawCookie(`${prefix}_${index}`, encodeURIComponent(chunk));
    });

    this.setRawCookie(`${prefix}_meta`, String(rawChunks.length));

    // Limpiar fragmentos antiguos sobrantes si la cantidad de cookies disminuyó
    for (let i = rawChunks.length; i < Math.max(previousCount, rawChunks.length + 5); i++) {
      if (this.getRawCookie(`${prefix}_${i}`) !== null) {
        this.deleteRawCookie(`${prefix}_${i}`);
      }
    }
  }

  private readChunkedJson<T>(prefix: string): T | null {
    const cookieMap = this.parseAllCookies();
    const metaVal = cookieMap.get(`${prefix}_meta`);
    const parts: string[] = [];

    if (metaVal !== undefined) {
      const totalChunks = Number.parseInt(metaVal, 10);
      if (Number.isNaN(totalChunks) || totalChunks <= 0) {
        return null;
      }
      for (let i = 0; i < totalChunks; i++) {
        const encoded = cookieMap.get(`${prefix}_${i}`);
        if (encoded === undefined) {
          return null;
        }
        parts.push(decodeURIComponent(encoded));
      }
    } else {
      let idx = 0;
      while (cookieMap.has(`${prefix}_${idx}`)) {
        parts.push(decodeURIComponent(cookieMap.get(`${prefix}_${idx}`)!));
        idx++;
      }
      if (parts.length === 0) {
        return null;
      }
    }

    try {
      return JSON.parse(parts.join('')) as T;
    } catch {
      return null;
    }
  }

  private splitByEncodedByteLimit(input: string, maxEncodedLength: number): string[] {
    if (input.length === 0) {
      return [''];
    }

    const chunks: string[] = [];
    let current = '';
    let currentEncodedLen = 0;

    for (const char of input) {
      const encodedChar = encodeURIComponent(char);
      if (currentEncodedLen + encodedChar.length > maxEncodedLength && current.length > 0) {
        chunks.push(current);
        current = char;
        currentEncodedLen = encodedChar.length;
      } else {
        current += char;
        currentEncodedLen += encodedChar.length;
      }
    }

    if (current.length > 0) {
      chunks.push(current);
    }

    return chunks;
  }

  private getStoredChunkCount(prefix: string): number {
    const meta = this.getRawCookie(`${prefix}_meta`);
    if (!meta) return 0;
    const parsed = Number.parseInt(meta, 10);
    return Number.isNaN(parsed) ? 0 : parsed;
  }

  private measurePrefix(prefix: string): { chunks: number; bytes: number } {
    const map = this.parseAllCookies();
    let chunks = 0;
    let bytes = 0;
    for (const [key, value] of map.entries()) {
      if (key.startsWith(`${prefix}_`) && key !== `${prefix}_meta`) {
        chunks++;
        bytes += key.length + 1 + value.length;
      }
    }
    return { chunks, bytes };
  }

  private setRawCookie(name: string, encodedValue: string): void {
    this.doc.cookie = `${name}=${encodedValue}; path=/; max-age=${this.MAX_AGE_SECONDS}; SameSite=Lax`;
  }

  private deleteRawCookie(name: string): void {
    this.doc.cookie = `${name}=; path=/; max-age=0; SameSite=Lax`;
  }

  private getRawCookie(name: string): string | null {
    const map = this.parseAllCookies();
    return map.get(name) ?? null;
  }

  private parseAllCookies(): Map<string, string> {
    const map = new Map<string, string>();
    const raw = this.doc.cookie;
    if (!raw) return map;

    const pairs = raw.split(';');
    for (const pair of pairs) {
      const trimmed = pair.trim();
      if (!trimmed) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1);
      map.set(key, val);
    }
    return map;
  }
}
