import { useEffect, useRef, useState, type ReactNode } from 'react';
import { PAGINAS_WEB } from '../../config/web';
import { AvisoCookies } from './AvisoCookies';
import { Cerrar, Flecha, MenuRayas } from './Iconos';

const MENU = PAGINAS_WEB.filter(p => p.menu);
const MERCADO = { ruta: '/market', menu: 'Mercado' };
/** Quién sale en cada fila del menú del móvil */
const FIGURA: Record<string, string> = { '/contratar': 'novios', '/musicos': 'rumbero', '/salas': 'sala', '/tecnicos': 'tecnico' };

/** Si no cabe al lado (letra grande, móvil estrecho), el nombre baja de renglón y no se ve: queda el logo */
function Marca({ className = '' }: { className?: string }) {
    return (
        <a href="/home" aria-label="Musikeeo, portada" className={`flex h-9 min-w-9 flex-wrap items-center gap-x-2.5 overflow-hidden lg:h-11 lg:shrink-0 ${className}`}>
            <img src="/logo-musikeeo.png?v=6" alt="" width={44} height={44} className="h-9 w-9 rounded-[10px] lg:h-11 lg:w-11 lg:rounded-xl" />
            <span className="font-display text-[21px] font-extrabold leading-9 tracking-[-0.04em] lg:text-[25px] lg:leading-[44px]">Musikeeo</span>
        </a>
    );
}

/** Entrar o crear cuenta; si en este navegador ya hay sesión, la puerta es una: la app.
 *  Las dos versiones van en el HTML y elige la clase que pone web.html antes de pintar */
const sinSesion = '[.con-sesion_&]:hidden', conSesion = 'hidden [.con-sesion_&]:inline-flex';

function Cabecera({ ruta }: { ruta: string }) {
    const [bajada, setBajada] = useState(false);
    const [escondida, setEscondida] = useState(false);
    const menu = useRef<HTMLDialogElement>(null);

    // Arriba del todo no pesa; al bajar se va y al subir vuelve, con fondo
    useEffect(() => {
        let antes = window.scrollY;
        const mira = () => {
            const y = window.scrollY;
            setBajada(y > 24);
            if (Math.abs(y - antes) > 6) { setEscondida(y > antes && y > window.innerHeight * 0.6); antes = y; }
        };
        mira();
        window.addEventListener('scroll', mira, { passive: true });
        return () => window.removeEventListener('scroll', mira);
    }, []);

    return (
        <header className={`fixed inset-x-0 top-0 z-50 h-cab transition-[transform,background-color,box-shadow] duration-300 focus-within:translate-y-0 ${escondida ? '-translate-y-full' : ''} ${bajada ? 'bg-papel shadow-[0_1px_0_var(--hilo)]' : 'cabecera-alta'}`}>
            <div className="ancho flex h-full items-center gap-2 sm:gap-6">
                <Marca />
                <nav aria-label="Principal" className="hidden items-center whitespace-nowrap lg:flex xl:ml-12 xl:gap-1">
                    {[...MENU, MERCADO].map(p => (
                        <a key={p.ruta} href={p.ruta} aria-current={p.ruta === ruta ? 'page' : undefined}
                            className="relative rounded-lg px-2.5 py-2.5 text-[15px] font-medium after:absolute after:inset-x-2.5 xl:px-3.5 xl:text-[16px] xl:after:inset-x-3.5 after:bottom-1.5 after:h-[3px] after:origin-left after:scale-x-0 after:rounded-full after:bg-amarillo after:transition-transform after:duration-300 hover:after:scale-x-100 aria-[current=page]:font-semibold aria-[current=page]:after:scale-x-100">
                            {p.menu}
                        </a>
                    ))}
                </nav>
                <div className="ml-auto flex shrink-0 items-center gap-2 whitespace-nowrap">
                    <a href="/login" className={`${sinSesion} hidden h-11 items-center rounded-xl px-4 text-[16px] font-medium sm:inline-flex hover:bg-papel-hondo`}>Entrar</a>
                    <a href="/register" className={`${sinSesion} inline-flex h-10 items-center rounded-xl bg-tinta px-4 text-[15px] font-semibold text-papel max-[374px]:px-3.5 lg:h-11 lg:px-5 lg:text-[16px]`}>Crear cuenta</a>
                    <a href="/app" className={`${conSesion} h-10 items-center gap-1.5 rounded-xl bg-tinta px-4 text-[15px] font-semibold text-papel lg:h-11 lg:px-5 lg:text-[16px]`}>Abrir la app</a>
                    <button type="button" aria-label="Menú" onClick={() => menu.current?.showModal()} className="-mr-2 grid h-11 w-11 place-items-center rounded-xl lg:hidden"><MenuRayas /></button>
                </div>
            </div>

            {/* El menú del móvil: a pantalla completa, con quien eres en grande */}
            <dialog ref={menu} aria-label="Menú" onClick={e => { if ((e.target as HTMLElement).closest('a')) menu.current?.close(); }}
                className="menu-movil m-0 h-[100dvh] max-h-none w-screen max-w-none bg-papel p-0 text-tinta">
                <div className="flex h-full flex-col px-5 pb-[calc(20px+env(safe-area-inset-bottom))]">
                    <div className="flex h-cab items-center justify-between">
                        <Marca />
                        <button type="button" aria-label="Cerrar el menú" onClick={() => menu.current?.close()} className="-mr-2 grid h-11 w-11 place-items-center rounded-xl"><Cerrar /></button>
                    </div>
                    <nav aria-label="Para quién es" className="mt-2 flex-1">
                        {MENU.map((p, i) => (
                            <a key={p.ruta} href={p.ruta} aria-current={p.ruta === ruta ? 'page' : undefined} style={{ '--orden': i } as React.CSSProperties}
                                className="fila-menu flex h-[84px] items-center justify-between border-b border-hilo">
                                <span className="titular text-[29px]">{p.menu}</span>
                                <img src={`/images/figuras/m/${FIGURA[p.ruta]}.webp`} alt="" className="h-[72px] w-auto self-end" />
                            </a>
                        ))}
                        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-[16px] font-medium">
                            <a href="/market">Mercado</a><a href="/eventos">Bolos</a><a href="/feed">Feed</a><a href="/cancionero">Cancionero</a><a href="/preguntas">Preguntas</a><a href="/historia">La historia</a>
                        </div>
                    </nav>
                    <div className={`${sinSesion} grid grid-cols-2 gap-3`}>
                        <a href="/login" className="boton border border-tinta">Entrar</a>
                        <a href="/register" className="boton boton-amarillo">Crear cuenta</a>
                    </div>
                    <a href="/app" className={`${conSesion} boton boton-amarillo`}>Abrir la app <Flecha /></a>
                </div>
            </dialog>
        </header>
    );
}

