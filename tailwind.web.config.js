import base from './tailwind.config.js';

/** La web pública (web.html) tiene su propia hoja, src/web.css: parte de los tokens de la app y
 *  solo lleva las clases que usan sus páginas.
 *  @type {import('tailwindcss').Config} */
export default {
    presets: [base],
    content: ['./web.html', './src/web.tsx', './src/pages/web/**/*.tsx', './src/components/web/**/*.{ts,tsx}', './src/components/mundo/**/*.tsx'],
    theme: {
        extend: {
            colors: {
                papel: { DEFAULT: 'var(--papel)', hondo: 'var(--papel-hondo)' },
                tinta: { DEFAULT: 'var(--tinta)', suave: 'var(--tinta-suave)' },
                hilo: 'var(--hilo)',
                amarillo: 'var(--amarillo)',
                noche: { DEFAULT: 'var(--noche)', suave: 'var(--noche-suave)' },
                tungsteno: 'var(--tungsteno)',
            },
            // Anton: la letra de imprenta de los carteles de bolo. Solo dentro de un cartel
            fontFamily: { cartel: ['Anton', 'Impact', 'sans-serif'] },
            spacing: { cab: 'var(--cab)' },
        },
    },
};
