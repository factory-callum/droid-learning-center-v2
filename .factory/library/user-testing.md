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
- Responsive components can render both desktop and mobile markup in jsdom (hidden via CSS only), so tests should scope queries (`within(...)`) or use specific containers to avoid duplicate-element false failures.
