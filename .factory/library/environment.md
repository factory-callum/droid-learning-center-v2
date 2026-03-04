# Environment

Environment variables, external dependencies, and setup notes.

**What belongs here:** Required env vars, external dependencies, dependency quirks, platform-specific notes.
**What does NOT belong here:** Service ports/commands (use `.factory/services.yaml`).

---

- **Node.js**: v25.7.0 at `/opt/homebrew/bin/node` — MUST prefix PATH with `/opt/homebrew/bin` in all commands
- **npm**: 11.10.1
- **OS**: macOS (darwin 25.0.0), 14 CPUs, 24GB RAM
- **No ripgrep, gh, wget, ffmpeg installed** — use alternatives where needed
- **Python**: 3.9.6 (not used in this project)
- **Node 25 + Vitest/jsdom quirk**: `globalThis.localStorage` may throw on direct assignment; tests should provide a safe shim in `vitest.setup.ts` using `Object.defineProperty(globalThis, "localStorage", { ... })` fallback.
- **Next.js 16 + Turbopack MDX quirk**: MDX plugin config in `next.config.ts` must use serializable values (e.g., plugin package names as strings); function-valued plugin options can fail Rust-side serialization.
- **ESLint 9 + eslint-config-next 16 quirk**: Next's package exports flat config arrays directly; import/spread those configs in `eslint.config.mjs` instead of using `FlatCompat` patterns that can trigger circular-config errors.
