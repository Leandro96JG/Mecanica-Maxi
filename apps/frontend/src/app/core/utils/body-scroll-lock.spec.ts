import { describe, it, expect, beforeEach } from 'vitest';
import {
  acquireBodyScrollLock,
  releaseBodyScrollLock,
} from './body-scroll-lock';

describe('body-scroll-lock', () => {
  beforeEach(() => {
    document.body.style.overflow = '';
  });

  it('mantiene overflow hidden hasta que se liberan todos los modales apilados', () => {
    document.body.style.overflow = 'auto';

    acquireBodyScrollLock();
    expect(document.body.style.overflow).toBe('hidden');

    acquireBodyScrollLock();
    expect(document.body.style.overflow).toBe('hidden');

    releaseBodyScrollLock();
    expect(document.body.style.overflow).toBe('hidden');

    releaseBodyScrollLock();
    expect(document.body.style.overflow).toBe('auto');

    // Extra release is a safe no-op
    releaseBodyScrollLock();
    expect(document.body.style.overflow).toBe('auto');
  });
});
