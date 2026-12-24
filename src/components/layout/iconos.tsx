import type { SVGProps } from 'react';

// Los iconos de la navegación, dibujados para la casa en una rejilla de 24: en línea cuando
// están en reposo y llenos en la pantalla donde se está (el hueco de dentro se recorta con el
// color del fondo). Un solo trazo para todos: 1,8.

export type NombreIcono = 'feed' | 'explorar' | 'bolos' | 'cancionero' | 'mensajes' | 'perfil' | 'buscar' | 'mas';

const HUECO = 'hsl(var(--background))';

export function Icono({ n, lleno, ...resto }: { n: NombreIcono; lleno?: boolean } & SVGProps<SVGSVGElement>) {
    const relleno = lleno ? 'currentColor' : 'none';
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...resto}>
            {n === 'feed' && (
                <path fill={relleno} d="M3.9 10.9 11 4.75a1.55 1.55 0 0 1 2 0l7.1 6.15c.5.43.8 1.06.8 1.72v6.13a1.75 1.75 0 0 1-1.75 1.75H15.4v-4.4a3.4 3.4 0 0 0-6.8 0v4.4H4.85a1.75 1.75 0 0 1-1.75-1.75v-6.13c0-.66.3-1.29.8-1.72Z" />
            )}
            {n === 'explorar' && (
                <>
                    <circle cx="12" cy="12" r="8.9" fill={relleno} />
                    <path d="m15.75 8.25-1.95 5.55-5.55 1.95 1.95-5.55 5.55-1.95Z" fill={lleno ? HUECO : 'none'} stroke={lleno ? HUECO : 'currentColor'} strokeWidth={lleno ? 1 : 1.6} />
                </>
            )}
            {n === 'bolos' && (
                <>
                    <rect x="3.4" y="4.9" width="17.2" height="15.7" rx="3.4" fill={relleno} />
                    <path d="M8 2.9v3.4M16 2.9v3.4" />
                    <path d="M4 10h16" stroke={lleno ? HUECO : 'currentColor'} strokeWidth={lleno ? 1.6 : 1.8} />
                    <circle cx="15.6" cy="15.4" r="1.75" fill={lleno ? HUECO : 'currentColor'} stroke="none" />
                </>
            )}
            {n === 'cancionero' && (
                <>
                    <path d="M9.1 17.7V6.55a1.3 1.3 0 0 1 1-1.27l8.1-1.9a1.3 1.3 0 0 1 1.6 1.27v10.9" />
                    {lleno && <path d="M9.1 9.6V6.55a1.3 1.3 0 0 1 1-1.27l8.1-1.9a1.3 1.3 0 0 1 1.6 1.27v2.5L9.1 9.6Z" fill="currentColor" />}
                    <circle cx="6.35" cy="17.85" r="2.75" fill={relleno} />
                    <circle cx="17.05" cy="15.65" r="2.75" fill={relleno} />
                </>
            )}
            {n === 'mensajes' && (
                <>
                    <path fill={relleno} d="M12 3.8c-5 0-9 3.35-9 7.65 0 2.4 1.25 4.5 3.2 5.9.05 1.05-.35 2.05-1.15 2.95 1.75.05 3.35-.5 4.6-1.45.75.15 1.55.25 2.35.25 5 0 9-3.35 9-7.65S17 3.8 12 3.8Z" />
                    {lleno && <path d="M8.2 11.5h.01M12 11.5h.01M15.8 11.5h.01" stroke={HUECO} strokeWidth={2.2} />}
                </>
            )}
            {n === 'perfil' && (
                <>
                    <circle cx="12" cy="8" r="4" fill={relleno} />
                    <path d="M4.5 20.3c.55-3.75 3.6-5.9 7.5-5.9s6.95 2.15 7.5 5.9" fill={relleno} />
                </>
            )}
            {n === 'buscar' && (
                <>
                    <circle cx="10.8" cy="10.8" r="6.9" />
                    <path d="m15.9 15.9 4.6 4.6" />
                </>
            )}
            {n === 'mas' && <path d="M12 5.2v13.6M5.2 12h13.6" strokeWidth={2.3} />}
        </svg>
    );
}
