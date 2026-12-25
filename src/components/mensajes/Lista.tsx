import { dia, enTexto } from '../../lib/dias';
import type { Turno } from '../../lib/trato';
import { cn } from '../../lib/utils';
import type { ChatPreview } from '../../services/chatService';
import type { Conocido } from '../../hooks/useMensajes';
import { Avatar } from '../ui/Avatar';

export interface FilaChat { chat: ChatPreview; otro: string; quien?: Conocido; turno: Turno; sinLeer: boolean }

/** «14:05» si es de hoy, «ayer», «lun» o «12 sep» */
function haceNada(ts: number, hoy: Date): string {
    const d = new Date(ts), n = Math.round((dia(enTexto(hoy)).getTime() - dia(enTexto(d)).getTime()) / 86_400_000);
    if (n <= 0) return d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    return n === 1 ? 'ayer' : d.toLocaleDateString('es-ES', n < 7 ? { weekday: 'short' } : { day: 'numeric', month: 'short' });
}

/** Tus conversaciones, de la más reciente a la más antigua */
export const Lista = ({ filas, abierta, yo, hoy, alAbrir }: { filas: FilaChat[]; abierta?: string; yo: string; hoy: Date; alAbrir: (id: string) => void }) => (
    <ul className="-mx-2 md:mx-0">
        {filas.map(({ chat, quien, turno, sinLeer }) => {
            const u = chat.lastMessage, dice = u ? `${u.senderId === yo ? 'Tú: ' : ''}${u.text}` : 'Aún no os habéis dicho nada', puesta = chat.id === abierta;
            return (
                <li key={chat.id}>
                    <button type="button" onClick={() => alAbrir(chat.id)} aria-current={puesta || undefined}
                        className={cn('flex w-full items-center gap-3.5 rounded-[18px] px-2 py-2.5 text-left focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground md:px-3 md:py-3', puesta ? 'bg-fill' : 'hover:bg-fill/60 active:bg-fill')}>
                        <Avatar src={quien?.foto} name={quien?.nombre ?? '·'} className="h-14 w-14 shrink-0 text-[21px]" />
                        <span className="min-w-0 flex-1">
                            <span className="flex items-baseline justify-between gap-3">
                                <span className={cn('truncate text-[17px] leading-tight tracking-[-0.01em] text-foreground', sinLeer ? 'font-bold' : 'font-semibold')}>{quien?.nombre ?? '\u00a0'}</span>
                                <span className={cn('shrink-0 text-[14px]', sinLeer ? 'font-semibold text-foreground' : 'text-muted-foreground')}>{haceNada(u?.timestamp ?? chat.updatedAt, hoy)}</span>
                            </span>
                            <span className="mt-0.5 flex items-center gap-2.5">
                                <span className={cn('min-w-0 flex-1 truncate text-[16px] leading-snug', sinLeer ? 'font-semibold text-foreground' : 'text-muted-foreground')}>{dice}</span>
                                {sinLeer && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-destructive"><span className="sr-only">Sin leer</span></span>}
                            </span>
                            {(chat.sobre || turno === 'hecho') && (
                                <span className="mt-1 flex items-center gap-2 text-[14px] leading-snug text-muted-foreground">
                                    {turno === 'hecho' && <span className="shrink-0 rounded-full bg-pastel-menta px-2 py-px text-[13px] font-semibold text-pastel-menta-ink">Trato hecho</span>}
                                    {chat.sobre && <span className="truncate">{chat.sobre.titulo}</span>}
                                </span>
                            )}
                        </span>
                    </button>
                </li>
            );
        })}
    </ul>
);

/** Mientras llegan */
export const ListaEnBlanco = () => (
    <div aria-label="Cargando" className="animate-pulse md:px-3">
        {['w-1/2', 'w-1/3', 'w-2/5'].map(w => (
            <div key={w} className="flex items-center gap-3.5 py-2.5">
                <span className="h-14 w-14 shrink-0 rounded-full bg-fill-strong" />
                <span className="flex-1"><span className={cn('block h-4 rounded-full bg-fill-strong', w)} /><span className="mt-2.5 block h-3.5 w-4/5 rounded-full bg-fill" /></span>
            </div>
        ))}
    </div>
);
