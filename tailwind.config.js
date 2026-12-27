/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./index.html'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Google Sans', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif']
      },
      // Hitam, abu-abu netral, dan satu merah (tombol utama & yang terlewat)
      colors: {
        brand: '#ff3b30',   // titik logo, sama dengan dikodeworks.id
        ink: '#111111',
        surface: '#F7F7F7',
        primary: { DEFAULT: '#E30613', dark: '#B8050F' },
        late: '#E30613'
      }
    }
  }
};
