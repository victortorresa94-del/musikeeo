import { Link } from 'react-router-dom';

/** Lo legal, al final de las pantallas públicas */
export function PieLegal({ className = '' }: { className?: string }) {
    const enlace = 'inline-flex min-h-[44px] items-center hover:text-foreground hover:underline underline-offset-4 lg:min-h-[28px]';
    return (
        <footer className={`flex flex-wrap items-center gap-x-5 text-[14px] text-muted-foreground ${className}`}>
            <a href="/" className={enlace}>Qué es Musikeeo</a>
            <Link to="/privacidad" className={enlace}>Privacidad</Link>
            <Link to="/terminos" className={enlace}>Condiciones</Link>
            <Link to="/cookies" className={enlace}>Cookies</Link>
            <Link to="/aviso-legal" className={enlace}>Aviso legal</Link>
        </footer>
    );
}
