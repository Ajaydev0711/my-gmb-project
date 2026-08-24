import express from 'express';
import { integrationStatus, PLANS, config } from '../config.js';
import { db } from '../db.js';
import { signToken, verifyToken, attachUser, requireAuth, requireAdmin } from '../auth.js';
import { demoPerformance, demoKeywordBreakdown, demoReviewsFor, demoPosts, hash } from '../data/demo.js';
import { heatmap, rankHistory, competitors } from '../services/serp.js';
import { generateContent, replyForReview } from '../services/ai.js';
import * as gbp from '../services/gbp.js';
import { reviewQR } from '../services/qr.js';
import jwt from 'jsonwebtoken';

const router = express.Router();
router.use(attachUser);

const isLive = (u) => Boolean(u && !u.isDemo && u.gbpRefreshToken);

// ---- Public ----
router.get('/status', (req, res) => res.json({ integrations: integrationStatus() }));
router.get('/plans', (req, res) => res.json({ plans: Object.values(PLANS) }));

// ---- Auth ----
router.post('/auth/register', (req, res) => {
  const { email, name, password } = req.body || {};
  if (!email || !password || password.length < 6) return res.status(400).json({ error: 'Email and a 6+ char password required.' });
  try { const u = db.createUser({ email, name: name || email.split('@')[0], password }); res.status(201).json({ token: signToken(u), user: db.publicUser(u) }); }
  catch (e) { res.status(400).json({ error: e.message }); }
});

router.post('/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const u = db.getUserByEmail(email || '');
  if (!u || !db.verifyPassword(u, password || '')) return res.status(401).json({ error: 'Invalid email or password.' });
  if (u.status === 'suspended') return res.status(403).json({ error: 'Account suspended. Contact your administrator.' });
  res.json({ token: signToken(u), user: db.publicUser(u) });
});

router.get('/auth/me', requireAuth, (req, res) => res.json({ user: db.publicUser(req.user), plan: PLANS[req.user.plan] }));

// ---- GBP OAuth (per-user connect) ----
router.get('/auth/google', requireAuth, (req, res) => {
  if (!config.gbp.configured) return res.status(400).send('GBP OAuth not configured.');
  const state = jwt.sign({ uid: req.user.id }, config.jwtSecret, { expiresIn: '10m' });
  res.redirect(gbp.authUrl(state));
});

router.get('/gbp/callback', async (req, res) => {
  try {
    const payload = verifyToken(req.query.state);
    if (!payload) throw new Error('Invalid state.');
    const tokens = await gbp.exchangeCode(req.query.code);
    db.setGbpToken(payload.uid, tokens.refresh_token || db.getUser(payload.uid)?.gbpRefreshToken || '');
    try { const locs = await gbp.importLocations(tokens.refresh_token); db.setUserLocations(payload.uid, locs); } catch { /* approval pending */ }
    res.redirect(`${config.clientUrl}/#/app/locations?connected=1`);
  } catch (e) { res.status(502).send('Connect failed: ' + e.message); }
});

router.post('/sync', requireAuth, async (req, res) => {
  if (!isLive(req.user)) return res.status(400).json({ error: 'Connect a Google account first.' });
  try {
    const locs = await gbp.importLocations(req.user.gbpRefreshToken);
    const existing = Object.fromEntries(db.listLocations(req.user.id).map((l) => [l.id, l.keyword]));
    locs.forEach((l) => { if (existing[l.id]) l.keyword = existing[l.id]; });
    const saved = db.setUserLocations(req.user.id, locs);
    res.json({ locations: saved, count: saved.length });
  } catch (e) { res.status(502).json({ error: e.message + ' — GBP API access approval may still be pending.' }); }
});

// ---- Locations (scoped) ----
router.get('/locations', requireAuth, (req, res) => res.json({ locations: db.listLocations(req.user.id) }));

router.post('/locations', requireAuth, (req, res) => {
  const limit = PLANS[req.user.plan]?.maxLocations || 1;
  if (db.listLocations(req.user.id).length >= limit) return res.status(403).json({ error: `Your ${req.user.plan} plan allows ${limit} location(s). Upgrade to add more.` });
  const { name, business, category, address, lat, lng, keyword } = req.body || {};
  if (!name || lat == null || lng == null || !keyword) return res.status(400).json({ error: 'name, lat, lng and keyword are required.' });
  const loc = { id: 'loc_' + Date.now().toString(36), ownerId: req.user.id, business: business || name, category: category || '', address: address || '', lat: +lat, lng: +lng, keyword, rating: +(4 + Math.random()).toFixed(1), reviews: Math.round(Math.random() * 100), gbpName: '', perfName: '' };
  db.addLocation(loc); res.status(201).json({ location: loc });
});

