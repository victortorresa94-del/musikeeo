import { useState } from 'react';

/** Una palabra que cambia sin que baile la frase: la vieja sale por arriba y la nueva entra por abajo */
export function Rodillo({ texto, className = '' }: { texto: string; className?: string }) {
    const [par, setPar] = useState<{ ahora: string; antes: string | null }>({ ahora: texto, antes: null });
    if (par.ahora !== texto) setPar({ ahora: texto, antes: par.ahora });
    return (
        <span className={`rodillo ${className}`}>
            {par.antes && <span key={`sale-${par.antes}`} className="rodillo-sale">{par.antes}</span>}
            <span key={par.ahora} className={par.antes ? 'rodillo-entra' : undefined}>{par.ahora}</span>
        </span>
    );
}
