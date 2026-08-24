# Deploying M4b Local to your server

The app is **React (Vite) + Node (Express)**. In production the Node server
serves both the API and the built React app, so you run **one process**.
You need a **VPS / Node host** (Hostinger VPS, DigitalOcean, etc.) — shared PHP
hosting will not run Node.

---

## 1. Prerequisites

- A VPS with **Node.js 18+** and a domain pointing to it (e.g. gmb.yourdomain.com)
- SSH access
- Your API keys (SerpApi, Gemini/OpenAI) and Google OAuth credentials

## 2. Configure the server

Copy the repo to the VPS, then:

```bash
cd server
cp .env.example .env
nano .env
```

Set at least:

```
PORT=4000
PUBLIC_BASE_URL=https://gmb.yourdomain.com
CLIENT_URL=https://gmb.yourdomain.com
JWT_SECRET=<long random string>
ADMIN_EMAIL=you@youragency.com
ADMIN_PASSWORD=<strong password>

SERPAPI_KEY=<your serpapi key>
GEMINI_API_KEY=<your gemini key>
GEMINI_MODEL=gemini-2.5-flash
OPENAI_API_KEY=<optional>

GBP_CLIENT_ID=<oauth client id>
GBP_CLIENT_SECRET=<oauth client secret>
GBP_REDIRECT_URI=https://gmb.yourdomain.com/api/gbp/callback
```

## 3. Build the React client and hand it to the server

```bash
cd ../client
npm install
npm run build            # produces client/dist
cp -r dist ../server/public
```

The server auto-serves `server/public` (the built app) + the API.

## 4. Run it

```bash
cd ../server
npm install
npm install -g pm2
pm2 start server.js --name m4b-local
pm2 save && pm2 startup     # keep it running after reboot
```

App is now on `http://<vps-ip>:4000`.

## 5. Put it behind your domain (nginx + HTTPS)

`/etc/nginx/sites-available/m4b`:

```nginx
server {
  server_name gmb.yourdomain.com;
  location / {
    proxy_pass http://127.0.0.1:4000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

```bash
ln -s /etc/nginx/sites-available/m4b /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
apt install certbot python3-certbot-nginx -y
certbot --nginx -d gmb.yourdomain.com     # free SSL
```

## 6. Google Cloud setup (for the "Connect Google Business Profile" flow)

1. **Enable APIs** in your project (gmb-api-506306):
   My Business Account Management API, My Business Business Information API,
   Business Profile Performance API. After GBP access approval, also the
   Google My Business API (reviews/posts).
2. **Request GBP API access** — submit the form
   (https://support.google.com/business/workflow/16726127). Approval unlocks
   quota; until then real profile data returns 429 and the app shows demo data.
3. **OAuth consent screen** — add scope `.../auth/business.manage`, and add each
   client's email under **Test users** (up to 100). For unlimited public
   clients, submit the app for OAuth verification.
4. **Credentials → OAuth client → Authorized redirect URIs**, add:
   `https://gmb.yourdomain.com/api/gbp/callback`
   (and `http://localhost:4000/api/gbp/callback` for local testing).

## 7. First login

- Admin: the `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`.
- Clients register themselves at `/#/register`, then click
  **Connect Google Business Profile** on their dashboard.

## 8. Updating later

```bash
cd client && npm run build && cp -r dist ../server/public
pm2 restart m4b-local
```

## Notes for going fully production

- Data is stored in `server/src/data/store.json`. For scale, move to
  PostgreSQL/MySQL (users, locations, tokens, rank history).
- Add a payment gateway (Razorpay/Stripe) on the plan-change flow.
- Add email verification + password reset.
- Rotate any secrets that were shared during development.
