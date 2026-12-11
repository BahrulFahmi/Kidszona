/**
 * Polyfill untuk browser HP lama (Safari < 17.4, Chrome < 119) yang dibutuhkan pdf.js.
 * Dipanggil sebelum pdf.js dimuat.
 */
export function installPolyfills() {
  const P = Promise as unknown as { withResolvers?: () => unknown };
  if (typeof P.withResolvers !== "function") {
    P.withResolvers = function <T>() {
      let resolve!: (v: T | PromiseLike<T>) => void;
      let reject!: (e?: unknown) => void;
      const promise = new Promise<T>((res, rej) => {
        resolve = res;
        reject = rej;
      });
      return { promise, resolve, reject };
    };
  }
  const U = URL as unknown as { parse?: (url: string | URL, base?: string | URL) => URL | null; canParse?: (url: string | URL, base?: string | URL) => boolean };
  if (typeof U.parse !== "function") {
    U.parse = (url, base) => {
      try {
        return new URL(url, base);
      } catch {
        return null;
      }
    };
  }
  if (typeof U.canParse !== "function") U.canParse = (url, base) => U.parse!(url, base) !== null;
  const A = Array.prototype as unknown as { at?: (i: number) => unknown };
  if (typeof A.at !== "function") {
    A.at = function (this: unknown[], i: number) {
      const n = Math.trunc(i) || 0;
      return this[n < 0 ? this.length + n : n];
    };
  }
}
