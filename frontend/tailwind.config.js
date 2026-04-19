export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        fredoka: ['"Fredoka One"', 'cursive'],
        nunito: ['Nunito', 'sans-serif']
      },
      colors: {
        grass: { light: '#87CEAB', mid: '#5aab6e', dark: '#3d8c50', deep: '#2d6e35' },
        fence: { wood: '#c8893a', dark: '#8a5210' },
        hole: { light: '#9a6030', mid: '#7a4820', dark: '#5a3010', shadow: '#1a0d04' },
        mole: { skin: '#c8894a', dark: '#7a4e10', brow: '#4a2800' },
        health: '#e84c1e',
        'level-red': '#c03810'
      }
    }
  },
  plugins: []
}
