import { normalizePlateSearch, formatStandardPlate, generateSinPatenteCode } from './plate-normalizer';

describe('PlateNormalizer - Argentine License Plates', () => {
  it('debe normalizar búsquedas eliminando guiones, espacios y convirtiendo a mayúsculas', () => {
    expect(normalizePlateSearch('aa-123-bb')).toBe('AA123BB');
    expect(normalizePlateSearch('  ad 482 tl  ')).toBe('AD482TL');
    expect(normalizePlateSearch('abc-123')).toBe('ABC123');
    expect(normalizePlateSearch('123-abc')).toBe('123ABC');
  });

  it('debe formatear patentes Mercosur auto con espacio estándar (AA 123 BB)', () => {
    expect(formatStandardPlate('aa123bb')).toBe('AA 123 BB');
    expect(formatStandardPlate('AD-482-TL')).toBe('AD 482 TL');
  });

  it('debe formatear patentes tradicionales con espacio estándar', () => {
    expect(formatStandardPlate('abc123')).toBe('ABC 123');
    expect(formatStandardPlate('123abc')).toBe('123 ABC');
  });

  it('debe generar códigos únicos con prefijo SP-YYYY para vehículos sin patente', () => {
    const code1 = generateSinPatenteCode();
    const code2 = generateSinPatenteCode();
    const currentYear = new Date().getFullYear();

    expect(code1).toMatch(new RegExp(`^SP-${currentYear}-[A-Z0-9]{6}$`));
    expect(code2).toMatch(new RegExp(`^SP-${currentYear}-[A-Z0-9]{6}$`));
    expect(code1).not.toBe(code2);
  });
});
