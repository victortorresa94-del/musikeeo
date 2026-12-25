import { Minus, Plus } from 'lucide-react';
import type { Artist } from '../../types';
import { GENEROS } from '../../lib/leerPerfil';
import { comoSeDice, deComas, palabrasPara, rodeada, rodear, rolDeCara, sonVarios, type Cara } from '../../lib/miFicha';
import type { Parche, Papeles } from '../../services/fichaService';
import { Bloque, Campo, Elecciones } from '../ui/campos';
import { ENTRADA, FOCO } from '../ui/estilos';

/** Lo primero de tu ficha: qué haces, qué estilos y dónde. Con eso se te encuentra */
export function Presentacion({ cara, papeles, cambia }: { cara: Cara; papeles: Papeles; cambia: (p: Parche) => void }) {
    if (cara === 'musico') return <DeMusico a={papeles.artista!} cambia={cambia} />;
    if (cara === 'tecnico') {
        const t = papeles.proveedor!, rol = rolDeCara('tecnico', t.services);
        return (
            <>
                <div id="que"><Bloque que={rol === 'tienda' ? '¿Qué tenéis?' : '¿Qué haces?'}><Elecciones opciones={palabrasPara(rol, t.services)} puestas={t.services} otra="otra cosa" ejemplo="Vídeo" alTocar={q => cambia({ services: rodear(t.services, q, 8) })} /></Bloque></div>
                <Zonas valor={(t.coverageAreas ?? []).join(', ') || t.city || ''} alEscribir={zs => cambia({ coverageAreas: zs, city: zs[0] ?? '' })} />
            </>
        );
    }
    const p = papeles.perfil!, es = p.skills ?? [], rol = rolDeCara('sala', es);
    return (
        <>
            <div id="que"><Bloque que={rol === 'cliente' ? '¿Para qué buscas música?' : '¿Qué es?'} nota="Hasta tres"><Elecciones opciones={palabrasPara(rol, es)} puestas={es} alTocar={q => cambia({ skills: rodear(es, q, 3) })} /></Bloque></div>
            <Sitio que={rol === 'cliente' ? 'Tu ciudad' : 'Dónde está'} valor={p.location ?? ''} alEscribir={location => cambia({ location })} />
        </>
    );
}

const REDONDO = `pulsable flex h-12 w-12 items-center justify-center rounded-full bg-fill text-foreground disabled:opacity-40 ${FOCO}`;
function DeMusico({ a, cambia }: { a: Artist; cambia: (p: Parche) => void }) {
    const tags = a.tags ?? [], estilos = a.genres ?? [], cuantos = Math.round(Number(a.ficha?.musicos) || 0), varios = sonVarios(tags, cuantos);
    const son = (n: number) => cambia({ ficha: { ...a.ficha, musicos: n > 1 ? Math.min(30, n) : undefined } });
    return (
        <>
            <div id="que"><Bloque que={varios ? '¿Qué sois?' : '¿Qué tocas?'} nota="Hasta cuatro"><Elecciones opciones={palabrasPara('musico', tags)} puestas={tags} otra="otra cosa" ejemplo="Gaitero" alTocar={q => cambia({ tags: rodear(tags, q.toLowerCase(), 4) })} /></Bloque></div>
            {varios && (
                <Bloque que="¿Cuántos sois?">
                    <div className="flex items-center gap-4">
                        <button type="button" aria-label="Uno menos" disabled={cuantos < 2} onClick={() => son(cuantos - 1)} className={REDONDO}><Minus className="h-5 w-5" strokeWidth={2.4} /></button>
                        <b aria-live="polite" className="min-w-[1.6em] text-center text-[24px] font-extrabold tracking-[-0.03em] text-foreground">{cuantos > 1 ? cuantos : '?'}</b>
                        <button type="button" aria-label="Uno más" onClick={() => son(Math.max(1, cuantos) + 1)} className={REDONDO}><Plus className="h-5 w-5" strokeWidth={2.4} /></button>
                    </div>
                </Bloque>
            )}
            <Bloque que="Estilos" nota="Hasta cinco"><Elecciones opciones={[...GENEROS, ...estilos.filter(g => !rodeada(GENEROS, g))].map(g => ({ dice: comoSeDice(g), guarda: g }))} puestas={estilos} otra="otro" ejemplo="Bossa nova" alTocar={q => cambia({ genres: rodear(estilos, q, 5) })} /></Bloque>
            <Sitio que="Tu ciudad" valor={a.city ?? ''} alEscribir={city => cambia({ city })} />
        </>
    );
}

const Sitio = ({ que, valor, alEscribir }: { que: string; valor: string; alEscribir: (t: string) => void }) => (
    <Campo que={que}><input value={valor} onChange={e => alEscribir(e.target.value.slice(0, 90))} placeholder="Girona" autoComplete="address-level2" autoCorrect="off" spellCheck={false} className={ENTRADA} /></Campo>
);
/** Un técnico puede trabajar en varias: se escriben seguidas. Lo escrito manda, y se ordena al salir */
const Zonas = ({ valor, alEscribir }: { valor: string; alEscribir: (zs: string[]) => void }) => (
    <Campo que="¿Dónde trabajas?" nota="Si son varios sitios, sepáralos con comas."><input defaultValue={valor} onChange={e => alEscribir(deComas(e.target.value))} maxLength={160} placeholder="Girona, Barcelona" autoComplete="off" autoCorrect="off" spellCheck={false} className={ENTRADA} /></Campo>
);
