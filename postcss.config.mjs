/** Tailwind v4 runs as a PostCSS plugin. It only emits CSS for files that import it (src/styles/app.css),
 *  so the CSS Modules used by the public site pass through untouched. */
const config = { plugins: { "@tailwindcss/postcss": {} } };
export default config;
