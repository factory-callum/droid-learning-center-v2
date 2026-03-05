# User Testing

Testing surface, tools, setup steps, and known quirks for manual validation.

---

## Testing Surface
- **Web application**: Next.js dev server on `http://localhost:3100`
- **Pages to test**: Landing (/), Tracks (/tracks), Lessons (/tracks/[track]/[lesson]), Login (/login), Profile (/profile), 404 (any invalid URL)
- **Interactive elements**: Quiz, ExpandableExample, CalloutBox (static), CodeBlock, completion toggle, sidebar navigation, auth forms

## Tools
- **agent-browser**: Available. Use for visual testing, navigation flows, responsive testing, interactive element verification
- **curl**: Available (v8.7.1). Use for page load checks, status code verification, health checks
- **Vitest**: Available via npx (v4.0.18). Use for component unit tests

## Setup
1. Start dev server: `export PATH="/opt/homebrew/bin:$PATH" && cd /Users/callummiles/Documents/code/droid-learning-center-v2 && PORT=3100 npx next dev --port 3100`
2. Health check: `curl -sf http://localhost:3100`
3. Stop server: `lsof -ti :3100 | xargs kill -9`

## Auth Testing
- Login with any email to get authenticated state
- Mock SSO: clicks authenticate with predefined identity
- localStorage auth key: `dlc-auth`
- localStorage progress key: `dlc-progress`
- Clear localStorage to reset all auth + progress state

## Known Quirks
- Port 3000 is occupied (another project). Always use port 3100.
- Node.js requires PATH="/opt/homebrew/bin:$PATH" prefix in all commands
- `agent-browser` does not support a `launch` subcommand; use `agent-browser --session "<id>" open <url>` and `agent-browser --session "<id>" set viewport <width> <height>`.
- Responsive components can render both desktop and mobile markup in jsdom (hidden via CSS only), so tests should scope queries (`within(...)`) or use specific containers to avoid duplicate-element false failures.
- In headless `agent-browser`, `navigator.clipboard.readText()` can be blocked; for copy assertions, validate by observing UI copied-state and/or instrumenting `clipboard.writeText` in-session.
- During browser validation, Track progress updates can emit non-blocking React hydration mismatch warnings because server-rendered 0% differs from client localStorage state; treat as known noise unless UI state is incorrect.
- During login redirect checks, browser console can intermittently show `Cannot update a component (Router) while rendering a different component (LoginForm)`; currently treated as non-blocking friction when assertions still validate correctly.
- After bulk completion changes (e.g., full-certification setup), `/profile` can briefly show a transient `Loading...` state before badges/progress settle. Wait for final rendered state before capturing assertion evidence.
- Droid Whisperer confetti is short-lived (~4s); for celebration assertions, wait for `[data-testid='confetti-container']` and capture evidence immediately.
- This workspace has sibling repos with similar names; always start the dev server from `/Users/callummiles/Documents/code/droid-learning-center-v2` (not `/Users/callummiles/Documents/code/droid-learning-center`) to avoid validating the wrong app surface/routes.

## Flow Validator Guidance: web-ui
- Use only your assigned account email and data namespace in notes/screenshots.
- Never call `localStorage.clear()` during shared runs; only remove keys in your own browser session if needed.
- Keep test artifacts scoped to your namespace (e.g., completion state notes prefixed with namespace).
- Do not modify app source code while validating flows.
- Required scope: verify only assigned assertions and capture concrete evidence (URL transitions, visible UI text/states, console status when relevant).

## Flow Validator Guidance: cli-build
- Run only read/validation commands required for assigned assertions (`next build`, `tsc`, `vitest`, `eslint`).
- Do not install new packages or modify project files during validation.
- Report exact command, exit code, and key output lines for each assertion.
