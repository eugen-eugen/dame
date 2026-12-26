# Deployment Setup

The checkers game deploys at zero running cost: the client is served by
GitHub Pages from the `release` branch, the server runs on the Cloudflare
free tier.

## One-time Setup

1. **GitHub Pages**: in the repository settings, set the Pages source to the
   `release` branch (root). The first push to `main` creates that branch and
   publishes the built client; the site then lives at
   `https://<user>.github.io/<repository>/`.

2. **KV namespace**: create the room registry and enter its id in
   `server/wrangler.toml` (replacing the placeholder):

   ```sh
   cd server
   npx wrangler kv namespace create ROOM_REGISTRY
   ```

## Deploying the Server

The Worker deploys manually from `server/`:

```sh
cd server
npx wrangler deploy
```

Before deploying, point the client's server URL at the production Worker:
edit `DEFAULT_SERVER_URL` in `client/js/comm/server-config.js` to the Worker
URL printed by `wrangler deploy` (of the form
`https://checkers.<account>.workers.dev`), then let the workflow publish the
rebuilt client. During development the `?server=` URL parameter overrides
the default, so a local `wrangler dev` server needs no code change.

## Continuous Integration

`.github/workflows/build-and-deploy.yml` runs the client and server tests on
Node 24 on every push to `main`, builds the client, and force-pushes
`client/dist` to the `release` branch, which GitHub Pages serves.