import { config } from '../config.js';

function buildPrompt({ type, business, category, city, keyword, tone, extra }) {
  const voice = tone || 'confident, warm, professional';
  const common = `Business: ${business}\nCategory: ${category}\nCity: ${city}\nTarget keyword: ${keyword}\nBrand voice: ${voice}.`;
  const map = {
    post: `Write a Google Business Profile update post.\n${common}\nRules: one short paragraph (max 700 chars), max 2 hashtags, one clear CTA, weave the city + service naturally for local SEO. ${extra || ''}`,
    offer: `Write a Google Business Profile OFFER post.\n${common}\nRules: punchy headline, offer details, urgency, CTA. Max 700 chars. ${extra || ''}`,
    event: `Write a Google Business Profile EVENT post.\n${common}\nRules: event title, what/when hook, why attend, CTA. Max 700 chars. ${extra || ''}`,
    product: `Write a product/service description for a GBP product.\n${common}\nRules: name line, then 2-3 sentences selling benefits, include city + service term once. ${extra || ''}`,
    review_reply: `Write a reply to this customer review.\n${common}\nReview: "${extra || 'Great service, very happy!'}"\nRules: thank by name if present, on-brand, under 60 words, natural.`,
  };
  return map[type] || map.post;
}

async function callOpenAI(prompt) {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${config.openai.key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: config.openai.model,
      messages: [
        { role: 'system', content: 'You are a senior local-SEO copywriter for a digital marketing agency.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.8, max_tokens: 400,
    }),
  });
  if (!res.ok) throw new Error(`OpenAI ${res.status}`);
  return (await res.json()).choices?.[0]?.message?.content?.trim() || '';
}

async function callGemini(prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${config.gemini.model}:generateContent?key=${config.gemini.key}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.8, maxOutputTokens: 400 } }),
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}`);
  return (await res.json()).candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
}

function demoContent({ type, business, city, keyword, extra }) {
  const s = {
    post: `Looking for ${keyword} in ${city}? ${business} has you covered. Our team brings years of trusted local experience and a promise of quality you can see. Visit us or call today to find out why ${city} keeps coming back. 📍`,
    offer: `This week only at ${business} — special pricing on ${keyword}! Limited slots, ${city} customers only. Book now before it's gone. Call us to claim your offer today.`,
    event: `Join ${business} in ${city} for a special showcase! See our latest ${keyword} range up close, meet the team, and grab launch-day deals. Save the date — we can't wait to see you there.`,
    product: `${business} — ${keyword}\nPremium ${keyword} crafted for ${city}. Built to last, priced to fit, and backed by service you can rely on. Ask us for a quote today.`,
    review_reply: `Thank you so much for the kind words! It means a lot to the whole ${business} team. We're always here whenever you need us — see you again soon!`,
  };
  return s[type] || s.post;
}

export async function generateContent({ provider = 'openai', ...opts }) {
  const prompt = buildPrompt(opts);
  const canO = config.openai.enabled, canG = config.gemini.enabled;
  try {
    if (provider === 'openai' && canO) return { text: await callOpenAI(prompt), provider: 'openai', mode: 'live' };
    if (provider === 'gemini' && canG) return { text: await callGemini(prompt), provider: 'gemini', mode: 'live' };
    if (canO) return { text: await callOpenAI(prompt), provider: 'openai', mode: 'live' };
    if (canG) return { text: await callGemini(prompt), provider: 'gemini', mode: 'live' };
  } catch (e) {
    return { text: demoContent(opts), provider: 'demo', mode: 'demo', note: e.message };
  }
  return { text: demoContent(opts), provider: 'demo', mode: 'demo' };
}

// Generate an AI reply for a review object (used by the reviews endpoint).
export async function replyForReview(location, review, provider = 'openai') {
  const out = await generateContent({
    provider, type: 'review_reply',
    business: location.business, category: location.category,
    city: location.address, keyword: location.keyword,
    extra: review.text,
  });
  return out.text;
}
