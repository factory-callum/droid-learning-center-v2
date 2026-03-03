# Factory Documentation Analysis — Learning Center Content Guide

## 1. Structured Feature Summary (Organized by Complexity)

### BEGINNER LEVEL

#### 1.1 Overview & Installation
- **Source**: `/cli/getting-started/overview`
- **Key Concepts**: Installation (`curl` or npm), starting interactive sessions with `droid`, basic terminal interface, bash mode toggle (`!`)
- **What Users Learn**: What Factory/Droid is, how to install it, how to start a session
- **Prerequisites**: Terminal familiarity, a code project
- **Connections**: Gateway to everything else

#### 1.2 Quickstart
- **Source**: `/cli/getting-started/quickstart`
- **Key Concepts**: 
  - 5-step workflow: Install → Explore codebase → Make code changes → Enterprise workflows → Version control
  - Essential controls: Enter (send), Shift+Enter (multiline), Shift+Tab (switch modes), ? (shortcuts), Ctrl+C (exit)
  - Slash commands: `/review`, `/settings`, `/model`, `/mcp`, `/help`
  - Transparent review process — Droid shows changes for approval before applying
- **What Users Learn**: Basic daily usage, how to interact with the TUI, approval workflows
- **Prerequisites**: Installation (Overview)
- **Connections**: Leads to AGENTS.md, Common Use Cases, Configuration

#### 1.3 How to Talk to a Droid (Prompting Guide)
- **Source**: `/cli/getting-started/how-to-talk-to-a-droid`
- **Key Concepts**:
  - Core principles: Be explicit, provide context upfront, choose approach (planning vs doing), define success criteria
  - Writing effective prompts: State goal first, include files/commands, mention related code, explain how to test
  - Managing context: Use AGENTS.md, mention specific files with `@filename`, set change boundaries, reference URLs
  - Common workflows: Understanding code, implementing features, fixing bugs, code review, refactoring
  - Session management: Start fresh when context gets cluttered, break work into phases
  - Advanced techniques: TDD approach, plan-driven development
  - Anti-patterns: Vague requests ("make it better"), not providing file paths, making droid guess
- **What Users Learn**: How to communicate effectively with Droid for optimal results
- **Prerequisites**: Quickstart
- **Connections**: Spec Mode, AGENTS.md, Code Review

#### 1.4 AGENTS.md
- **Source**: `/cli/configuration/agents-md`
- **Key Concepts**:
  - Purpose: Briefing packet for AI agents — build/test commands, architecture, conventions, gotchas
  - Cross-agent compatibility: Works with Cursor, Aider, Gemini CLI, Jules, Codex, Zed, etc.
  - Discovery hierarchy: CWD → parent dirs → sub-folders → `~/.factory/AGENTS.md`
  - Common sections: Build & Test, Architecture Overview, Security, Git Workflows, Conventions & Patterns
  - Best practices: ≤150 lines, concrete commands in backticks, update alongside code, one source of truth
  - How agents use it: Ingestion → Planning → Tool selection → Validation
  - Recovery playbook for agent drift: Tighten spec, salvage good, restart clean, take over
- **What Users Learn**: How to document project context so Droid works correctly every time
- **Prerequisites**: Basic Droid usage (Quickstart)
- **Connections**: Spec Mode, Auto-Run, Power User guide, Skills

### INTERMEDIATE LEVEL

#### 1.5 Code Review
- **Source**: `/cli/features/code-review`
- **Key Concepts**:
  - `/review` slash command — interactive workflow
  - 4 review types: Against base branch (PR-style), Uncommitted changes, Specific commit, Custom instructions
  - Severity levels: P0 (critical) → P3 (nice-to-have)
  - Bug detection criteria: 8 strict criteria (meaningful impact, actionable, introduced in changes, etc.)
  - Output format: Title, explanation, file/line, priority, suggested fix, overall assessment
  - CI/CD integration via `droid exec`
