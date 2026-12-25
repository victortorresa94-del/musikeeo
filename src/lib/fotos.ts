import { storageService } from '../services/storageService';

/** Una foto puesta en la pantalla de publicar: ya subida (solo `url`) o recién elegida, por subir */
export interface Foto { url: string; archivo?: File }

/** De los archivos elegidos a fotos que ya se pueden ver */
export const leerFotos = (archivos: FileList | null): Foto[] => [...(archivos ?? [])].filter(f => f.type.startsWith('image/')).map(archivo => ({ url: URL.createObjectURL(archivo), archivo }));

// Las del móvil pesan 4 u 8 MB y no se admiten más de 5: antes de subirlas se dejan en lo que se va
// a ver. Si el navegador no sabe leer una, se sube tal cual
const LADO = 1600;
export async function achicar(f: File): Promise<File> {
    if (f.type === 'image/gif') return f;
    try {
        // Con su giro ya puesto: el móvil la guarda tumbada y lo apunta aparte
        const foto = await createImageBitmap(f, { imageOrientation: 'from-image' }), k = Math.min(1, LADO / Math.max(foto.width, foto.height));
        if (k === 1 && f.size < 900_000) { foto.close(); return f; }
        const lienzo = document.createElement('canvas'), c = lienzo.getContext('2d');
        if (!c) return f;
        lienzo.width = Math.round(foto.width * k); lienzo.height = Math.round(foto.height * k);
        c.fillStyle = '#fff'; c.fillRect(0, 0, lienzo.width, lienzo.height);     // un PNG sin fondo, sobre blanco
        c.drawImage(foto, 0, 0, lienzo.width, lienzo.height); foto.close();
        const b = await new Promise<Blob | null>(ok => lienzo.toBlob(ok, 'image/jpeg', 0.86));
        return b && b.size < f.size ? new File([b], `${f.name.replace(/\.[^.]+$/, '')}.jpg`, { type: 'image/jpeg' }) : f;
    } catch { return f; }
}

/** Sube a `carpeta` las que falten y devuelve las direcciones, en el mismo orden */
export const subirFotos = (fotos: Foto[], carpeta: string): Promise<string[]> => Promise.all(fotos.map(async ({ url, archivo }, i) => {
    if (!archivo) return url;
    const f = await achicar(archivo);
    return storageService.uploadFile(f, `${carpeta}/${i}_${f.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`);
}));
