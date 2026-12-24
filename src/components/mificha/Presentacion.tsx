import type { Artist } from '../../types';
import { GENEROS } from '../../lib/leerPerfil';
import { comoSeDice, deComas, palabrasPara, rodeada, rodear, rolDeCara, sonVarios, type Cara } from '../../lib/miFicha';
import type { Parche, Papeles } from '../../services/fichaService';
import { cn } from '../../lib/utils';
import { Palabras, TiraCampo } from '../entrar/Huecos';

/** Lo que dice la frase de tu ficha, palabra a palabra: se rodea y la frase de arriba se reescribe */
export function Presentacion({ cara, papeles, cambia }: { cara: Cara; papeles: Papeles; cambia: (p: Parche) => void }) {
    if (cara === 'musico') return <DeMusico a={papeles.artista!} cambia={cambia} />;
    if (cara === 'tecnico') {
        const t = papeles.proveedor!, rol = rolDeCara('tecnico', t.services), zonas = t.coverageAreas ?? [];
        return (
            <div className="retoca-frase">
                <Renglon une={rol === 'tienda' ? 'Tenemos' : 'Hago'} hay={t.services.length > 0}>
                    <Palabras opciones={palabrasPara(rol, t.services)} puestas={t.services} otra="otra cosa" ejemplo="vídeo" alTocar={q => cambia({ services: rodear(t.services, q, 8) })} />
                </Renglon>
                <Renglon une="en"><Sitio key={cara} valor={zonas.join(', ') || t.city || ''} que="Dónde trabajas, separado por comas" ejemplo="Girona, Barcelona" alEscribir={v => { const zs = deComas(v); cambia({ coverageAreas: zs, city: zs[0] ?? '' }); }} /></Renglon>
            </div>
        );
    }
    const p = papeles.perfil!, es = p.skills ?? [], rol = rolDeCara('sala', es);
    return (
        <div className="retoca-frase">
            <Renglon une={rol === 'cliente' ? 'Busco música para' : 'Es'} hay={es.length > 0}><Palabras opciones={palabrasPara(rol, es)} puestas={es} alTocar={q => cambia({ skills: rodear(es, q, 3) })} /></Renglon>
            <Renglon une="en"><Sitio valor={p.location ?? ''} que="Tu ciudad" ejemplo="Girona" alEscribir={location => cambia({ location })} /></Renglon>
        </div>
    );
}

function DeMusico({ a, cambia }: { a: Artist; cambia: (p: Parche) => void }) {
    const tags = a.tags ?? [], estilos = a.genres ?? [], cuantos = Math.round(Number(a.ficha?.musicos) || 0), varios = sonVarios(tags, cuantos);
    const son = (n: number) => cambia({ ficha: { ...a.ficha, musicos: n > 1 ? Math.min(30, n) : undefined } });
    return (
        <div className="retoca-frase">
            <Renglon une={varios ? 'Somos' : 'Soy'} hay={tags.length > 0}>
                <Palabras opciones={palabrasPara('musico', tags)} puestas={tags} otra="otra cosa" ejemplo="gaitero" alTocar={q => cambia({ tags: rodear(tags, q.toLowerCase(), 4) })} />
            </Renglon>
            {varios && (
                <Renglon une="y somos">
                    <span role="group" aria-label="Cuántos sois" className="cuantos">
                        <button type="button" aria-label="Uno menos" disabled={cuantos < 2} onClick={() => son(cuantos - 1)}>−</button>
                        <b aria-live="polite">{cuantos > 1 ? cuantos : '?'}</b>
                        <button type="button" aria-label="Uno más" onClick={() => son(Math.max(1, cuantos) + 1)}>+</button>
                    </span>
                </Renglon>
            )}
            <Renglon une={varios ? 'Tocamos' : 'Toco'} hay={estilos.length > 0}>
                <Palabras opciones={[...GENEROS, ...estilos.filter(g => !rodeada(GENEROS, g))].map(g => ({ dice: comoSeDice(g), guarda: g }))}
                    puestas={estilos} otra="otro estilo" ejemplo="bossa nova" alTocar={q => cambia({ genres: rodear(estilos, q, 5) })} />
            </Renglon>
            <Renglon une="en"><Sitio valor={a.city ?? ''} que="Tu ciudad" ejemplo="Girona" alEscribir={city => cambia({ city })} /></Renglon>
        </div>
    );
}

const Renglon = ({ une, hay, children }: { une: string; hay?: boolean; children: React.ReactNode }) => (
    <div role="group" aria-label={une} className={cn('renglon-pase', hay && 'hay')}><span className="une">{une}</span>{children}</div>
);

const Sitio = ({ valor, que, ejemplo, alEscribir }: { valor: string; que: string; ejemplo: string; alEscribir: (t: string) => void }) => (
    <TiraCampo que={que} valor={valor} ejemplo={ejemplo} forma={1} giro={0.6} ahora={!valor} max={90} autoComplete="address-level2" alEscribir={alEscribir} />
);
