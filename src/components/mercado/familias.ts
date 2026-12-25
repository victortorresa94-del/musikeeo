// Las familias del mercado, en el orden de las fotos redondas. Las claves son las de config/faltas
const de = (n: string) => ({ imagen: `/images/categorias/${n}.webp`, entera: true });
export const FAMILIAS: { id: string; nombre: string; imagen: string; entera?: boolean; fondo?: string }[] = [
    { id: 'guitarra', nombre: 'Guitarras', ...de('guitarras') },
    { id: 'altavoces', nombre: 'Sonido', ...de('altavoces') },
    { id: 'teclado', nombre: 'Teclados', ...de('teclados') },
    { id: 'bateria', nombre: 'Baterías', ...de('bateria') },
    { id: 'cables', nombre: 'Accesorios', imagen: '/images/figuras/m/cable.webp', fondo: 'bg-pastel-rosa' },
    { id: 'cuerdas', nombre: 'Cuerda', ...de('cuerdas') },
    { id: 'viento', nombre: 'Viento', imagen: '/images/figuras/m/saxofonista.webp', fondo: 'bg-pastel-cielo' },
];
