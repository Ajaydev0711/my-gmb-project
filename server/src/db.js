import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import { config, PLANS } from './config.js';
import { demoLocations } from './data/demo.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FILE = path.join(__dirname, 'data', 'store.json');
function read() { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return null; } }
function write(d) { fs.writeFileSync(FILE, JSON.stringify(d, null, 2)); }

let state = read();
if (!state) state = { users: {}, locations: [], rankHistory: {}, posts: {} };
state.users = state.users || {}; state.locations = state.locations || []; state.rankHistory = state.rankHistory || {}; state.posts = state.posts || {};

// Seed admin from env.
if (!Object.values(state.users).some((u) => u.role === 'admin')) {
  const id = 'usr_admin';
  state.users[id] = { id, email: config.admin.email, name: 'Administrator', role: 'admin', plan: 'agency', status: 'active', passwordHash: bcrypt.hashSync(config.admin.password, 10), gbpRefreshToken: '', createdAt: Date.now() };
}
// Seed a demo client with the sample locations (for showcasing).
if (!state.users.demo) {
  state.users.demo = { id: 'demo', email: 'demo@made4brand.in', name: 'Demo Client', role: 'client', plan: 'agency', status: 'active', passwordHash: bcrypt.hashSync('demo123', 10), gbpRefreshToken: '', isDemo: true, createdAt: Date.now() };
  if (!state.locations.some((l) => l.ownerId === 'demo')) state.locations.push(...demoLocations.map((l) => ({ ...l, ownerId: 'demo' })));
}
write(state);

const pub = (u) => u && ({ id: u.id, email: u.email, name: u.name, role: u.role, plan: u.plan, status: u.status, isDemo: !!u.isDemo, gbpConnected: Boolean(u.gbpRefreshToken), createdAt: u.createdAt });

export const db = {
  // ---- Users / auth ----
  publicUser: pub,
  getUser(id) { return read()?.users?.[id] || null; },
  getUserByEmail(email) { return Object.values(read()?.users || {}).find((u) => u.email?.toLowerCase() === String(email).toLowerCase()) || null; },
  createUser({ email, name, password }) {
    const s = read();
    if (Object.values(s.users).some((u) => u.email?.toLowerCase() === email.toLowerCase())) throw new Error('Email already registered.');
    const id = 'usr_' + Date.now().toString(36);
    s.users[id] = { id, email, name, role: 'client', plan: 'free', status: 'active', passwordHash: bcrypt.hashSync(password, 10), gbpRefreshToken: '', createdAt: Date.now() };
    write(s); return s.users[id];
  },
  verifyPassword(user, password) { return bcrypt.compareSync(password, user.passwordHash || ''); },
  setGbpToken(id, token) { const s = read(); if (s.users[id]) { s.users[id].gbpRefreshToken = token; write(s); } },
  setPlan(id, plan) { const s = read(); if (s.users[id] && PLANS[plan]) { s.users[id].plan = plan; write(s); return pub(s.users[id]); } return null; },
  setStatus(id, status) { const s = read(); if (s.users[id]) { s.users[id].status = status; write(s); return pub(s.users[id]); } return null; },
  listClients() { return Object.values(read()?.users || {}).filter((u) => u.role === 'client').map((u) => ({ ...pub(u), locationCount: (read()?.locations || []).filter((l) => l.ownerId === u.id).length })); },

  // ---- Locations ----
  listLocations(ownerId) { return (read()?.locations || []).filter((l) => l.ownerId === ownerId); },
  getLocation(id) { return (read()?.locations || []).find((l) => l.id === id) || null; },
  addLocation(loc) { const s = read(); s.locations.push(loc); write(s); return loc; },
  updateLocation(id, ownerId, fields) { const s = read(); const l = s.locations.find((x) => x.id === id && x.ownerId === ownerId); if (!l) return null; Object.assign(l, fields); write(s); return l; },
  setUserLocations(ownerId, locs) { const s = read(); s.locations = s.locations.filter((l) => l.ownerId !== ownerId).concat(locs.map((l) => ({ ...l, ownerId }))); write(s); return this.listLocations(ownerId); },

  // ---- Rank / posts ----
  saveRankPoint(id, rank) { const s = read(); const t = new Date().toISOString().slice(0, 10); s.rankHistory[id] = (s.rankHistory[id] || []).filter((p) => p.date !== t); s.rankHistory[id].push({ date: t, rank }); s.rankHistory[id] = s.rankHistory[id].slice(-60); write(s); },
  getRankHistory(id) { return read()?.rankHistory?.[id] || []; },
  addPost(id, post) { const s = read(); s.posts[id] = s.posts[id] || []; s.posts[id].unshift(post); write(s); return post; },
  getPosts(id) { return read()?.posts?.[id] || []; },
};
