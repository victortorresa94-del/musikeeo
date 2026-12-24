import { Link } from 'react-router-dom';

/** El logo y el nombre, arriba a la izquierda en toda la app */
export const Marca = ({ a }: { a: string }) => (
    <Link to={a} aria-label="Musikeeo, inicio" className="pulsable shrink-0 flex items-center gap-2 md:gap-2.5">
        <img src="/logo-musikeeo.png?v=6" alt="" width={40} height={40} className="h-8 w-8 md:h-10 md:w-10 rounded-[9px] md:rounded-[11px]" />
        <span className="md:hidden lg:block text-[19px] md:text-[21px] font-bold tracking-[-0.03em]">Musikeeo</span>
    </Link>
);
