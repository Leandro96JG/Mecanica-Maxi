/**
 * Normaliza una patente argentina eliminando guiones, espacios y convirtiéndola a mayúsculas.
 * Ej: 'aa-123-bb' -> 'AA 123 BB' o clave de búsqueda 'AA123BB'.
 */
export function normalizePlateSearch(rawPlate: string): string {
  if (!rawPlate) return '';
  return rawPlate.replace(/[-\s]/g, '').toUpperCase().trim();
}

/**
 * Normaliza la patente para almacenamiento estándar con espaciado legible.
 * Ej Mercosur Auto: 'AA123BB' -> 'AA 123 BB'
 * Ej Tradicional Auto: 'ABC123' -> 'ABC 123'
 * Ej Tradicional Moto: '123ABC' -> '123 ABC'
 */
export function formatStandardPlate(rawPlate: string): string {
  const clean = normalizePlateSearch(rawPlate);

  // Mercosur Auto: AA 123 BB (2 letras, 3 numeros, 2 letras)
  if (/^[A-Z]{2}[0-9]{3}[A-Z]{2}$/.test(clean)) {
    return `${clean.slice(0, 2)} ${clean.slice(2, 5)} ${clean.slice(5, 7)}`;
  }

  // Mercosur Moto: A 012 BCD (1 letra, 3 numeros, 3 letras)
  if (/^[A-Z]{1}[0-9]{3}[A-Z]{3}$/.test(clean)) {
    return `${clean.slice(0, 1)} ${clean.slice(1, 4)} ${clean.slice(4, 7)}`;
  }

  // Tradicional Auto: ABC 123 (3 letras, 3 numeros)
  if (/^[A-Z]{3}[0-9]{3}$/.test(clean)) {
    return `${clean.slice(0, 3)} ${clean.slice(3, 6)}`;
  }

  // Tradicional Moto: 123 ABC (3 numeros, 3 letras)
  if (/^[0-9]{3}[A-Z]{3}$/.test(clean)) {
    return `${clean.slice(0, 3)} ${clean.slice(3, 6)}`;
  }

  return clean;
}

/**
 * Devuelve variantes únicas de búsqueda para una patente argentina
 * (canónica con espacios, sin espacios y texto ingresado limpio en mayúsculas).
 */
export function normalizePlateCandidates(rawPlate: string): string[] {
  if (!rawPlate || !rawPlate.trim()) return [];
  const rawUpper = rawPlate.trim().toUpperCase();
  const clean = normalizePlateSearch(rawPlate);
  const standard = formatStandardPlate(rawPlate);

  return Array.from(new Set([standard, clean, rawUpper].filter((v) => v.length > 0)));
}

/**
 * Genera un identificador único seguro para vehículos en trámite o sin patente visible,
 * previniendo colisiones con la restricción @unique de PostgreSQL.
 */
export function generateSinPatenteCode(): string {
  const year = new Date().getFullYear();
  const randomSuffix = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `SP-${year}-${randomSuffix}`;
}
