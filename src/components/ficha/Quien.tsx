import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Avatar } from '../ui/Avatar';

/** De quién es: su cara, su nombre y a su ficha */
export const Quien = ({ a, foto, nombre, linea, className }: { a: string; foto?: string | null; nombre: string; linea?: string; className?: string }) => (
    <Link to={a} className={cn('flex min-h-[72px] items-center gap-3.5 rounded-[20px] bg-fill p-3.5 active:opacity-80', className)}>
        <Avatar src={foto} name={nombre} className="h-[52px] w-[52px] shrink-0 text-[20px]" />
        <span className="min-w-0 flex-1"><span className="block truncate text-[17px] font-bold tracking-[-0.01em] text-foreground">{nombre}</span>{linea && <span className="mt-0.5 block truncate text-[15px] text-muted-foreground">{linea}</span>}</span>
        <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-muted-foreground" />
    </Link>
);
