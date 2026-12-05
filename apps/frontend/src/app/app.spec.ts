import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  afterEach(() => {
    document.getElementById('app-splash')?.remove();
  });

  it('should create the app root component', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should remove #app-splash after render when reduced motion is active', () => {
    const splash = document.createElement('div');
    splash.id = 'app-splash';
    document.body.appendChild(splash);

    const originalMatchMedia = window.matchMedia;
    window.matchMedia = (() =>
      ({
        matches: true,
        media: '(prefers-reduced-motion: reduce)',
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }) as MediaQueryList) as typeof window.matchMedia;

    try {
      const fixture = TestBed.createComponent(App);
      fixture.detectChanges();
      expect(document.getElementById('app-splash')).toBeNull();
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });
});
