import { config, serpProvider } from '../config.js';
import { buildGrid, gridMetrics } from './geogrid.js';
import { demoRankFor, demoCompetitors } from '../data/demo.js';

const DFS = 'https://api.dataforseo.com/v3';
const SERPAPI = 'https://serpapi.com/search.json';
const NOT_FOUND = 21;

export const serpEnabled = () => config.serpapi.enabled || config.dataforseo.enabled;

// --- SerpApi (Google Maps engine) ---
async function serpapiLookup(keyword, lat, lng, businessName) {
  const url = `${SERPAPI}?engine=google_maps&type=search&q=${encodeURIComponent(keyword)}&ll=@${lat},${lng},14z&hl=en&api_key=${config.serpapi.key}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`SerpApi ${res.status}`);
  const json = await res.json();
  const items = (json.local_results || []).map((r) => ({
    title: r.title, rank_absolute: r.position,
    rating: r.rating, reviews: r.reviews,
  }));
  const idx = items.findIndex((it) => (it.title || '').toLowerCase().includes((businessName || '').toLowerCase()));
  return { rank: idx >= 0 ? items[idx].rank_absolute || idx + 1 : NOT_FOUND, items };
}

// --- DataForSEO (Google Maps live advanced) ---
function dfsAuth() {
  return 'Basic ' + Buffer.from(`${config.dataforseo.login}:${config.dataforseo.password}`).toString('base64');
}
async function dfsLookup(keyword, lat, lng, businessName) {
  const body = [{ keyword, location_coordinate: `${lat},${lng},14z`, language_code: 'en', device: 'mobile' }];
  const res = await fetch(`${DFS}/serp/google/maps/live/advanced`, {
    method: 'POST', headers: { Authorization: dfsAuth(), 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`DataForSEO ${res.status}`);
  const items = (await res.json())?.tasks?.[0]?.result?.[0]?.items || [];
  const norm = items.map((it) => ({ title: it.title, rank_absolute: it.rank_absolute, rating: it.rating?.value, reviews: it.rating?.votes_count }));
  const idx = norm.findIndex((it) => (it.title || '').toLowerCase().includes((businessName || '').toLowerCase()));
  return { rank: idx >= 0 ? norm[idx].rank_absolute || idx + 1 : NOT_FOUND, items: norm };
}

// Unified lookup — picks the active provider.
async function mapsLookup(keyword, lat, lng, businessName) {
  if (config.serpapi.enabled) return serpapiLookup(keyword, lat, lng, businessName);
  return dfsLookup(keyword, lat, lng, businessName);
}

export async function heatmap(location, { size = 7, spacingKm = 1.0 } = {}) {
  const half = Math.floor(size / 2);
  const grid = buildGrid(location.lat, location.lng, size, spacingKm);
  let cells;
  if (serpEnabled()) {
    cells = [];
    for (const p of grid) {
      try { const { rank } = await mapsLookup(location.keyword, p.lat, p.lng, location.business); cells.push({ ...p, rank }); }
      catch { cells.push({ ...p, rank: NOT_FOUND, error: true }); }
    }
  } else {
    cells = grid.map((p) => ({ ...p, rank: demoRankFor(location.id, location.keyword, p, half) }));
  }
  return { location, grid: { size, spacingKm }, cells, metrics: gridMetrics(cells, NOT_FOUND), mode: serpEnabled() ? 'live' : 'demo', provider: serpProvider() };
}

export async function centreRank(location) {
  if (serpEnabled()) return (await mapsLookup(location.keyword, location.lat, location.lng, location.business)).rank;
  return demoRankFor(location.id, location.keyword, { row: 3, col: 3 }, 3);
}

export async function rankHistory(location, history = [], days = 30) {
  const current = await centreRank(location);
  if (history.length >= 3) return { location, series: history.map((h) => ({ date: h.date, rank: h.rank })), current, mode: serpEnabled() ? 'live' : 'demo' };
  const series = [];
  let r = Math.min(NOT_FOUND, current + 6);
  for (let d = days; d >= 0; d -= 3) {
    r = Math.max(1, Math.min(NOT_FOUND, r + (Math.random() < 0.6 ? -1 : 1) * (1 + Math.round(Math.random()))));
    series.push({ date: new Date(Date.now() - d * 86400000).toISOString().slice(0, 10), rank: d === 0 ? current : r });
  }
  return { location, series, current, mode: serpEnabled() ? 'live' : 'demo' };
}

export async function competitors(location) {
  if (!serpEnabled()) return { location, competitors: demoCompetitors(location.id, location.keyword), mode: 'demo' };
  const grid = buildGrid(location.lat, location.lng, 5, 1.2);
  const tally = new Map();
  for (const p of grid) {
    try {
      const { items } = await mapsLookup(location.keyword, p.lat, p.lng, location.business);
      items.slice(0, 10).forEach((it) => {
        if (!it.title) return;
        const cur = tally.get(it.title) || { name: it.title, appearances: 0, rankSum: 0, rating: it.rating, reviews: it.reviews };
        cur.appearances += 1; cur.rankSum += it.rank_absolute || 10; tally.set(it.title, cur);
      });
    } catch { /* skip */ }
  }
  const list = [...tally.values()]
    .filter((c) => c.name.toLowerCase() !== location.business.toLowerCase())
    .map((c) => ({ name: c.name, appearances: c.appearances, avgRank: +(c.rankSum / c.appearances).toFixed(1), rating: c.rating || null, reviews: c.reviews || null }))
    .sort((a, b) => a.avgRank - b.avgRank).slice(0, 6);
  return { location, competitors: list, mode: 'live', provider: serpProvider() };
}
