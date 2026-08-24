import 'dotenv/config';
const e = process.env;

export const config = {
  port: Number(e.PORT) || 4000,
  publicBaseUrl: e.PUBLIC_BASE_URL || `http://localhost:${Number(e.PORT) || 4000}`,
  clientUrl: e.CLIENT_URL || 'http://localhost:5173',
  jwtSecret: e.JWT_SECRET || e.APP_SECRET || 'm4b-dev-secret-change-me',
  admin: { email: e.ADMIN_EMAIL || 'admin@made4brand.in', password: e.ADMIN_PASSWORD || 'admin123' },

  serpapi: { key: e.SERPAPI_KEY || '', get enabled() { return Boolean(this.key); } },
  dataforseo: { login: e.DATAFORSEO_LOGIN || '', password: e.DATAFORSEO_PASSWORD || '', get enabled() { return Boolean(this.login && this.password); } },
  openai: { key: e.OPENAI_API_KEY || '', model: e.OPENAI_MODEL || 'gpt-4o-mini', get enabled() { return Boolean(this.key); } },
  gemini: { key: e.GEMINI_API_KEY || '', model: e.GEMINI_MODEL || 'gemini-2.5-flash', get enabled() { return Boolean(this.key); } },
  gbp: {
    clientId: e.GBP_CLIENT_ID || '', clientSecret: e.GBP_CLIENT_SECRET || '',
    redirectUri: e.GBP_REDIRECT_URI || `http://localhost:${Number(e.PORT) || 4000}/api/gbp/callback`,
    refreshToken: e.GBP_REFRESH_TOKEN || '',
    get configured() { return Boolean(this.clientId && this.clientSecret); },
  },
};

export const PLANS = {
  free:   { id: 'free',   name: 'Free',   maxLocations: 1,  price: 0,    features: ['1 location', 'Heat map', 'AI content (limited)'] },
  pro:    { id: 'pro',    name: 'Pro',    maxLocations: 5,  price: 1499, features: ['5 locations', 'Heat map + rank tracking', 'AI reviews & posts', 'Magic QR'] },
  agency: { id: 'agency', name: 'Agency', maxLocations: 100, price: 4999, features: ['100 locations', 'Everything in Pro', 'Competitor analysis', 'Priority support'] },
};

export function serpProvider() { return config.serpapi.enabled ? 'serpapi' : config.dataforseo.enabled ? 'dataforseo' : 'demo'; }
export function integrationStatus() {
  return { serp: config.serpapi.enabled || config.dataforseo.enabled, serpProvider: serpProvider(), openai: config.openai.enabled, gemini: config.gemini.enabled, gbp: config.gbp.configured };
}
