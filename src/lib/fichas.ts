// Las fichas de lo que sale en las listas. Su código se trae mientras se mira una lista: cuando se
// toca un papel ya está aquí, y puede viajar hasta su sitio sin esperar
export const fichas = {
    bolo: () => import('../pages/ficha/Bolo'),
    anuncio: () => import('../pages/ficha/Anuncio'),
    persona: () => import('../pages/ficha/Persona'),
};
export const traerFichas = () => { for (const f of Object.values(fichas)) f().catch(() => { /* sin red: se pedirá al abrirla */ }); };
