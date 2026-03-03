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
