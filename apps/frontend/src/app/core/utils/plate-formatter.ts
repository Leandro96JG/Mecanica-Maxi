export function normalizePlateSearch(rawPlate: string): string {
  if (!rawPlate) return '';
  return rawPlate.replace(/[-\s]/g, '').toUpperCase().trim();
}

export function formatStandardPlate(rawPlate: string): string {
  const clean = normalizePlateSearch(rawPlate);

  // Mercosur Auto: AA 123 BB
  if (/^[A-Z]{2}[0-9]{3}[A-Z]{2}$/.test(clean)) {
    return `${clean.slice(0, 2)} ${clean.slice(2, 5)} ${clean.slice(5, 7)}`;
  }

  // Mercosur Moto: A 012 BCD
  if (/^[A-Z]{1}[0-9]{3}[A-Z]{3}$/.test(clean)) {
    return `${clean.slice(0, 1)} ${clean.slice(1, 4)} ${clean.slice(4, 7)}`;
  }

  // Tradicional Auto: ABC 123
  if (/^[A-Z]{3}[0-9]{3}$/.test(clean)) {
    return `${clean.slice(0, 3)} ${clean.slice(3, 6)}`;
  }

  // Tradicional Moto: 123 ABC
  if (/^[0-9]{3}[A-Z]{3}$/.test(clean)) {
    return `${clean.slice(0, 3)} ${clean.slice(3, 6)}`;
  }

  return clean;
}
