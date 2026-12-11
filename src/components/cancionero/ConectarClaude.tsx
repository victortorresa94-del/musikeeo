import { useState } from 'react';
import { toast } from 'sonner';
import { Copy, Plug } from 'lucide-react';
import { BotonHoja, Hoja } from './Hoja';
import { auth } from '../../lib/firebase';

// Conectar Claude con tu cancionero (11-dic-2026, Víctor: «necesito poder conectarte a musikeeo…
// para que me metas bien los acordes»). La dirección lleva tu clave de sesión: Claude entra con
// ella en /api/mcp y lee o cambia tus canciones y repertorios con tus mismos permisos
export function ConectarClaude() {
    const [abierta, setAbierta] = useState(false);
    const [direccion, setDireccion] = useState('');
    const usuario = auth.currentUser;
    if (!usuario) return null;

    const abrir = () => {
        setDireccion(`${window.location.origin}/api/mcp?clave=${encodeURIComponent(auth.currentUser?.refreshToken ?? '')}`);
        setAbierta(true);
    };
    const copiar = async () => {
        try { await navigator.clipboard.writeText(direccion); toast.success('Dirección copiada'); }
        catch { toast('No se ha podido copiar: mantén pulsado el cuadro y copia a mano'); }
    };

    return (
        <>
            <button type="button" onClick={abrir} className="w-full h-12 px-4 rounded-2xl bg-fill flex items-center gap-2.5 text-[15px] text-foreground active:bg-fill-strong">
                <Plug className="h-[18px] w-[18px]" /> Conectar con Claude
            </button>
            <Hoja abierta={abierta} onCerrar={() => setAbierta(false)} titulo="Conectar con Claude" encima derecha={<BotonHoja fuerte onClick={() => setAbierta(false)}>Listo</BotonHoja>}>
                <div className="px-4 pb-5 space-y-3 text-[15px] text-foreground">
                    <p>Así Claude puede leer y cambiar tus canciones y repertorios: corregir acordes, rellenar fichas, ordenar un set.</p>
                    <ol className="space-y-1.5 list-decimal pl-5">
                        <li>Copia esta dirección.</li>
                        <li>En claude.ai: Personalizar → Conectores → Añadir → «Añadir conector personalizado».</li>
                        <li>Nombre «Musikeeo», pega la dirección y pulsa Añadir.</li>
                    </ol>
                    <textarea readOnly value={direccion} rows={3} onFocus={e => e.currentTarget.select()} aria-label="Dirección del conector"
                        className="w-full rounded-2xl bg-fill px-4 py-3 text-[13px] font-mono text-muted-foreground break-all resize-none focus:outline-none" />
                    <button type="button" onClick={copiar} className="pulsable w-full h-[52px] rounded-[14px] bg-primary text-primary-foreground font-semibold text-[15px] flex items-center justify-center gap-2">
                        <Copy className="h-[18px] w-[18px]" /> Copiar dirección
                    </button>
                    <p className="rounded-2xl bg-pastel-melocoton px-4 py-3 text-[14px] text-pastel-melocoton-ink">
                        Quien tenga esta dirección entra en tu cancionero: no la compartas. Para cortarla, cambia la contraseña de Musikeeo.
                    </p>
                </div>
            </Hoja>
        </>
    );
}
