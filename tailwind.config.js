/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
        // La web pública lleva su propia hoja (tailwind.web.config.js)
        "!./src/pages/web/**",
        "!./src/components/web/**",
    ],
    darkMode: 'class',
    theme: {
        extend: {
            colors: {
                // --- Tailwind HSL vars (backward compat + opacity modifiers work) ---
                border:     "hsl(var(--border))",
                input:      "hsl(var(--input))",
                ring:       "hsl(var(--ring))",
                background: "hsl(var(--background))",
                foreground: "hsl(var(--foreground))",
                card: {
                    DEFAULT:    "hsl(var(--card))",
                    foreground: "hsl(var(--card-foreground))",
                },
                popover: {
                    DEFAULT:    "hsl(var(--popover))",
                    foreground: "hsl(var(--popover-foreground))",
                },
                primary: {
                    DEFAULT:    "hsl(var(--primary))",
                    foreground: "hsl(var(--primary-foreground))",
                    ink:        "var(--primary-ink)",   // amarillo como texto (legible en claro)
                },
                // Rellenos, filetes y hojas: con su pareja en claro y oscuro
                fill: {
                    DEFAULT: "var(--fill)",
                    strong:  "var(--fill-strong)",
                },
                hairline: {
                    DEFAULT: "var(--hairline)",
                    strong:  "var(--hairline-strong)",
                },
                sheet:  "var(--sheet)",
                chrome: "var(--chrome)",
                // Baldosas pastel de Explorar (bg-pastel-menta) y su tinta (text-pastel-menta-ink)
                pastel: Object.fromEntries(['mantequilla', 'cielo', 'menta', 'lavanda', 'melocoton', 'rosa']
                    .map(c => [c, { DEFAULT: `var(--pastel-${c})`, ink: `var(--pastel-${c}-ink)` }])),
                secondary: {
                    DEFAULT:    "hsl(var(--secondary))",
                    foreground: "hsl(var(--secondary-foreground))",
                },
                muted: {
                    DEFAULT:    "hsl(var(--muted))",
                    foreground: "hsl(var(--muted-foreground))",
                },
                accent: {
                    DEFAULT:    "hsl(var(--accent))",
                    foreground: "hsl(var(--accent-foreground))",
                },
                destructive: {
                    DEFAULT:    "hsl(var(--destructive))",
                    foreground: "hsl(var(--destructive-foreground))",
                },

                // --- Semantic design tokens (via CSS var, cambian con el tema) ---
                surface:    "var(--surf)",
                elevated:   "var(--elev)",
                text1:      "var(--text1)",
                text2:      "var(--text2)",
                text3:      "var(--text3)",

                // --- Brand tokens (fijos, no cambian con el tema) ---
                brand: {
                    yellow:   "#FFD84D",
                    black:    "#0A0A0A",
                    charcoal: "#171717",
                    white:    "#FFFFFF",
                    gray:     "#B0B0B0",
                    cyan:     "#37B7F6",
                    lime:     "#82FF1F",
                    petrol:   "#002C45",
                },
            },
            // La letra del iPhone (SF Pro) donde la hay; Inter, su gemela, en Android y PC.
            // Manrope queda solo para los titulares grandes de la portada (font-display).
            fontFamily: {
                heading: ["-apple-system", "BlinkMacSystemFont", "Inter", "'Segoe UI'", "Roboto", "sans-serif"],
                sans:    ["-apple-system", "BlinkMacSystemFont", "Inter", "'Segoe UI'", "Roboto", "sans-serif"],
                display: ["Manrope", "-apple-system", "BlinkMacSystemFont", "Inter", "sans-serif"],
                mono:    ["ui-monospace", "'SF Mono'", "Menlo", "monospace"],
                // Las cosas de papel: el cartel, lo escrito a mano y lo escrito a máquina
                cartel:  ["Anton", "Impact", "sans-serif"],
                mano:    ["'Gochi Hand'", "'Bradley Hand'", "cursive"],
                maquina: ["'Courier Prime'", "'Courier New'", "monospace"],
            },
            // Letra con cuerpo: la negrita un poco más llena que 700
            fontWeight: {
                bold: "750",
            },
            letterSpacing: {
                tight:    "-0.02em",
                tighter:  "-0.03em",
                tightest: "-0.04em",
            },
            padding: {
                safe: "env(safe-area-inset-bottom)",
            },
            // La altura de la barra de arriba de la app (--menu en index.css): top-menu, h-menu, scroll-mt-menu
            spacing: {
                menu: "var(--menu)",
                pie:  "var(--pie)",
            },
            // Tres alturas, una sola luz (skill uiux-app-premium): reposo, flota, hoja
            boxShadow: {
                e1: "var(--rim), var(--e1)",
                e2: "var(--rim), var(--e2)",
                e3: "var(--e3)",
            },
            borderRadius: {
                sm:    "0.25rem",
                md:    "0.375rem",
                lg:    "0.5rem",
                xl:    "0.75rem",
                "2xl": "1rem",
                "3xl": "1.5rem",
            },
            keyframes: {
                "accordion-down": {
                    from: { height: "0" },
                    to:   { height: "var(--radix-accordion-content-height)" },
                },
                "accordion-up": {
                    from: { height: "var(--radix-accordion-content-height)" },
                    to:   { height: "0" },
                },
                "pulse-green": {
                    "0%, 100%": { opacity: "1" },
                    "50%":      { opacity: "0.5", transform: "scale(1.05)" },
                },
            },
            animation: {
                "accordion-down": "accordion-down 0.2s ease-out",
                "accordion-up":   "accordion-up 0.2s ease-out",
                "pulse-green":    "pulse-green 2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
            },
        },
    },
    plugins: [],
}
