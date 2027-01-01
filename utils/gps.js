const lireCoordonnees = (latitude, longitude) => {
  const vide = (v) => v === null || v === undefined || String(v).trim() === "";
  if (vide(latitude) || vide(longitude)) return null;

  const lat = Number(latitude);
  const lng = Number(longitude);

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;

  return { latitude: lat, longitude: lng };
};

module.exports = { lireCoordonnees };