- **What Users Learn**: How to use AI-powered code review effectively
- **Prerequisites**: Basic Droid usage, Git knowledge
- **Connections**: Prompting guide, CI/CD automation

#### 1.6 Specification Mode
- **Source**: `/cli/user-guides/specification-mode`
- **Key Concepts**:
  - Activated via **Shift+Tab** — explore/plan first, code second
  - 4-phase workflow: Describe feature → Droid creates spec → Review/approve → Implementation
  - Analysis phase is read-only (safety guarantee — cannot edit/create/delete files)
  - Writing effective requests: Focus on outcomes, include constraints, reference existing patterns
  - Approval options: Manual, Auto-Run Low/Medium/High, or keep iterating
  - Can save specs as Markdown to `.factory/docs`
  - AGENTS.md integration for consistent conventions
  - Breaking down large features into phases
- **What Users Learn**: Plan-before-code workflow for complex features
- **Prerequisites**: Prompting guide, AGENTS.md
- **Connections**: Auto-Run, Large Features, Power User

#### 1.7 Auto-Run Mode
- **Source**: `/cli/user-guides/auto-run`
- **Key Concepts**:
  - 3 autonomy levels: Low (file edits + read-only commands), Medium (+ reversible commands), High (all non-blocked)
  - Risk classification: Low/Medium/High per command
  - Safety interlocks: Dangerous patterns always require confirmation (rm -rf /, dd, command substitution)
  - Enabling: Shift+Tab cycle (Normal → Spec → Auto Low → Medium → High → Normal)
  - Persistent preference saved in settings
  - Allowlist expansion: Approve once, auto-run future occurrences
- **What Users Learn**: How to balance automation speed with safety
- **Prerequisites**: Basic Droid usage, Spec Mode awareness
- **Connections**: Spec Mode (approval options), Large Features

#### 1.8 Choosing Your Model
- **Source**: `/cli/user-guides/choosing-your-model`
- **Key Concepts**:
  - Stack rank (Feb 2026): Claude Opus 4.6 > Opus 4.6 Fast > Opus 4.5 > GPT-5.1-Codex-Max > Sonnet 4.5 > GPT-5.3-Codex > ...
  - Match model to job: Deep planning → Opus; Daily dev → Sonnet; Boilerplate → Haiku/Droid Core; CI/CD → Haiku/Droid Core
  - Mid-session switching via `/model` — preserves chat history, cross-provider transcript conversion
  - Reasoning effort settings: Off/Low/Medium/High/Max/Extra High depending on model
  - BYOK (Bring Your Own Keys) for own API accounts
  - Open-source models: Droid Core (GLM-5, GLM-4.7, Kimi K2.5, MiniMax M2.5) for air-gapped/cost-sensitive
- **What Users Learn**: How to select and switch models for optimal cost/quality
- **Prerequisites**: Basic Droid usage
- **Connections**: Custom Droids (model selection), Mixed Models

#### 1.9 Become a Power User
- **Source**: `/cli/user-guides/become-a-power-user`
- **Key Concepts**:
  - 4 power features that compound:
    1. **IDE Plugin**: Real-time context awareness (open files, errors, cursor position) — "Fix error" replaces detailed descriptions
    2. **Spec Mode**: Explore before coding, prevent false starts
    3. **AGENTS.md**: Preferences remembered, standards enforced
    4. **Agent Readiness**: Linters, type checkers, fast tests, pre-commit hooks for self-correction
  - Combining all four for maximum impact
- **What Users Learn**: The full power-user setup checklist
- **Prerequisites**: All beginner concepts
- **Connections**: Ties together Spec Mode, AGENTS.md, IDE integration

### ADVANCED LEVEL

