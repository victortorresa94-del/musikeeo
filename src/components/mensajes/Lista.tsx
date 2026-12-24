import type { CSSProperties } from 'react';
import { giroDe } from '../../lib/carteles';
import { dia, enTexto } from '../../lib/portada';
import type { Turno } from '../../lib/trato';
import { cn } from '../../lib/utils';
import type { ChatPreview } from '../../services/chatService';
import type { Conocido } from '../../hooks/useMensajes';
import { Avatar } from '../ui/Avatar';

export interface FilaChat { chat: ChatPreview; otro: string; quien?: Conocido; turno: Turno; sinLeer: boolean }
const TITULOS: Record<Turno, string> = { toca: 'Te toca contestar', hablando: 'Hablando', hecho: 'Trato hecho' };

/** «14:05» si es de hoy, «ayer», «lun» o «12 sep» */
function haceNada(ts: number, hoy: Date): string {
    const d = new Date(ts), n = Math.round((dia(enTexto(hoy)).getTime() - dia(enTexto(d)).getTime()) / 86_400_000);
    if (n <= 0) return d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    return n === 1 ? 'ayer' : d.toLocaleDateString('es-ES', n < 7 ? { weekday: 'short' } : { day: 'numeric', month: 'short' });
}

/** Con quién hablas, por a quién le toca: primero, a quién le debes una respuesta */
export function Lista({ filas, abierta, yo, hoy, alAbrir }: { filas: FilaChat[]; abierta?: string; yo: string; hoy: Date; alAbrir: (id: string) => void }) {
    return (['toca', 'hablando', 'hecho'] as const).map(t => {
        const suyas = filas.filter(f => f.turno === t);
        if (!suyas.length) return null;
        return (
            <section key={t} aria-label={TITULOS[t]} className="mt-7 first:mt-5">
                {(t !== 'hablando' || suyas.length < filas.length) && <h2 className="mb-1 font-mano text-[25px] font-normal leading-none text-foreground">{TITULOS[t]}</h2>}
                <ul className="-mx-3 grid gap-0.5">
                    {suyas.map(({ chat, otro, quien, sinLeer }) => {
                        const u = chat.lastMessage, dice = u ? `${u.senderId === yo ? 'Tú: ' : ''}${u.text}` : 'Aún no os habéis dicho nada';
                        return (
                            <li key={chat.id} className="relative isolate">
                                <button type="button" onClick={() => alAbrir(chat.id)} aria-current={chat.id === abierta || undefined} className="fila-chat">
                                    <span aria-hidden className="foto-chica" style={{ '--giro': `${giroDe(otro, 4)}deg` } as CSSProperties}>
                                        <Avatar src={quien?.foto} name={quien?.nombre ?? '·'} className="cara" />
                                        {sinLeer && <span className="absolute -right-1.5 -top-1.5 h-4 w-4 rounded-full bg-destructive ring-[3px] ring-background" />}
                                    </span>
                                    <span className="min-w-0">
                                        <span className="flex items-baseline justify-between gap-2">
                                            <span className={cn('truncate text-[17px] leading-tight text-foreground', sinLeer ? 'font-bold' : 'font-semibold')}>{quien?.nombre ?? '\u00a0'}</span>
                                            <span className="shrink-0 text-[13px] text-muted-foreground">{haceNada(u?.timestamp ?? chat.updatedAt, hoy)}</span>
                                        </span>
                                        {chat.sobre && <span className="block truncate text-[15px] leading-snug text-muted-foreground">{chat.sobre.titulo}</span>}
                                        <span className={cn('block truncate text-[15px] leading-snug', sinLeer ? 'font-semibold text-foreground' : 'text-foreground/70')}>{dice}</span>
                                        {sinLeer && <span className="sr-only">Sin leer</span>}
                                    </span>
                                </button>
                            </li>
                        );
                    })}
                </ul>
            </section>
        );
    });
}