const PIE: [string, [string, string][]][] = [
    ['Quién eres', MENU.map((p): [string, string] => [p.menu!, p.ruta])],
    ['La app', [['Inicio', '/inicio'], ['Mercado', '/market'], ['Bolos', '/eventos'], ['Feed', '/feed'], ['Cancionero', '/cancionero'], ['Rodrigo', '/rodrigo']]],
    ['Musikeeo', [['La historia', '/historia'], ['Preguntas', '/preguntas'], ['Escríbenos', 'mailto:hola@musikeeo.com'], ['Instagram', 'https://instagram.com/musikeeo']]],
    ['Letra pequeña', [['Aviso legal', '/aviso-legal'], ['Privacidad', '/privacidad'], ['Cookies', '/cookies'], ['Condiciones', '/terminos'], ['Avisos de derechos', '/avisos-derechos']]],
];

function Pie() {
    return (
        <footer className="en-oscuro overflow-clip bg-noche text-papel">
            <div className="ancho grid grid-cols-2 gap-x-6 gap-y-10 pt-16 md:grid-cols-4 md:pt-24">
                {PIE.map(([titulo, enlaces]) => (
                    <div key={titulo}>
                        <p className="text-[15px] font-semibold text-noche-suave">{titulo}</p>
                        <ul className="mt-3 space-y-0.5">
                            {enlaces.map(([n, a]) => (
                                <li key={a}><a href={a} {...(a.startsWith('https') ? { target: '_blank', rel: 'noreferrer' } : {})} className="inline-block py-[9px] text-[17px] font-medium decoration-amarillo decoration-2 underline-offset-[5px] hover:underline">{n}</a></li>
                            ))}
                        </ul>
                    </div>
                ))}
            </div>
            <p aria-hidden className="titular mt-16 select-none whitespace-nowrap text-center text-[9.2vw] leading-[0.9] text-amarillo md:mt-24">Conecta. Crea. Suena.</p>
            <div className="ancho flex flex-wrap justify-between gap-x-6 gap-y-1 pb-[calc(28px+env(safe-area-inset-bottom))] pt-[5vw] text-[15px] text-noche-suave">
                <p>Musikeeo, hecho en Barcelona</p>
                <p>Las figuras son ilustraciones. La música la ponéis vosotros.</p>
            </div>
        </footer>
    );
}

/** Lo que llevan todas las páginas de la web alrededor */
export function Marco({ ruta, children }: { ruta: string; children: ReactNode }) {
    // Ya hay código que enseñe lo que entra al bajar: solo ahora se puede esconder (ver web.css)
    useEffect(() => {
        const raiz = document.documentElement;
        const cosas = [...document.querySelectorAll('[data-entra]')];
        const altura = window.innerHeight;
        cosas.forEach(c => { if (c.getBoundingClientRect().top < altura) c.classList.add('dentro'); });
        raiz.classList.add('vivo');
        const ojo = new IntersectionObserver(es => es.forEach(e => {
            if (!e.isIntersecting) return;
            e.target.classList.add('dentro'); ojo.unobserve(e.target);
        }), { rootMargin: '0px 0px -12% 0px' });
        cosas.forEach(c => ojo.observe(c));
        return () => ojo.disconnect();
    }, []);

    return (
        <>
            <a href="#contenido" className="fixed left-3 top-3 z-[60] -translate-y-20 rounded-xl bg-tinta px-4 py-3 font-semibold text-papel opacity-0 focus:translate-y-0 focus:opacity-100">Ir al contenido</a>
            <Cabecera ruta={ruta} />
            <main id="contenido">{children}</main>
            <Pie />
            <AvisoCookies />
        </>
    );
}
