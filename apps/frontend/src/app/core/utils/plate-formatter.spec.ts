import { describe, it, expect } from 'vitest';
import { formatStandardPlate, normalizePlateSearch } from './plate-formatter';

describe('Plate Formatter Utilities', () => {
  it('normalizes raw plate input by removing hyphens, spaces and uppercasing', () => {
    expect(normalizePlateSearch('aa-123-bb')).toBe('AA123BB');
    expect(normalizePlateSearch('  abc 123  ')).toBe('ABC123');
    expect(normalizePlateSearch('')).toBe('');
  });

  it('formats Mercosur auto plate with standard spacing', () => {
    expect(formatStandardPlate('aa123bb')).toBe('AA 123 BB');
    expect(formatStandardPlate('AA-123-BB')).toBe('AA 123 BB');
  });

  it('formats traditional auto plate with standard spacing', () => {
    expect(formatStandardPlate('abc123')).toBe('ABC 123');
    expect(formatStandardPlate('ABC-123')).toBe('ABC 123');
  });

  it('formats traditional moto plate with standard spacing', () => {
    expect(formatStandardPlate('123abc')).toBe('123 ABC');
    expect(formatStandardPlate('123-ABC')).toBe('123 ABC');
  });

  it('formats Mercosur moto plate with standard spacing', () => {
    expect(formatStandardPlate('a012bcd')).toBe('A 012 BCD');
  });
});
