import { config } from '../config.js';

// Multi-tenant Google Business Profile integration. Each client connects their
// OWN Google account via OAuth; we store their refresh token and pass it into
// every call so their dashboard shows only their profiles.

const SCOPE = 'openid email profile https://www.googleapis.com/auth/business.manage';
const HOSTS = {
  account: 'https://mybusinessaccountmanagement.googleapis.com/v1',
  info: 'https://mybusinessbusinessinformation.googleapis.com/v1',
  legacy: 'https://mybusiness.googleapis.com/v4',
  perf: 'https://businessprofileperformance.googleapis.com/v1',
};

export const gbpConfigured = () => Boolean(config.gbp.clientId && config.gbp.clientSecret);

export function authUrl(state = '') {
  const p = new URLSearchParams({
    client_id: config.gbp.clientId, redirect_uri: config.gbp.redirectUri,
    response_type: 'code', scope: SCOPE, access_type: 'offline', prompt: 'consent', state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${p}`;
}

export async function exchangeCode(code) {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code, client_id: config.gbp.clientId, client_secret: config.gbp.clientSecret, redirect_uri: config.gbp.redirectUri, grant_type: 'authorization_code' }),
  });
  if (!res.ok) throw new Error(`GBP token exchange ${res.status}`);
  return res.json();
}

async function accessToken(refreshToken) {
  const rt = refreshToken || config.gbp.refreshToken;
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: config.gbp.clientId, client_secret: config.gbp.clientSecret, refresh_token: rt, grant_type: 'refresh_token' }),
  });
  if (!res.ok) throw new Error(`GBP token ${res.status}`);
  return (await res.json()).access_token;
}

async function apiGet(url, token) {
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`GBP ${res.status} ${url}`);
  return res.json();
}

export async function userInfo(accessTokenValue) {
  const res = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', { headers: { Authorization: `Bearer ${accessTokenValue}` } });
  if (!res.ok) throw new Error(`userinfo ${res.status}`);
  return res.json();
}

export async function importLocations(refreshToken) {
  const token = await accessToken(refreshToken);
  const accounts = await apiGet(`${HOSTS.account}/accounts`, token);
  const readMask = 'name,title,storefrontAddress,latlng,categories';
  const out = [];
  for (const acc of accounts.accounts || []) {
    const locs = await apiGet(`${HOSTS.info}/${acc.name}/locations?readMask=${readMask}&pageSize=100`, token);
    (locs.locations || []).forEach((l) => {
      const cat = l.categories?.primaryCategory?.displayName || '';
      out.push({
        id: 'loc_' + (l.name || '').split('/').pop(),
        business: l.title || 'Location', category: cat,
        address: [l.storefrontAddress?.addressLines?.join(', '), l.storefrontAddress?.locality, l.storefrontAddress?.administrativeArea].filter(Boolean).join(', '),
        lat: l.latlng?.latitude || 0, lng: l.latlng?.longitude || 0,
        keyword: (cat || l.title || '').toLowerCase(),
        gbpName: `${acc.name}/${l.name}`, perfName: l.name, rating: 0, reviews: 0,
      });
    });
  }
  return out;
}

export async function listReviews(refreshToken, gbpName) {
  const token = await accessToken(refreshToken);
  const data = await apiGet(`${HOSTS.legacy}/${gbpName}/reviews`, token);
  return (data.reviews || []).map((r) => ({
    id: r.reviewId, name: r.reviewer?.displayName || 'Customer',
    rating: { STAR_ONE: 1, STAR_TWO: 2, STAR_THREE: 3, STAR_FOUR: 4, STAR_FIVE: 5 }[r.starRating] || 0,
    time: new Date(r.createTime).toLocaleDateString(), text: r.comment || '', existingReply: r.reviewReply?.comment || null,
  }));
}

export async function replyToReview(refreshToken, gbpName, reviewId, comment) {
  const token = await accessToken(refreshToken);
  const res = await fetch(`${HOSTS.legacy}/${gbpName}/reviews/${reviewId}/reply`, { method: 'PUT', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ comment }) });
  if (!res.ok) throw new Error(`GBP reply ${res.status}`);
  return res.json();
}

export async function listPosts(refreshToken, gbpName) {
  const token = await accessToken(refreshToken);
  const data = await apiGet(`${HOSTS.legacy}/${gbpName}/localPosts`, token);
  return (data.localPosts || []).map((p) => ({ type: p.topicType || 'STANDARD', status: p.state || 'LIVE', when: new Date(p.updateTime || p.createTime).toLocaleDateString(), text: p.summary || '' }));
}

export async function publishPost(refreshToken, gbpName, { summary, cta, topicType = 'STANDARD' }) {
  const token = await accessToken(refreshToken);
  const body = { languageCode: 'en', summary, topicType, ...(cta ? { callToAction: { actionType: 'LEARN_MORE', url: cta } } : {}) };
  const res = await fetch(`${HOSTS.legacy}/${gbpName}/localPosts`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`GBP post ${res.status}`);
  return { mode: 'live', published: true, result: await res.json() };
}

export async function performance(refreshToken, perfName) {
  const token = await accessToken(refreshToken);
  const end = new Date(), start = new Date(); start.setMonth(start.getMonth() - 6);
  const metrics = ['BUSINESS_IMPRESSIONS_DESKTOP_MAPS', 'BUSINESS_IMPRESSIONS_MOBILE_MAPS', 'CALL_CLICKS', 'WEBSITE_CLICKS', 'BUSINESS_DIRECTION_REQUESTS'];
  const q = new URLSearchParams();
  metrics.forEach((m) => q.append('dailyMetrics', m));
  q.set('dailyRange.start_date.year', start.getFullYear()); q.set('dailyRange.start_date.month', start.getMonth() + 1); q.set('dailyRange.start_date.day', 1);
  q.set('dailyRange.end_date.year', end.getFullYear()); q.set('dailyRange.end_date.month', end.getMonth() + 1); q.set('dailyRange.end_date.day', end.getDate());
  const data = await apiGet(`${HOSTS.perf}/${perfName}:fetchMultiDailyMetricsTimeSeries?${q}`, token);
  const sum = (name) => { const s = (data.multiDailyMetricTimeSeries || []).flatMap((x) => x.dailyMetricTimeSeries || []).find((s) => s.dailyMetric === name); return (s?.timeSeries?.datedValues || []).reduce((a, v) => a + Number(v.value || 0), 0); };
  return { impressions: sum('BUSINESS_IMPRESSIONS_DESKTOP_MAPS') + sum('BUSINESS_IMPRESSIONS_MOBILE_MAPS'), calls: sum('CALL_CLICKS'), website: sum('WEBSITE_CLICKS'), directions: sum('BUSINESS_DIRECTION_REQUESTS') };
}

export async function keywordImpressions(refreshToken, perfName) {
  const token = await accessToken(refreshToken);
  const end = new Date(), start = new Date(); start.setMonth(start.getMonth() - 6);
  const q = new URLSearchParams();
  q.set('monthlyRange.start_month.year', start.getFullYear()); q.set('monthlyRange.start_month.month', start.getMonth() + 1);
  q.set('monthlyRange.end_month.year', end.getFullYear()); q.set('monthlyRange.end_month.month', end.getMonth() + 1);
  const data = await apiGet(`${HOSTS.perf}/${perfName}/searchkeywords/impressions/monthly?${q}`, token);
  const agg = new Map();
  (data.searchKeywordsCounts || []).forEach((k) => { const v = Number(k.insightsValue?.value || k.insightsValue?.threshold || 0); agg.set(k.searchKeyword, (agg.get(k.searchKeyword) || 0) + v); });
  return [...agg.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
}