#### 1.10 Custom Droids (Subagents)
- **Source**: `/cli/configuration/custom-droids`
- **Key Concepts**:
  - `.md` files in `.factory/droids/` (project) or `~/.factory/droids/` (personal)
  - YAML frontmatter: name, description, model (inherit or specific), reasoningEffort, tools (category or array)
  - Tool categories: read-only, edit, execute, web, mcp
  - Managed via `/droids` UI: Create, View, Edit, Delete, Import from Claude Code
  - Use cases: Code reviewer, security sweeper, task coordinator
  - Benefits: Faster delegation, stricter safety, context isolation, repeatable reviews
  - Project droids override personal droids when names match
- **What Users Learn**: How to create specialized, reusable AI subagents
- **Prerequisites**: Basic Droid usage, AGENTS.md, Model selection
- **Connections**: Skills, Missions, MCP

#### 1.11 Skills
- **Source**: `/cli/configuration/skills`
- **Key Concepts**:
  - Reusable capabilities as `SKILL.md` files in directories under `.factory/skills/` or `~/.factory/skills/`
  - Flexible invocation: User (`/skill-name`) and/or Droid (automatic when relevant)
  - Frontmatter: name, description, user-invocable, disable-model-invocation
  - Invocation control: Default (both), disable-model-invocation (user only), user-invocable:false (droid only)
  - Supporting files: types, schemas, checklists co-located with SKILL.md
  - Skills vs other config: Custom droids = agent config, Skills = workflow/knowledge encoding, MCP = tool connections
  - Cookbook families: Frontend, Service integration, Data querying, Internal tools, Vibe coding, AI data analyst, Product management, Browser automation
  - Best practices: Single responsibility, explicit inputs, team conventions, composable, verification section
  - Supersedes legacy `.factory/commands/` slash commands
- **What Users Learn**: How to encode team workflows and knowledge as reusable capabilities
- **Prerequisites**: Custom Droids awareness, AGENTS.md
- **Connections**: Custom Droids, MCP, Missions

#### 1.12 MCP (Model Context Protocol)
- **Source**: `/cli/configuration/mcp`
- **Key Concepts**:
  - Extends Droid with additional tools/context from external systems
  - Two server types: HTTP (remote endpoints) and Stdio (local processes)
  - Interactive manager: `/mcp` for browsing, adding, enabling/disabling, authenticating
  - Built-in registry: 40+ pre-configured servers (Linear, Sentry, Notion, Stripe, Vercel, Playwright, etc.)
  - Configuration layers: User (`~/.factory/mcp.json`) vs Project (`.factory/mcp.json`); user wins
  - OAuth tokens stored in system keyring, global across projects
  - CLI commands: `droid mcp add`, `droid mcp remove`
  - Popular servers: Sentry, Notion, Linear, Stripe, Figma, Vercel, HubSpot, MongoDB
- **What Users Learn**: How to connect Droid to external tools and services
- **Prerequisites**: Basic Droid usage, understanding of what external tools you need
- **Connections**: Skills (MCP tools available to skills), Custom Droids (mcp tool category), Missions (inherited)

#### 1.13 Hooks
- **Source**: `/cli/configuration/hooks-guide`
- **Key Concepts**:
  - User-defined shell commands at lifecycle points — deterministic, not prompt-based
  - Hook events: PreToolUse, PostToolUse, UserPromptSubmit, Notification, Stop, SubagentStop, PreCompact, SessionStart, SessionEnd
  - PreToolUse can block tool calls; PostToolUse runs after completion
  - Configuration via `/hooks` UI or settings.json
  - Matchers: Tool name strings, `*` for all, `Edit|Create` for multiple
  - Storage: User settings (global) or project (`.factory/settings.json`)
  - Use cases: Auto-formatting (prettier, gofmt), logging, notifications, file protection, compliance
  - Security: Hooks run with your credentials — review carefully, use absolute paths
  - `$FACTORY_PROJECT_DIR` for project-relative scripts
- **What Users Learn**: How to add deterministic automation to Droid's workflow
- **Prerequisites**: Understanding of Droid's tool system, shell scripting
- **Connections**: Auto-Run, Skills, Custom Droids