router.post('/locations/:id/update', requireAuth, (req, res) => {
  const fields = {}; ['keyword', 'business', 'category', 'address'].forEach((k) => { if (req.body[k] != null) fields[k] = req.body[k]; });
  const loc = db.updateLocation(req.params.id, req.user.id, fields);
  if (!loc) return res.status(404).json({ error: 'Location not found.' });
  res.json({ location: loc });
});

function need(req, res) { const l = db.getLocation(req.params.id); if (!l || l.ownerId !== req.user.id) { res.status(404).json({ error: 'Location not found.' }); return null; } return l; }

router.get('/locations/:id/dashboard', requireAuth, async (req, res) => {
  const loc = need(req, res); if (!loc) return; const u = req.user;
  try {
    let performance, keywords, mode = 'demo';
    if (isLive(u) && loc.gbpName) { const [p, k] = await Promise.all([gbp.performance(u.gbpRefreshToken, loc.perfName), gbp.keywordImpressions(u.gbpRefreshToken, loc.perfName)]); performance = { ...p, reviews: loc.reviews, rating: loc.rating }; keywords = k; mode = 'live'; }
    else { performance = demoPerformance(loc); keywords = demoKeywordBreakdown(loc); }
    let s = hash(loc.id + 'score') % 2147483647; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const factors = [['Reviews', 78 + rnd() * 18], ['GBP completeness', 70 + rnd() * 25], ['Content / posts', 55 + rnd() * 30], ['Local SEO', 60 + rnd() * 30], ['Competitors', 58 + rnd() * 30], ['Reputation', 80 + rnd() * 15]].map(([n, v]) => [n, Math.round(v)]);
    const score = Math.round(factors.reduce((a, f) => a + f[1], 0) / factors.length);
    const pending = demoReviewsFor(loc.id).filter((r) => r.sentiment !== 'pos').length;
    res.json({ performance, keywords, growth: { score, factors }, recommendations: [
      { icon: '📝', title: 'Publish a new post', sub: 'Stay visible — generate one in AI Studio.' },
      { icon: '⭐', title: 'Collect more reviews', sub: 'Send review requests via Magic QR.' },
      { icon: '✦', title: `Reply to ${pending} pending reviews`, sub: 'Let AI draft on-brand replies.' },
    ], mode });
  } catch (e) { res.status(502).json({ error: e.message }); }
});

router.get('/locations/:id/reviews', requireAuth, async (req, res) => {
  const loc = need(req, res); if (!loc) return; const u = req.user;
  try {
    let reviews; if (isLive(u) && loc.gbpName) reviews = await gbp.listReviews(u.gbpRefreshToken, loc.gbpName); else reviews = demoReviewsFor(loc.id);
    const out = []; for (const r of reviews) { const reply = r.existingReply || (await replyForReview(loc, r, req.query.provider || 'openai')); out.push({ ...r, sent: r.sentiment || (r.rating >= 4 ? 'pos' : r.rating >= 3 ? 'neu' : 'neg'), reply }); }
    res.json({ reviews: out, mode: isLive(u) && loc.gbpName ? 'live' : 'demo' });
  } catch (e) { res.status(502).json({ error: e.message }); }
});

router.post('/reviews/reply', requireAuth, async (req, res) => {
  const u = req.user; const { locationId, reviewId, comment } = req.body || {}; const loc = db.getLocation(locationId);
  try { if (isLive(u) && loc?.gbpName && reviewId) { await gbp.replyToReview(u.gbpRefreshToken, loc.gbpName, reviewId, comment); return res.json({ published: true, mode: 'live' }); } res.json({ published: false, mode: 'demo', note: 'Connect GBP to publish live.' }); }
  catch (e) { res.status(502).json({ error: e.message }); }
});

router.get('/locations/:id/posts', requireAuth, async (req, res) => {
  const loc = need(req, res); if (!loc) return; const u = req.user;
  try { let posts; if (isLive(u) && loc.gbpName) posts = await gbp.listPosts(u.gbpRefreshToken, loc.gbpName); else posts = [...db.getPosts(loc.id), ...demoPosts]; res.json({ posts, mode: isLive(u) && loc.gbpName ? 'live' : 'demo' }); }
  catch (e) { res.status(502).json({ error: e.message }); }
});

