import type { CSSProperties, ReactNode } from 'react';
import { Pinza } from './Cosas';

export interface Tendido { papel: ReactNode; titulo: string; texto: string }

/** Un papel en la cuerda, con sus pinzas: se mece al llegar y al pasar por encima */
export const EnLaCuerda = ({ children, pinzas = 2, ancho, className = '', style }: { children: ReactNode; pinzas?: 1 | 2; ancho: string; className?: string; style?: CSSProperties }) => (
    <span className={`tendido ${className}`} style={{ width: ancho, ...style }}>
        {pinzas === 1 ? <Pinza className="left-1/2 -ml-[8px] -top-[17px]" /> : <><Pinza className="left-[11%] -top-[17px]" /><Pinza className="right-[11%] -top-[17px]" /></>}
        {children}
    </span>
);

/** Cómo va, en tres cosas colgadas de una cuerda. En el PC es una sola cuerda; en el móvil, una para cada una */
export function Tendedero({ titulo, cosas, nota, fondo = 'cielo' }: { titulo: ReactNode; cosas: [Tendido, Tendido, Tendido]; nota?: string; fondo?: string }) {
    return (
        <section aria-labelledby="t-tendedero" className={`relative overflow-x-clip fondo-${fondo} py-20 md:py-28`}>
            <div className="ancho">
                <h2 id="t-tendedero" data-entra className="titular titular-2">{titulo}</h2>
                <ol className="tendedero mt-14 grid gap-y-16 lg:mt-20 lg:grid-cols-3 lg:grid-rows-[auto_auto] lg:gap-x-8 lg:gap-y-0">
                    <li aria-hidden className="!absolute inset-x-0 top-0 max-lg:hidden"><svg className="cuerda-larga !left-0 !right-0 !w-full" viewBox="0 0 100 26" preserveAspectRatio="none"><path d="M-40 -60Q50 160 140 -60" /></svg></li>
                    {cosas.map((c, i) => (
                        <li key={c.titulo} data-entra="tendido" style={{ '--orden': i } as CSSProperties} className="lg:row-span-2 lg:grid lg:grid-rows-subgrid">
                            <svg aria-hidden className="cuerda-larga lg:hidden" viewBox="0 0 100 26" preserveAspectRatio="none"><path d="M-4 0Q50 50 104 0" /></svg>
                            <span aria-hidden className={`flex justify-center pt-[25px] ${i === 1 ? 'lg:pt-[50px]' : 'lg:pt-[35px]'}`}>{c.papel}</span>
                            <span className="mt-8 block text-center lg:mt-10">
                                <span className="titular titular-3 block">{c.titulo}</span>
                                <span className="mx-auto mt-2 block max-w-[20em] text-[17px] leading-snug [text-wrap:pretty]">{c.texto}</span>
                            </span>
                        </li>
                    ))}
                </ol>
                {nota && <p className="mt-14 text-center text-[14px] opacity-75">{nota}</p>}
            </div>
        </section>
    );
}
