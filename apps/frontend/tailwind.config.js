/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    "./src/**/*.{html,ts,scss}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: 'var(--bg-canvas, #0A0B0D)',      // Fondo general (negro en dark / gris en light)
        surface: 'var(--bg-surface, #121417)',    // Superficie de tarjetas
        card: 'var(--bg-card, #16191E)',          // Tarjetas Bento interiores
        elevated: 'var(--bg-elevated, #1E222B)',  // Elementos elevados / inputs
        carbon: '#111315',                        // Negro carbón profundo
        'carbon-card': '#181A1D',                 // Negro carbón secundario
        // Token volt mapeado a Rojo Competición (#EF1A2D) para compatibilidad total con clases existentes
        volt: {
          DEFAULT: '#EF1A2D',                     // Rojo Competición Gordillo oficial
          hover: '#DC1426',                       // Rojo intenso hover
          light: '#FF3B4E',                       // Tono claro para contrastes
          glow: 'rgba(239, 26, 45, 0.30)',        // Resplandor para acentos lumínicos
        },
        crimson: {
          DEFAULT: '#EF1A2D',                     // Alias semántico oficial
          hover: '#DC1426',
          light: '#FF3B4E',
          glow: 'rgba(239, 26, 45, 0.30)',
        },
        border: {
          subtle: 'var(--border-subtle, #242830)',
          dark: '#242830',
        },
        primary: 'var(--text-primary, #F9FAFB)',
        secondary: 'var(--text-secondary, #D1D5DB)',
        muted: 'var(--text-muted, #9CA3AF)',
      },
      backgroundImage: {
        'vehicle-stage': 'var(--stage-gradient)',
        'carbon-gradient': 'linear-gradient(180deg, #181A1D 0%, #111315 100%)',
      },
      borderRadius: {
        '3xl': '1.5rem',          // 24px para tarjetas Bento principales
        '4xl': '2rem',            // 32px para contenedores de vehículos
      },
      fontFamily: {
        display: ['"Michroma"', '"Chakra Petch"', 'sans-serif'],
        tech: ['"Chakra Petch"', 'sans-serif'],
        michroma: ['"Michroma"', 'sans-serif'],
        chakra: ['"Chakra Petch"', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        'volt-glow': '0 0 28px -4px rgba(239, 26, 45, 0.45)',
        'crimson-glow': '0 0 28px -4px rgba(239, 26, 45, 0.45)',
        'cockpit-depth': '0 20px 40px -15px rgba(0, 0, 0, 0.5)',
        'hud-glass': '0 8px 32px 0 rgba(0, 0, 0, 0.3)',
      },
      keyframes: {
        'fade-up': {
          '0%': { transform: 'translateY(24px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'scanline': {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(400%)' },
        },
        'marquee': {
          '0%': { transform: 'translateX(0%)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        'pulse-volt': {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(239, 26, 45, 0.45)' },
          '50%': { boxShadow: '0 0 0 12px rgba(239, 26, 45, 0)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'scanline': 'scanline 3s linear infinite',
        'marquee': 'marquee 25s linear infinite',
        'pulse-volt': 'pulse-volt 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
    },
  },
  plugins: [],
}
