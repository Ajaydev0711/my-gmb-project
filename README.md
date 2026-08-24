# M4b Local — GBP Automation SaaS (React + Node)

Multi-tenant platform. Clients **register**, get their **own dashboard**, connect
their **Google Business Profile**, and manage it (heat map, rank tracking,
reviews, posts, Magic QR, AI content). You (admin) manage all clients — plans,
access, and see each client's businesses — from an **admin console**.

```
m4b-saas/
  server/   Node + Express API (auth, roles, plans, GBP, SERP, AI)
  client/   React (Vite) — landing, auth, client dashboard, admin console
```

## Run locally (2 terminals)

Terminal 1 — API:
```bash
cd server
npm install
npm start            # http://localhost:4000
```

Terminal 2 — React:
```bash
cd client
npm install
npm run dev          # http://localhost:5173  (proxies /api to :4000)
```

Open **http://localhost:5173**.

- **Admin login:** admin@made4brand.in / (ADMIN_PASSWORD in server/.env)
- **Demo client:** demo@made4brand.in / demo123
- Or click **Get started** to register a new client.

Everything runs on demo data with the keys already in `server/.env`
(SerpApi + Gemini live; GBP needs Google approval — see DEPLOYMENT.md).

## Sections

Client: Dashboard · Locations · Reviews · Posts · Magic QR · AI Studio ·
Heat Map · Rank Tracking · Competitors · Plan & Billing
Admin: Overview · Clients · Client detail (their businesses) · Plans

See **DEPLOYMENT.md** to go live on your own server.
