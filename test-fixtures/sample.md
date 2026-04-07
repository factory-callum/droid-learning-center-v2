# Getting Started with Droid

Learn how to set up and configure your Droid environment for maximum productivity.

## Installation

First, install Droid using the package manager:

```bash
npm install -g @factory/droid
```

After installation, verify it works:

```typescript
import { Droid } from '@factory/droid';

const droid = new Droid({ apiKey: process.env.DROID_KEY });
console.log(droid.version);
```

> [tip] Make sure you have Node.js 18 or later installed before proceeding.

## Configuration

Create a `.droidrc` file in your project root:

```json
{
  "model": "claude-opus",
  "temperature": 0.7
}
```

> [warning] Never commit your API key to version control. Use environment variables instead.

## Key Features

- **Auto-completion**: Smart code suggestions
- **Code review**: Automated review with inline comments
- *Real-time collaboration*: Work together seamlessly
- Use `droid init` to initialize a new project

| Feature | Free | Pro |
|---------|------|-----|
| Completions | 100/day | Unlimited |
| Reviews | 10/day | Unlimited |
| Models | GPT-4 | All models |

## Your First Command

1. Open your terminal
2. Run `droid start`
3. Follow the prompts
4. Enjoy your new workflow

> [info] You can customize the startup behavior in your settings.

[quiz]
Q: What command initializes a new Droid project?
A: droid start
*A: droid init
A: droid new
A: droid create
E: The `droid init` command creates a new `.droidrc` configuration file in your project root.
[/quiz]

[quiz]
Q: Which Node.js version is required?
A: Node.js 14
A: Node.js 16
*A: Node.js 18
A: Node.js 20
E: Droid requires Node.js 18 or later for full ES module support.
[/quiz]

## Special Characters & Emoji

Droid supports unicode: café, naïve, résumé 🚀

Use the → arrow keys to navigate, and press ⌘+K for the command palette.

HTML entities like &amp; and &lt;script&gt; are handled safely.
