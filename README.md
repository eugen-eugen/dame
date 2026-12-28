# Checkers

> An offline-capable browser game of checkers (American checkers / English draughts) for two
> players, at one device or on two devices connected through a shareable room link.

---
## Repository Layout

The layout mirrors the [puzzle](https://github.com/eugen-eugen/puzzle) project:

| Directory | Purpose |
|-----------|---------|
| `client/` | Browser app (plain ES modules, bundled by Vite, tested with Vitest) |
| `server/` | Cloudflare Worker + Durable Object built on the [multiplay](https://github.com/eugen-eugen/multiplay) library |
| `bot/` | Python Playwright bot playing random legal moves through the user interface |
| `docs/specbook/` | Specification (requirements and architecture) in SpecBook format |

The rule engine lives in `client/js/logic/` as a pure module without DOM or network access, and the
server imports it through a relative path, so client and server judge every move with the same code.

---
## Getting Started

### JavaScript formatting

From the repository root, run `npm install` once, then `npm run format` to format JavaScript
and `npm run lint` to check the 120-character line limit and braces on `if` bodies. Prettier's
120-character print width is a target, so lines that remain too long must be shortened manually.
ESLint reports missing braces, which must also be added manually.
Existing JavaScript may need these fixes before `npm run lint` passes.

In VS Code, install the recommended Prettier and ESLint extensions to format JavaScript with
the project configuration and see lint violations in the editor.

### Client

```bash
cd client
npm install
npm run dev      # development server
npm test         # unit tests
npm run build    # production build into client/dist
```

### Server

```bash
cd server
npm install
npm test           # unit tests
npx wrangler dev   # local Worker with Durable Objects and KV
```

### Bot

```bash
cd bot
python -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
playwright install chromium
```

---
## License

MIT, see `LICENSE`.
