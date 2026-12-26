import { useEffect, useState, type ReactNode } from 'react';
import { faltaDe } from '../../config/faltas';
import { useAuth } from '../../context/AuthContext';
import { gentePara, OFERTA_VACIA, type Persona } from '../../lib/oferta';
import { explorarService } from '../../services/explorarService';
import { Cabecera } from '../layout/Cabecera';
import { Vacio } from '../tarjetas/Controles';
import { TarjetaGente } from '../tarjetas/Tarjetas';
import { Tira } from '../tarjetas/Tira';

/** Aún no has hablado con nadie: gente a la que escribir */
export function SinNadie({ pestanas }: { pestanas?: ReactNode }) {
    const uid = useAuth().user?.uid, [gente, setGente] = useState<Persona[]>([]);
    useEffect(() => { let vivo = true; explorarService.artistas().then(artistas => { if (vivo) setGente(gentePara(faltaDe('musico')!, { ...OFERTA_VACIA, artistas }, '')); }).catch(() => { /* sin red, sin caras */ }); return () => { vivo = false; }; }, []);
    const cerca = gente.filter(g => g.uid !== uid && g.foto && !g.ejemplo).slice(0, 10);
    return (
        <div className="lado pb-12">
            <Cabecera titulo="Mensajes" atras="/inicio" alLado={<></>} />
            {pestanas}
            <Vacio objeto="/images/perfil/mensajes.webp" titulo="Aún no has escrito a nadie" a="/explorar/musico" boton="Buscar músicos">Cuando escribas a alguien o pidas algo, lo sigues por aquí: qué día, dónde y cuánto.</Vacio>
            {cerca.length > 0 && <Tira titulo="Puedes escribir a" a="/explorar/musico">{cerca.map(g => <TarjetaGente key={g.clave} g={g} />)}</Tira>}
        </div>
    );
}
