/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,jsx}',
    './src/components/**/*.{js,jsx}',
    './src/app/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        // DJSCE primary brand palette
        navy: {
          50:  '#edf2fb',
          100: '#dce7f3',
          200: '#b8cfea',
          300: '#8aafe0',
          400: '#4d82cc',
          500: '#174f8a',
          600: '#073b78', // PRIMARY
          700: '#063270',
          800: '#042552',
          900: '#021838',
        },
        // Neutral greys aligned to DJSCE site
        surface: '#F3F5F8',
        'main-text': '#343A40',
      },
    },
  },
  plugins: [],
};
