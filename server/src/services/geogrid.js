const KM_PER_DEG_LAT = 111.32;

export function buildGrid(centerLat, centerLng, size = 7, spacingKm = 1.0) {
  const points = [];
  const half = Math.floor(size / 2);
  const dLat = spacingKm / KM_PER_DEG_LAT;
  const dLng = spacingKm / (KM_PER_DEG_LAT * Math.cos((centerLat * Math.PI) / 180));
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      points.push({
        row, col,
        lat: +(centerLat - (row - half) * dLat).toFixed(7),
        lng: +(centerLng + (col - half) * dLng).toFixed(7),
      });
    }
  }
  return points;
}

export function gridMetrics(cells, notFound = 21) {
  const ranked = cells.filter((c) => c.rank && c.rank < notFound);
  const arp = ranked.length ? +(ranked.reduce((s, c) => s + c.rank, 0) / ranked.length).toFixed(1) : null;
  const top3 = cells.filter((c) => c.rank && c.rank <= 3).length;
  return {
    arp,
    solv: +((top3 / cells.length) * 100).toFixed(1),
    coverage: +((ranked.length / cells.length) * 100).toFixed(1),
    points: cells.length,
  };
}
