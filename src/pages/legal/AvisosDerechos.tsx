import { useState } from 'react';
import { Campo, Casilla, Eleccion, Bloque, Texto } from '../../components/ui/campos';
import { AMARILLO, ENTRADA } from '../../components/ui/estilos';
import { cn } from '../../lib/utils';
import LegalPageLayout from './LegalPageLayout';

const CORREO = 'hola@musikeeo.com';
const COMO = ['Autor o autora', 'Editorial o titular', 'Representante', 'Otra persona'];

// Canal para avisar de contenido que infringe derechos (art. 16 del Reglamento de Servicios
// Digitales, DSA). Sin servidor: el formulario prepara el correo con todo lo que hace falta
export default function AvisosDerechos() {
    const [d, setD] = useState({ nombre: '', email: '', calidad: '', obra: '', donde: '', motivo: '', buenaFe: false });
    const pon = (x: Partial<typeof d>) => setD(v => ({ ...v, ...x }));
    const listo = d.nombre.trim() && /\S+@\S+\.\S+/.test(d.email) && d.obra.trim() && d.donde.trim() && d.motivo.trim() && d.buenaFe;
    const cuerpo = [
        'Aviso de contenido que infringe derechos (art. 16 DSA)', '',
        `Nombre: ${d.nombre}`, `Correo: ${d.email}`, `Actúo como: ${d.calidad || '—'}`, '',
        `Obra o derecho afectado: ${d.obra}`, '',
        `Dónde está (enlace exacto o descripción): ${d.donde}`, '',
        `Por qué es ilícito: ${d.motivo}`, '',
        'Declaro de buena fe que la información y las alegaciones de este aviso son exactas y completas.',
    ].join('\n');
    const enlace = `mailto:${CORREO}?subject=${encodeURIComponent('Aviso de derechos · Musikeeo')}&body=${encodeURIComponent(cuerpo)}`;

    return (
        <LegalPageLayout title="Avisos de derechos" updatedAt="2026-11-12">
            <p>
                Si crees que algo guardado o compartido en Musikeeo infringe tus derechos (por ejemplo, la letra o el
                cifrado de una canción de la que eres autor, editor o representante) o es ilícito por otro motivo,
                avísanos aquí. No hace falta tener cuenta.
            </p>

            <h2>Qué hacemos con tu aviso</h2>
            <ul>
                <li>Lo revisamos con diligencia y, si el contenido es ilícito, lo <strong>retiramos o bloqueamos</strong> en cuanto lo sepamos (art. 16 de la LSSI y art. 6 del Reglamento (UE) 2022/2065, DSA).</li>
                <li>Te confirmamos que lo hemos recibido y te decimos qué hemos decidido y por qué.</li>
                <li>Si retiramos contenido de una persona usuaria, se lo explicamos de forma motivada y puede reclamar (art. 17 DSA).</li>
                <li>Los cancioneros son privados: Musikeeo no revisa, no publica ni ofrece letras. Las guarda cada persona en su cuenta o en su dispositivo.</li>
            </ul>

            <h2>Envíanos el aviso</h2>
            <p>Rellénalo y pulsa «Preparar el correo»: se abre tu correo con todo listo para enviar a <strong>{CORREO}</strong>. También puedes escribir directamente a esa dirección.</p>
            <form className="mt-6 space-y-6" onSubmit={e => { e.preventDefault(); if (listo) window.location.href = enlace; }}>
                <Campo que="Tu nombre o el de la entidad"><input className={ENTRADA} autoComplete="name" value={d.nombre} onChange={e => pon({ nombre: e.target.value })} required /></Campo>
                <Campo que="Tu correo"><input className={ENTRADA} type="email" autoComplete="email" value={d.email} onChange={e => pon({ email: e.target.value })} required /></Campo>
                <Bloque que="Actúas como" nota="(si quieres decirlo)">
                    <div className="flex flex-wrap gap-2">{COMO.map(c => <Eleccion key={c} puesta={d.calidad === c} onClick={() => pon({ calidad: d.calidad === c ? '' : c })}>{c}</Eleccion>)}</div>
                </Bloque>
                <Campo que="Qué obra o derecho"><Texto filas={2} ejemplo="El título, el autor…" valor={d.obra} alEscribir={obra => pon({ obra })} /></Campo>
                <Campo que="Dónde está"><Texto filas={2} ejemplo="El enlace exacto o cómo encontrarlo" valor={d.donde} alEscribir={donde => pon({ donde })} /></Campo>
                <Campo que="Por qué crees que es ilícito"><Texto filas={3} valor={d.motivo} alEscribir={motivo => pon({ motivo })} /></Campo>
                <Casilla puesta={d.buenaFe} alCambiar={buenaFe => pon({ buenaFe })}>Declaro de buena fe que la información y las alegaciones de este aviso son exactas y completas.</Casilla>
                <button type="submit" disabled={!listo} className={cn(AMARILLO, 'w-full disabled:opacity-40 md:w-auto')}>Preparar el correo</button>
            </form>

            <h2>Punto de contacto</h2>
            <p>
                Para autoridades, personas usuarias y titulares de derechos: <strong>{CORREO}</strong>, en español o en inglés.
                Responsable: Víctor Torres Arana (ver <a href="/aviso-legal">Aviso legal</a>).
            </p>
        </LegalPageLayout>
    );
}
