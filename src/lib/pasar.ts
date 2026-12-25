import { toast } from 'sonner';

/** Pasar algo de Musikeeo a quien sea: la hoja de compartir del móvil o, si no la hay, el enlace copiado */
export async function pasar({ titulo, texto, ruta }: { titulo: string; texto?: string; ruta: string }) {
    const url = `${window.location.origin}${ruta}`;
    try {
        if (navigator.share) await navigator.share({ title: titulo, text: texto, url });
        else { await navigator.clipboard.writeText(url); toast.success('Enlace copiado'); }
    } catch { /* lo ha cancelado */ }
}
