import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { faltaDe } from '../../config/faltas';
import { useAuth } from '../../context/AuthContext';
import { gentePara, OFERTA_VACIA, type Persona } from '../../lib/oferta';
import { explorarService } from '../../services/explorarService';
import { Titular } from '../muro/Descolgado';
import { Retrato } from '../muro/Retrato';
import { AMARILLO, ENLACE } from '../ui/estilos';

/** Aún no has hablado con nadie: gente del muro a la que preguntarle algo */
export function SinNadie() {
    const uid = useAuth().user?.uid, [gente, setGente] = useState<Persona[]>([]);
    useEffect(() => { let vivo = true; explorarService.artistas().then(artistas => { if (vivo) setGente(gentePara(faltaDe('musico')!, { ...OFERTA_VACIA, artistas }, '')); }).catch(() => { /* sin red, sin caras */ }); return () => { vivo = false; }; }, []);
    const cerca = gente.filter(g => g.uid !== uid && g.foto).slice(0, 4);
    return (
        <div className="lado pb-16 pt-6 md:pt-16">
            <div className="grid gap-x-20 gap-y-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-center">
                <div>
                    <Titular>Aún no has hablado con nadie.</Titular>
                    <p className="mt-4 max-w-[30em] text-[19px] leading-[1.4] text-foreground md:text-[21px]">Pregunta a alguien del muro y seguís por aquí. El día, el sitio y el precio se quedan por escrito.</p>
                    <p className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2"><Link to="/muro/musico" className={AMARILLO}>Ver quién hay</Link><Link to="/muro/equipo" className={ENLACE}>Ver el equipo</Link></p>
                </div>
                {cerca.length > 0 && <div className="grid grid-cols-2 gap-x-7 gap-y-8 max-w-[560px] md:grid-cols-4 md:max-w-none lg:grid-cols-2 lg:max-w-[480px]">{cerca.map(g => <Retrato key={g.clave} clave={g.clave} nombre={g.nombre} src={g.foto} dibujo={g.dibujo} a={g.a} hueco="0.94" />)}</div>}
            </div>
        </div>
    );
}