router.post('/posts', requireAuth, async (req, res) => {
  const u = req.user; const { locationId, type, text, when, cta } = req.body || {}; const loc = db.getLocation(locationId); if (!loc) return res.status(404).json({ error: 'Location not found.' });
  try { if (isLive(u) && loc.gbpName) return res.json(await gbp.publishPost(u.gbpRefreshToken, loc.gbpName, { summary: text, cta })); const post = { type: type || 'Update', status: 'Scheduled', when: when || 'Scheduled', text }; db.addPost(loc.id, post); res.json({ published: false, mode: 'demo', post }); }
  catch (e) { res.status(502).json({ error: e.message }); }
});

router.get('/locations/:id/qr', requireAuth, async (req, res) => { const loc = need(req, res); if (!loc) return; try { const { link, dataUrl } = await reviewQR(loc); res.json({ link, dataUrl, stats: { sent: 148, collected: 37, conversion: 25 } }); } catch (e) { res.status(502).json({ error: e.message }); } });

router.post('/content', requireAuth, async (req, res) => {
  const { provider, type, locationId, tone, extra } = req.body || {}; const loc = locationId ? db.getLocation(locationId) : null;
  try { res.json(await generateContent({ provider: provider || 'openai', type: type || 'post', business: loc?.business || 'Your Business', category: loc?.category || '', city: loc?.address || '', keyword: loc?.keyword || '', tone, extra })); }
  catch (e) { res.status(502).json({ error: e.message }); }
});

router.get('/locations/:id/heatmap', requireAuth, async (req, res) => {
  const loc = need(req, res); if (!loc) return;
  const size = Math.min(13, Math.max(3, Number(req.query.size) || 7)), spacingKm = Math.min(5, Math.max(0.2, Number(req.query.spacing) || 1.0));
  try { const out = await heatmap(loc, { size, spacingKm }); const c = out.cells.find((x) => x.row === Math.floor(size / 2) && x.col === Math.floor(size / 2)); if (c) db.saveRankPoint(loc.id, c.rank); res.json(out); }
  catch (e) { res.status(502).json({ error: e.message }); }
});
router.get('/locations/:id/rank', requireAuth, async (req, res) => { const loc = need(req, res); if (!loc) return; try { res.json(await rankHistory(loc, db.getRankHistory(loc.id), Number(req.query.days) || 30)); } catch (e) { res.status(502).json({ error: e.message }); } });
router.get('/locations/:id/competitors', requireAuth, async (req, res) => { const loc = need(req, res); if (!loc) return; try { res.json(await competitors(loc)); } catch (e) { res.status(502).json({ error: e.message }); } });

// ---- Admin ----
router.get('/admin/overview', requireAuth, requireAdmin, (req, res) => {
  const clients = db.listClients();
  res.json({ totalClients: clients.length, active: clients.filter((c) => c.status === 'active').length, suspended: clients.filter((c) => c.status === 'suspended').length, connected: clients.filter((c) => c.gbpConnected).length, byPlan: { free: clients.filter((c) => c.plan === 'free').length, pro: clients.filter((c) => c.plan === 'pro').length, agency: clients.filter((c) => c.plan === 'agency').length }, mrr: clients.reduce((a, c) => a + (PLANS[c.plan]?.price || 0), 0) });
});
router.get('/admin/clients', requireAuth, requireAdmin, (req, res) => res.json({ clients: db.listClients() }));
router.get('/admin/clients/:id', requireAuth, requireAdmin, (req, res) => {
  const u = db.getUser(req.params.id); if (!u || u.role !== 'client') return res.status(404).json({ error: 'Client not found.' });
  res.json({ client: db.publicUser(u), locations: db.listLocations(u.id), plan: PLANS[u.plan] });
});
router.post('/admin/clients/:id/plan', requireAuth, requireAdmin, (req, res) => { const c = db.setPlan(req.params.id, req.body.plan); if (!c) return res.status(400).json({ error: 'Invalid plan.' }); res.json({ client: c }); });
router.post('/admin/clients/:id/status', requireAuth, requireAdmin, (req, res) => { const c = db.setStatus(req.params.id, req.body.status === 'suspended' ? 'suspended' : 'active'); if (!c) return res.status(404).json({ error: 'Client not found.' }); res.json({ client: c }); });

export default router;
