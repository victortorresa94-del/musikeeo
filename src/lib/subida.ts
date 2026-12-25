import { toast } from 'sonner';
import { postService } from '../services/postService';
import type { Post } from '../types';
import { achicar } from './fotos';

// Lo que se está subiendo al Feed. No espera en la hoja: se cierra, se sigue mirando y arriba se ve
// cuánto falta. Si se cambia de pantalla, también sigue. Una cosa cada vez.

type Pieza = Parameters<typeof postService.create>[0];
export interface Subida { mini: string; video: boolean; estado: 'sube' | 'falla'; /** De 0 a 1 */ va: number }

let subida: Subida | null = null, pieza: Pieza | null = null, hecho: Post | null = null;
const oyentes = new Set<() => void>();
// La marca en la página: mientras sube, la app no se recarga sola aunque haya versión nueva (lib/directo.ts)
const pon = (x: Subida | null) => { subida = x; document.documentElement.toggleAttribute('data-subiendo', x?.estado === 'sube'); oyentes.forEach(f => f()); };
export const suscribir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };
export const laSubida = () => subida;
/** Lo último publicado, una sola vez: el Feed lo pone el primero */
export const recogeHecho = () => { const p = hecho; hecho = null; return p; };

const avisa = (e: BeforeUnloadEvent) => e.preventDefault();

async function va(p: Pieza) {
    window.addEventListener('beforeunload', avisa);
    try {
        const file = p.file.type.startsWith('image/') ? await achicar(p.file) : p.file;
        hecho = await postService.create({ ...p, file, onProgress: n => { if (subida) pon({ ...subida, va: n }); } });
        const { video, mini } = subida!;
        pieza = null; pon(null); URL.revokeObjectURL(mini);
        toast.success(video ? 'Tu vídeo ya está en el feed' : 'Tu foto ya está en el feed');
    } catch (e) {
        console.error('No se ha podido publicar:', e);
        if (subida) pon({ ...subida, estado: 'falla' });
    } finally { window.removeEventListener('beforeunload', avisa); }
}

export function subir(p: Pieza, mini: string) {
    pieza = p; hecho = null;
    pon({ mini, video: p.file.type.startsWith('video/'), estado: 'sube', va: 0 });
    void va(p);
}
export const subirOtraVez = () => { if (pieza && subida) { pon({ ...subida, estado: 'sube', va: 0 }); void va(pieza); } };
export const dejarlo = () => { if (subida) URL.revokeObjectURL(subida.mini); pieza = null; pon(null); };
