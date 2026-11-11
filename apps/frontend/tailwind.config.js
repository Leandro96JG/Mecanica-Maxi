/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts,scss}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: '#F2F3F5',        // Gris alabastro suave (fondo general de dashboard)
        surface: '#FFFFFF',       // Blanco puro (tarjetas y web comercial)
        carbon: '#111315',        // Negro carbón profundo (bloques de alto contraste)
        'carbon-card': '#181A1D', // Negro carbón secundario para tarjetas de métricas
        volt: {
          DEFAULT: '#B8F224',     // Verde Lima Eléctrico principal
          hover: '#A3E635',       // Verde Volt para estados hover
          light: '#CEFA52',       // Tonalidad clara
          glow: 'rgba(184, 242, 36, 0.25)', // Resplandor para acentos lumínicos
        },
        border: {
          subtle: '#E2E4E8',      // Bordes tenues en tarjetas claras
          dark: '#23262A',        // Bordes para bloques oscuros
        },
        primary: '#111111',       // Texto principal de máxima legibilidad
        muted: '#6B7280',         // Texto secundario y etiquetas auxiliares
      },
      backgroundImage: {
        'vehicle-stage': 'linear-gradient(145deg, #CFD2D6 0%, #E5E7EB 55%, #D5D8DC 100%)',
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
        'volt-glow': '0 0 25px -4px rgba(184, 242, 36, 0.40)',
        'cockpit-depth': '0 20px 40px -15px rgba(17, 19, 21, 0.12)',
        'hud-glass': '0 8px 32px 0 rgba(0, 0, 0, 0.08)',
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
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(184, 242, 36, 0.4)' },
          '50%': { boxShadow: '0 0 0 12px rgba(184, 242, 36, 0)' },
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
