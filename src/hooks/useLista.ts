import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { faltaDe } from '../config/faltas';
import { afinar, escribirAfinado, facetasDe, leerAfinado, type Afinado } from '../lib/afinar';
import { deDireccion, type Frase } from '../lib/frase';
import { componer, type DatosOferta } from '../lib/oferta';
import { useCiudad } from './useCiudad';

/** Una lista con sus filtros. Lo que se pide está en la dirección (?q=, ?cuando=, ?estilo=…): se puede
 *  mandar y «atrás» lo respeta. La ciudad es la de toda la app, salvo que la dirección diga otra */
export function useLista(que: string | undefined, datos: DatosOferta, hoy: Date, { sinCiudad }: { /** Solo la que diga la dirección */ sinCiudad?: boolean } = {}) {
    const [params, setParams] = useSearchParams(), [ciudad, setCiudad] = useCiudad();
    const falta = faltaDe(que), suya = params.get('donde');
    const f = useMemo<Frase>(() => ({ ...deDireccion(que, params), donde: suya ?? (sinCiudad ? '' : ciudad) }), [que, params, suya, ciudad, sinCiudad]);
    const af = useMemo(() => leerAfinado(params), [params]), fac = useMemo(() => facetasDe(falta, datos), [falta, datos]);
    const compon = useCallback((a: Afinado) => componer(f, afinar(datos, a, falta), hoy, a.orden !== 'encaja'), [f, datos, falta, hoy]);
    const lista = useMemo(() => compon(af), [compon, af]);

    const cambia = useCallback((x: (p: URLSearchParams) => URLSearchParams) => setParams(p => x(new URLSearchParams(p)), { replace: true, preventScrollReset: true }), [setParams]);
    const pide = useCallback((x: Partial<Pick<Frase, 'q' | 'cuando' | 'donde'>>) => {
        if (x.donde !== undefined) setCiudad(x.donde);
        cambia(p => {
            for (const k of ['q', 'cuando'] as const) if (x[k] !== undefined) { if (x[k]) p.set(k, x[k]); else p.delete(k); }
            if (x.donde !== undefined) p.delete('donde');
            return p;
        });
    }, [cambia, setCiudad]);
    const filtra = useCallback((a: Partial<Afinado>) => cambia(p => escribirAfinado({ ...leerAfinado(p), ...a }, p)), [cambia]);
    return { f, falta, af, fac, lista, contar: useCallback((a: Afinado) => compon(a).cuantos, [compon]), pide, filtra };
}
export type DeLista = ReturnType<typeof useLista>;