#### 1.14 Implementing Large Features
- **Source**: `/cli/user-guides/implementing-large-features`
- **Key Concepts**:
  - When to use: 100+ file refactors, major migrations, 30+ file features
  - 5-phase workflow: Master plan → Phase-by-phase implementation → Frequent commits/PRs → Incremental validation → Plan updates
  - Master planning with Spec Mode: Break into 4-6 phases, map dependencies, plan testing, assess risks
  - Fresh sessions per phase with reference to master plan document
  - Commit frequently, create phase-specific PRs
  - Validation: Test each phase independently, use feature flags, automated testing at boundaries
  - Recovery: Immediate rollback, issue analysis, plan adjustment, stakeholder communication
- **What Users Learn**: Systematic workflow for massive multi-phase projects
- **Prerequisites**: Spec Mode, Auto-Run, Git proficiency, AGENTS.md
- **Connections**: Spec Mode, Missions (alternative for even larger work)

#### 1.15 Missions (Research Preview)
- **Source**: `/cli/features/missions`
- **Key Concepts**:
  - Structured approach for large, multi-feature work with orchestration layer
  - Access via `/missions` command
  - Workflow: Enter mission → Collaborative planning → Build features/milestones → Skills leveraged/developed → Mission Control
  - Planning phase is most critical — determines execution success
  - Validation: Workers run at end of each milestone
  - Cost estimation: total runs ≈ #features + 2 × #milestones
  - Good for: Full-stack development, research, brownfield migrations, ambitious prototypes
  - Mission Control: Orchestration view, intervening/redirecting, managing stuck workers
  - Intervening patterns: Frozen mission, slow worker, stuck milestone, direction change
  - "Project management of agents" — new skill paradigm
  - Configuration inheritance: MCP, skills, hooks, custom droids, AGENTS.md all carry over
  - Research preview: Open questions about parallelization, correctness, cost/quality tradeoffs
- **What Users Learn**: How to orchestrate multi-agent work for complex projects
- **Prerequisites**: All intermediate concepts + Custom Droids + Skills
- **Connections**: Spec Mode, Large Features, Custom Droids, Skills

---

## 2. Natural Learning Progression

### Phase 1: Getting Started (Days 1-2)
1. **Overview & Installation** — Install and run droid for the first time
2. **Quickstart** — Complete the 5-step tutorial, learn essential controls
3. **How to Talk to a Droid** — Learn prompting patterns for better results

### Phase 2: Project Setup (Days 3-5)
4. **AGENTS.md** — Document your project conventions
5. **Code Review** — Use `/review` for AI-powered code review
6. **Choosing Your Model** — Understand model selection and switching

### Phase 3: Workflow Optimization (Week 2)
7. **Specification Mode** — Plan before coding for complex features
8. **Auto-Run Mode** — Configure appropriate autonomy levels
9. **Become a Power User** — Install IDE plugin, set up agent readiness

### Phase 4: Advanced Configuration (Week 3)
10. **MCP** — Connect external tools (Jira, Notion, Sentry, etc.)
11. **Custom Droids** — Create specialized subagents
12. **Skills** — Encode team workflows as reusable capabilities
13. **Hooks** — Add deterministic automation to lifecycle events

### Phase 5: Scaling Up (Week 4+)
14. **Implementing Large Features** — Multi-phase project methodology
15. **Missions** — Orchestrated multi-agent work (research preview)

---

## 3. Key Concepts Needing Dedicated Lessons

### Foundational Concepts
1. **The Droid CLI Interface** — TUI navigation, modes, keyboard shortcuts, slash commands
2. **The Approval Workflow** — How Droid proposes changes, diff viewer, accept/reject
3. **Effective Prompting** — Being specific, providing context, defining success criteria
4. **AGENTS.md Fundamentals** — Writing your first project briefing document

