import type { SVGProps } from 'react';

// Los iconos de la navegación, dibujados para la casa en una rejilla de 24: en línea cuando
// están en reposo y llenos en la pantalla donde se está (el hueco de dentro se recorta con el
// color del fondo). Un solo trazo para todos: 1,8.

export type NombreIcono = 'inicio' | 'mercado' | 'bolos' | 'feed' | 'cancionero' | 'mensajes' | 'perfil' | 'buscar' | 'mas' | 'pin' | 'corazon' | 'guardar' | 'comentar' | 'enviar' | 'filtros';

const HUECO = 'hsl(var(--background))';

export function Icono({ n, lleno, ...resto }: { n: NombreIcono; lleno?: boolean } & SVGProps<SVGSVGElement>) {
    const relleno = lleno ? 'currentColor' : 'none';
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...resto}>
            {n === 'inicio' && (
                <>
                    <path fill={relleno} d="M3.8 10.9c0-.5.2-.9.6-1.2l6.5-5.3a1.7 1.7 0 0 1 2.2 0l6.5 5.3c.4.3.6.7.6 1.2v7.7a1.7 1.7 0 0 1-1.7 1.7h-13a1.7 1.7 0 0 1-1.700-1.7Z" />
                    <path d="M9.6 20.100v-4.400a1.200 1.200 0 0 1 1.200-1.200h2.400a1.200 1.200 0 0 1 1.200 1.200v4.400" fill={lleno ? HUECO : 'none'} stroke={lleno ? HUECO : 'currentColor'} strokeWidth={lleno ? 1 : 1.8} />
                </>
            )}
            {n === 'mercado' && (
                <>
                    <path fill={relleno} d="M4.900 12.300v6.200a1.700 1.700 0 0 0 1.700 1.700h10.800a1.700 1.700 0 0 0 1.700-1.700v-6.200" />
                    <path fill={relleno} d="M5.500 3.900h13l2.300 5.300a2.750 2.750 0 0 1-5.300 1 3.600 3.600 0 0 1-7 0 2.750 2.750 0 0 1-5.300-1Z" stroke={lleno ? HUECO : 'currentColor'} strokeWidth={lleno ? 1.300 : 1.800} />
                    <path d="M9.700 20v-3.600a1.200 1.200 0 0 1 1.200-1.200h2.200a1.200 1.200 0 0 1 1.200 1.200V20" fill={lleno ? HUECO : 'none'} stroke={lleno ? HUECO : 'currentColor'} strokeWidth={lleno ? 1 : 1.800} />
                </>
            )}
            {n === 'bolos' && (
                <>
                    <path fill={relleno} d="M5.500 5.200h13a2 2 0 0 1 2 2v11.100a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V7.200a2 2 0 0 1 2-2Z" />
                    <path d="M3.700 9.900h16.600" stroke={lleno ? HUECO : 'currentColor'} />
                    <path d="M8.100 3.400v3.300M15.900 3.400v3.300" />
                    <path d="M10.400 16.700v-3.500l3.700-.8v3.400" stroke={lleno ? HUECO : 'currentColor'} strokeWidth={1.500} />
                    <path d="M9.300 16.800h.01M13 15.900h.01" stroke={lleno ? HUECO : 'currentColor'} strokeWidth={2.500} />
                </>
            )}
            {n === 'feed' && <path fill={relleno} d="M6.600 5.300c0-1.400 1.500-2.200 2.700-1.500l10.500 6.700c1.100.7 1.100 2.300 0 3L9.300 20.200c-1.200.7-2.700-.1-2.700-1.500Z" />}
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
                    <path d="M8.200 11.500h.01M12 11.500h.01M15.800 11.500h.01" stroke={lleno ? HUECO : 'currentColor'} strokeWidth={2.100} />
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
            {n === 'mas' && <path d="M12 5.2v13.6M5.2 12h13.6" strokeWidth={2.4} />}
            {n === 'pin' && (
                <>
                    <path fill={relleno} d="M12 21.200c4.300-4 6.700-7.500 6.700-10.700A6.700 6.700 0 0 0 5.300 10.500c0 3.200 2.400 6.700 6.700 10.700Z" />
                    <circle cx="12" cy="10.300" r="2.400" fill={lleno ? HUECO : 'none'} stroke={lleno ? HUECO : 'currentColor'} />
                </>
            )}
            {n === 'corazon' && <path fill={relleno} d="M12 20.200C7.900 17.300 3.500 13.700 3.500 9.200 3.500 6.500 5.500 4.600 7.900 4.600c1.700 0 3.200.9 4.100 2.500.9-1.600 2.400-2.500 4.100-2.500 2.400 0 4.400 1.900 4.400 4.600 0 4.500-4.400 8.100-8.500 11Z" />}
            {n === 'guardar' && <path fill={relleno} d="M6.500 4h11A1.500 1.500 0 0 1 19 5.500v15l-7-4.600-7 4.600v-15A1.500 1.500 0 0 1 6.500 4Z" />}
            {n === 'comentar' && <path fill={relleno} d="M12 3.700c-4.900 0-8.600 3.500-8.600 8a8 8 0 0 0 1.200 4.200L3.700 20.300l4.300-1.100a9.200 9.200 0 0 0 4 .9c4.900 0 8.600-3.500 8.600-8.200s-3.700-8.200-8.600-8.200Z" />}
            {n === 'enviar' && <path d="M20.600 4.200 3.800 9.300l7 3.600 3.500 7ZM10.800 12.900l9.800-8.700" />}
            {n === 'filtros' && (
                <>
                    <path d="M3.800 8h8.400M17.800 8h2.400M3.800 16h2.400M11.800 16h8.400" />
                    <circle cx="15" cy="8" r="2.600" /><circle cx="9" cy="16" r="2.600" />
                </>
            )}
        </svg>
    );
}
