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
        'vehicle-stage': 'linear-gradient(135deg, #D8DADD 0%, #E8EAED 100%)',
        'carbon-gradient': 'linear-gradient(180deg, #181A1D 0%, #111315 100%)',
      },
      borderRadius: {
        '3xl': '1.5rem',          // 24px para tarjetas Bento principales
        '4xl': '2rem',            // 32px para contenedores de vehículos
      },
      fontFamily: {
        display: ['"Space Grotesk"', '"Chakra Petch"', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
}