### Core Workflows
5. **Code Review Workflow** — All 4 review types, understanding severity levels
6. **Spec Mode Workflow** — When to use it, how to write effective requests, approval options
7. **Auto-Run & Risk Management** — Understanding autonomy levels, risk classification, safety interlocks
8. **Model Selection Strategy** — Matching models to tasks, reasoning effort, cost optimization

### Configuration & Customization
9. **MCP Setup & Integration** — Adding servers, OAuth, HTTP vs Stdio
10. **Building Custom Droids** — YAML frontmatter, tool categories, model selection, examples
11. **Creating Skills** — SKILL.md format, invocation control, best practices
12. **Hooks & Lifecycle Automation** — Events, matchers, security considerations

### Advanced Workflows
13. **Large Feature Methodology** — Master planning, phased implementation, validation
14. **Missions & Orchestration** — Planning, Mission Control, intervention patterns
15. **Power User Integration** — Combining IDE plugin + Spec Mode + AGENTS.md + Agent Readiness

---

## 4. Feature Relationships & Dependencies

```
                    ┌─────────────┐
                    │  Overview   │
                    │  & Install  │
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │  Quickstart │
                    └──────┬──────┘
                           │
              ┌────────────┼────────────┐
              │            │            │
      ┌───────▼──────┐ ┌──▼──────┐ ┌───▼────────┐
      │  Prompting   │ │AGENTS.md│ │Model Select│
      │  Guide       │ │         │ │            │
      └───────┬──────┘ └──┬──────┘ └───┬────────┘
              │            │            │
        ┌─────┴────────────┴────────────┘
        │
  ┌─────▼─────┐  ┌──────────┐  ┌──────────┐
  │Code Review│  │Spec Mode │  │ Auto-Run │
  └───────────┘  └────┬─────┘  └────┬─────┘
                      │             │
               ┌──────┴─────────────┴──────┐
               │      Power User Guide     │
               └────────────┬──────────────┘
                            │
        ┌───────────┬───────┼───────┬───────────┐
        │           │       │       │           │
   ┌────▼───┐  ┌───▼──┐ ┌──▼──┐ ┌──▼────┐ ┌───▼────────┐
   │  MCP   │  │Custom│ │Skills│ │ Hooks │ │Large       │
   │        │  │Droids│ │      │ │       │ │Features    │
   └────┬───┘  └───┬──┘ └──┬──┘ └───────┘ └──┬─────────┘
        │          │       │                   │
        └──────────┴───────┴───────────────────┘
                           │
                    ┌──────▼──────┐
                    │  Missions   │
                    │  (Advanced) │
                    └─────────────┘
```

### Key Dependency Chains:
- **Installation → Quickstart → Prompting → Everything else**
- **AGENTS.md** is foundational — enhances Spec Mode, Skills, Missions, and general usage
- **Spec Mode → Auto-Run** (approval options include auto-run levels)
- **Spec Mode → Large Features → Missions** (increasing scale of planning)
- **Custom Droids + Skills + MCP** all feed into **Missions** (configuration inheritance)
- **Hooks** are standalone but complement Auto-Run and CI/CD workflows
- **Model Selection** impacts Custom Droids (model field) and general efficiency

### Feature Interaction Map:
| Feature | Enhances | Enhanced By |
|---------|----------|-------------|
| AGENTS.md | All features | Power User guide |
| Spec Mode | Large Features, Missions | AGENTS.md, IDE Plugin |
| Auto-Run | Spec Mode (post-approval), Large Features | Risk understanding |
| Custom Droids | Missions, delegation | Model selection, tool categories |
| Skills | Missions, Custom Droids | AGENTS.md, MCP |
| MCP | Skills, Custom Droids, Missions | OAuth, external tools |
| Hooks | Auto-Run, CI/CD | Shell scripting |
| Missions | Everything (inherits all config) | Custom Droids, Skills, MCP, Hooks |
| Code Review | Git workflow | AGENTS.md conventions |
| IDE Plugin | All interactions | VSCode |
