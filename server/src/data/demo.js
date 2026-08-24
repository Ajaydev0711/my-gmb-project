// Demo data so the whole app runs with zero API keys.

export const demoLocations = [
  { id: 'loc_darbaar', business: 'Darbaar - Sherwani Shops', category: 'Men’s clothing store', address: 'Shop No.5/53, W.E.A, Karol Bagh, New Delhi', lat: 28.6512, lng: 77.1907, keyword: 'sherwani shop near me', rating: 4.6, reviews: 225, gbpName: '' },
  { id: 'loc_lbortho', business: 'LB Ortho Surgical', category: 'Medical supply store', address: 'Rohini, New Delhi', lat: 28.7361, lng: 77.1206, keyword: 'orthopedic implants supplier', rating: 4.8, reviews: 112, gbpName: '' },
  { id: 'loc_trp', business: 'TRP Machines & Tools', category: 'Industrial equipment supplier', address: 'Mira Road, Mumbai', lat: 19.2813, lng: 72.8686, keyword: 'rebar coupler manufacturer', rating: 4.4, reviews: 67, gbpName: '' },
  { id: 'loc_jk', business: 'JK Elevator', category: 'Elevator manufacturer', address: 'Faridabad, Haryana', lat: 28.4089, lng: 77.3178, keyword: 'lift manufacturer near me', rating: 4.7, reviews: 203, gbpName: '' },
];

function seeded(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
export function hash(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) & 0xffffffff;
  return Math.abs(h);
}

export function demoRankFor(locId, keyword, point, half, notFound = 21) {
  const rnd = seeded(hash(locId + keyword) + point.row * 31 + point.col * 7);
  const dist = Math.abs(point.row - half) + Math.abs(point.col - half);
  const rank = Math.round(1 + dist * 1.6 + rnd() * 4);
  return rank > 20 ? notFound : Math.max(1, rank);
}

const compNames = ['Royal Trends', 'Metro Traders', 'Prime Solutions', 'Apex Industries', 'City Mart', 'Elite Corner', 'Skyline Co', 'Nova Retail', 'Grand Bazaar'];
export function demoCompetitors(locId, keyword) {
  const rnd = seeded(hash(locId + keyword + 'comp'));
  return compNames
    .map((name) => ({ name, appearances: Math.round(20 + rnd() * 80), avgRank: +(1 + rnd() * 9).toFixed(1), rating: +(3.5 + rnd() * 1.5).toFixed(1), reviews: Math.round(10 + rnd() * 900) }))
    .sort((a, b) => a.avgRank - b.avgRank)
    .slice(0, 6);
}

export function demoPerformance(loc) {
  if (loc.id === 'loc_darbaar') return { impressions: 263, calls: 258, website: 150, directions: 1064, reviews: 225, rating: 4.6 };
  const r = seeded(hash(loc.id + 'perf'));
  return { impressions: Math.round(150 + r() * 400), calls: Math.round(80 + r() * 300), website: Math.round(60 + r() * 250), directions: Math.round(200 + r() * 1200), reviews: loc.reviews, rating: loc.rating };
}

export function demoKeywordBreakdown(loc) {
  if (loc.id === 'loc_darbaar')
    return [['Manyavar Karol Bagh', 549], ['Darbaar - Sherwani Shops In Karol B…', 438], ['Sherwani', 285], ['Sherwani For Men', 243], ['Karol', 242]];
  const r = seeded(hash(loc.id + 'kw'));
  const city = (loc.address.split(',').slice(-2, -1)[0] || 'local').trim();
  return [
    [loc.business.split(' ')[0] + ' ' + city, Math.round(300 + r() * 400)],
    [loc.business, Math.round(250 + r() * 300)],
    [loc.keyword.split(' ')[0], Math.round(200 + r() * 200)],
    [loc.keyword, Math.round(150 + r() * 150)],
    [city, Math.round(120 + r() * 130)],
  ].sort((a, b) => b[1] - a[1]);
}

export const demoReviews = {
  loc_darbaar: [
    { id: 'r1', name: 'Rohit Sharma', rating: 5, time: '2d ago', text: 'Amazing collection of sherwanis, got my wedding outfit here. Staff was very helpful.', sentiment: 'pos' },
    { id: 'r2', name: 'Aisha K', rating: 4, time: '5d ago', text: 'Good variety and fair prices. Alteration took a bit longer than promised.', sentiment: 'neu' },
    { id: 'r3', name: 'Deepak M', rating: 2, time: '1w ago', text: 'Expected better service for the price. Felt rushed during selection.', sentiment: 'neg' },
  ],
};
export function demoReviewsFor(id) {
  return (
    demoReviews[id] || [
      { id: 'r1', name: 'Priya S', rating: 5, time: '3d ago', text: 'Excellent service and quality. Highly recommended for anyone in the area!', sentiment: 'pos' },
      { id: 'r2', name: 'Vikram R', rating: 4, time: '1w ago', text: 'Reliable and professional. Good experience overall.', sentiment: 'neu' },
    ]
  );
}

export const demoPosts = [
  { type: 'Offer', status: 'Scheduled', when: 'Tomorrow, 10 AM', text: 'Festive season special — flat 20% off on our premium range this week only. Book your slot today!' },
  { type: 'Update', status: 'Scheduled', when: 'Fri, 9 AM', text: 'New arrivals just landed! Come explore the latest collection curated for the season.' },
  { type: 'Update', status: 'Published', when: '2 days ago', text: 'Thank you to everyone who visited us this weekend. Your support keeps us going strong!' },
  { type: 'Event', status: 'Published', when: '5 days ago', text: 'Our showcase event was a hit! Missed it? Drop by anytime to see the highlights.' },
];
