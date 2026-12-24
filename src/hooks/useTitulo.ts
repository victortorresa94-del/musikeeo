import { useEffect } from 'react';

/** El título de la pestaña mientras se está en una pantalla: «Bajistas en Girona · Musikeeo» */
export function useTitulo(titulo?: string) {
    useEffect(() => {
        if (!titulo) return;
        const antes = document.title;
        document.title = `${titulo} · Musikeeo`;
        return () => { document.title = antes; };
    }, [titulo]);
}
