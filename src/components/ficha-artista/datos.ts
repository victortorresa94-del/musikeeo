// La carta y los días de alguien, sacados SOLO de sus datos (nada inventado). Los paquetes de
// Firestore no siempre tienen la forma de `ServicePackage` (la duración llega
// como «2h 30min», sin `isActive` ni `currency`): aquí se leen con cuidado.
import type { Artist } from '../../types';

const texto = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const numero = (v: unknown) => {
    const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v.replace(',', '.')) : NaN;
    return isFinite(n) && n > 0 ? n : null;
};

/** «2h 30min» → «2 h 30 min»; 1.5 → «1 h 30 min» */
function duracion(v: unknown): string {
    if (typeof v === 'number' && isFinite(v) && v > 0) {
        const h = Math.floor(v);
        const m = Math.round((v - h) * 60);
        return [h ? `${h} h` : '', m ? `${m} min` : ''].filter(Boolean).join(' ');
    }
    return texto(v).replace(/(\d)\s*h(?:oras?)?\b/gi, '$1 h').replace(/(\d)\s*min(?:utos)?\b/gi, '$1 min');
}

export interface Paquete {
    id: string;
    nombre: string;
    descripcion: string;
    precio: number | null;
    duracion: string;
    incluye: string[];
}

export function paquetesDe(a: Pick<Artist, 'packages'>): Paquete[] {
    const lista: unknown[] = Array.isArray(a.packages) ? a.packages : [];
    return lista.flatMap((raw, i) => {
        if (!raw || typeof raw !== 'object') return [];
        const p = raw as Record<string, unknown>;
        if (p.isActive === false) return [];
        const nombre = texto(p.name);
        if (!nombre) return [];
        return [{
            id: texto(p.id) || `p${i}`,
            nombre,
            descripcion: texto(p.description),
            precio: numero(p.price),
            duracion: duracion(p.duration),
            incluye: Array.isArray(p.includes) ? p.includes.map(texto).filter(Boolean) : [],
        }];
    });
}

export function precioDesde(a: Pick<Artist, 'priceFrom'>, paquetes: Paquete[]): number | null {
    const propio = numero(a.priceFrom);
    if (propio) return propio;
    const precios = paquetes.map(p => p.precio).filter((x): x is number => x !== null);
    return precios.length ? Math.min(...precios) : null;
}

/** El estado de cada día que el artista ha marcado */
export function estadosDe(a: Pick<Artist, 'availability'>): Map<string, string> {
    const m = new Map<string, string>();
    for (const d of Array.isArray(a.availability) ? a.availability : []) {
        if (d && typeof d.date === 'string' && typeof d.status === 'string') m.set(d.date.slice(0, 10), d.status);
    }
    return m;
}
