import "@testing-library/jest-dom/vitest";

/**
 * Node 25 introduces a built-in `globalThis.localStorage` that is a plain
 * object with no Web Storage API methods (getItem, setItem, etc.). This
 * shadows jsdom's proper localStorage implementation. We fix this by
 * replacing it with a simple in-memory implementation before each test.
 */
function createLocalStorageMock(): Storage {
  let store: Record<string, string> = {};
  return {
    getItem(key: string): string | null {
      return key in store ? store[key] : null;
    },
    setItem(key: string, value: string): void {
      store[key] = String(value);
    },
    removeItem(key: string): void {
      delete store[key];
    },
    clear(): void {
      store = {};
    },
    get length(): number {
      return Object.keys(store).length;
    },
    key(index: number): string | null {
      const keys = Object.keys(store);
      return keys[index] ?? null;
    },
  };
}

// Override the broken Node 25 localStorage with a proper implementation
const mock = createLocalStorageMock();
Object.defineProperty(globalThis, "localStorage", {
  value: mock,
  writable: true,
  configurable: true,
});
if (typeof window !== "undefined") {
  Object.defineProperty(window, "localStorage", {
    value: mock,
    writable: true,
    configurable: true,
  });
}
