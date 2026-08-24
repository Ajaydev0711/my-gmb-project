import QRCode from 'qrcode';

// Build the Google review request link. If the location has a GBP place id
// stored, use the official g.page short link; otherwise a search fallback.
export function reviewLink(location) {
  if (location.placeId) return `https://search.google.com/local/writereview?placeid=${location.placeId}`;
  const q = encodeURIComponent(`${location.business} ${location.address}`);
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}

export async function reviewQR(location, dark = '#111111', light = '#ffffff') {
  const link = reviewLink(location);
  const dataUrl = await QRCode.toDataURL(link, { width: 260, margin: 1, color: { dark, light } });
  return { link, dataUrl };
}
