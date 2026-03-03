# Factory Product Features Reference

Quick reference for content workers writing lessons. Source: docs.factory.ai (fetched 2026-03-03).

---

## Feature Summary by Track

### Track 1: Getting Started
- **Installation**: `curl -fsSL https://factory.ai/install | sh` or npm
- **Starting**: Run `droid` in terminal
- **Controls**: Enter (send), Shift+Enter (multiline), Shift+Tab (switch modes), ? (shortcuts), Ctrl+C (exit)
- **Slash commands**: `/review`, `/settings`, `/model`, `/mcp`, `/help`, `/missions`, `/droids`
- **Prompting**: Be explicit, provide context, include file paths, define success criteria, use @filename
- **Anti-patterns**: Vague requests, not providing paths, making Droid guess

### Track 2: Project Setup
- **AGENTS.md**: Project briefing doc. Discovery: CWD -> parent -> sub-folders -> ~/.factory/. Keep ≤150 lines. Cross-agent compatible (Cursor, Aider, etc.)
- **Code Review**: `/review` command. 4 types: base branch, uncommitted, commit, custom. Severity P0-P3. CI via `droid exec`
- **Model Selection**: Stack rank: Opus 4.6 > Opus 4.6 Fast > Opus 4.5 > GPT-5.1-Codex-Max > Sonnet 4.5. Switch mid-session via `/model`. Reasoning effort: Off/Low/Medium/High/Max

### Track 3: Workflow Optimization
- **Spec Mode**: Shift+Tab to activate. Read-only analysis phase (safety). 4-phase: describe -> spec -> review -> implement. Save specs to `.factory/docs`
- **Auto-Run**: 3 levels: Low (edits + reads), Medium (+ reversible), High (all non-blocked). Dangerous patterns always require confirmation. Shift+Tab cycle
- **Power User**: IDE plugin (context awareness), Spec Mode, AGENTS.md, Agent Readiness (linters, type checkers, fast tests)

### Track 4: Advanced Configuration
- **MCP**: Model Context Protocol. HTTP and Stdio servers. `/mcp` interactive manager. 40+ registry servers. Config: ~/.factory/mcp.json (user) and .factory/mcp.json (project)
- **Custom Droids**: `.factory/droids/` (project) or `~/.factory/droids/` (personal). YAML frontmatter: name, description, model, tools. Tool categories: read-only, edit, execute, web, mcp
- **Skills**: `.factory/skills/{name}/SKILL.md`. Invocation: user (`/skill-name`) and/or Droid (automatic). Frontmatter: name, description, user-invocable, disable-model-invocation
- **Hooks**: Shell commands at lifecycle events. Events: PreToolUse, PostToolUse, UserPromptSubmit, Notification, Stop, SessionStart, SessionEnd. Config via `/hooks` or settings.json

### Track 5: Scaling Up
- **Large Features**: For 100+ file refactors. 5-phase: master plan -> phase implementation -> commits/PRs -> validation -> plan updates. Fresh sessions per phase
- **Missions**: `/missions`. Orchestrated multi-agent work. Planning phase critical. Features + milestones. Cost: #features + 2 * #milestones. Mission Control for intervention. Research preview
