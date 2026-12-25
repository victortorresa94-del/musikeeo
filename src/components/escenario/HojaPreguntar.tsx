import { useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import type { Candidato } from '../../lib/escenario';
import { chatService } from '../../services/chatService';
import type { Sobre } from '../../types';
import { BotonHoja, Hoja } from '../cancionero/Hoja';
import { Avatar } from '../ui/Avatar';

type Quien = Pick<Candidato, 'uid' | 'nombre' | 'foto'>;
const enLista = (xs: string[]) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`;

/** Lo que se les va a decir, para retocarlo antes de enviarlo. A cada uno le llega en su propia
 *  conversación: nadie ve que has preguntado a otros */
export function HojaPreguntar({ gente, texto, pista, sobre, titulo = 'Preguntar', arriba, lleva, onCerrar, alPreguntar }: { gente: Quien[] | null; /** Mientras no se retoque, sigue a lo que se elija */ texto: string; titulo?: string; /** Lo que se elige antes de escribir: qué y para cuándo */ arriba?: ReactNode; /** Lo elegido que no está en la dirección: si hay que entrar, vuelve con ello */ lleva?: Record<string, string>; /** Un ejemplo, si se empieza en blanco */ pista?: string; /** De qué se pregunta: queda arriba en la conversación y rellena el trato */ sobre?: Sobre; onCerrar: () => void; alPreguntar: (uids: string[]) => void }) {
    return (
        <Hoja abierta={!!gente} onCerrar={onCerrar} titulo={titulo} izquierda={<BotonHoja onClick={onCerrar}>Cancelar</BotonHoja>}>
            {gente && <Escribir gente={gente} texto={texto} pista={pista} sobre={sobre} arriba={arriba} lleva={lleva} alPreguntar={alPreguntar} />}
        </Hoja>
    );
}

function Escribir({ gente, texto, pista, sobre, arriba, lleva, alPreguntar }: { gente: Quien[]; texto: string; pista?: string; sobre?: Sobre; arriba?: ReactNode; lleva?: Record<string, string>; alPreguntar: (uids: string[]) => void }) {
    const navigate = useNavigate();
    const { pathname, search } = useLocation();
    const { user } = useAuth();
    // Sin cuenta: lo escrito espera aquí mientras se entra
    const borrador = `musikeeo-pregunta:${pathname}`;
    const [suyo, setMensaje] = useState<string | null>(() => { try { return sessionStorage.getItem(borrador); } catch { return null; } }), mensaje = suyo ?? texto;
    const [enviando, setEnviando] = useState(false);
    const nombres = enLista(gente.map(c => c.nombre));

    const enviar = async () => {
        try { if (user) sessionStorage.removeItem(borrador); else sessionStorage.setItem(borrador, mensaje); } catch { /* sin almacenamiento */ }
        if (!user) { const p = new URLSearchParams(search); p.set('preguntar', '1'); for (const [k, v] of Object.entries(lleva ?? {})) if (v) p.set(k, v); navigate('/login', { state: { from: `${pathname}?${p}` } }); return; }
        setEnviando(true);
        const van = await Promise.all(gente.map(async c => {
            try {
                await chatService.preguntar(user.uid, c.uid, mensaje.trim(), sobre);
                return c.uid;
            } catch (e) { console.error('No se ha podido preguntar:', e); return ''; }
        }));
        setEnviando(false);
        const bien = van.filter(Boolean);
        if (bien.length < gente.length) toast.error(bien.length ? `No le ha llegado a ${enLista(gente.filter(c => !bien.includes(c.uid)).map(c => c.nombre))}. Prueba otra vez.` : 'No se ha podido enviar. Prueba otra vez.');
        if (bien.length) alPreguntar(bien);
    };
    return (
        <div className="px-5 pb-5 pt-2">
            <div className="flex items-center gap-3">
                <span className="flex shrink-0 -space-x-3">{gente.map(c => <Avatar key={c.uid} src={c.foto} name={c.nombre} className="h-12 w-12 text-[18px] ring-2 ring-sheet" />)}</span>
                <p className="min-w-0 text-[16px] font-semibold leading-snug text-foreground text-balance">{nombres}</p>
            </div>
            {arriba}
            <label className="mt-4 block">
                <span className="sr-only">Mensaje</span>
                <textarea value={mensaje} onChange={e => setMensaje(e.target.value.slice(0, 900))} rows={arriba ? 5 : 6} placeholder={pista}
                    className="w-full resize-none rounded-[18px] bg-fill p-4 text-[17px] leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-foreground/15" />
            </label>
            {gente.length > 1 && <p className="mt-2 text-[15px] text-muted-foreground">A cada uno le llega por separado.</p>}
            <button type="button" onClick={enviar} disabled={enviando || !mensaje.trim()} aria-busy={enviando}
                className="pulsable mt-4 flex h-[52px] w-full items-center justify-center rounded-full bg-primary text-[17px] font-semibold text-primary-foreground disabled:opacity-60">
                {enviando ? <Loader2 className="h-5 w-5 animate-spin" aria-label="Enviando" /> : user ? 'Enviar' : 'Entrar y enviar'}
            </button>
        </div>
    );
}
