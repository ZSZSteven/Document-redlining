/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'delete': '#fecaca',
        'delete-text': '#dc2626',
        'insert': '#bbf7d0',
        'insert-text': '#16a34a',
      }
    },
  },
  plugins: [],
}
