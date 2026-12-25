// Cuántas veces puede llamar cada uno a lo que cuesta dinero. Va en la memoria de cada instancia de
// Vercel: frena un abuso, pero no es exacto. El tope que no se salta nadie es el límite de gasto que se
// pone en la consola de Anthropic.
export const MINUTO = 60_000, DIA = 24 * 60 * MINUTO;

const cuentas = new Map<string, { van: number; hasta: number }>();
/** Apunta una más. Si ya ha llegado al tope, los segundos que faltan para poder seguir; si no, 0 */
export function espera(quien: string, tope: number, ventana: number): number {
  const ahora = Date.now(), c = cuentas.get(quien);
  if (!c || c.hasta <= ahora) {
    if (cuentas.size > 1000) for (const [k, v] of cuentas) if (v.hasta <= ahora) cuentas.delete(k);
    cuentas.set(quien, { van: 1, hasta: ahora + ventana });
    return 0;
  }
  if (c.van >= tope) return Math.ceil((c.hasta - ahora) / 1000);
  c.van += 1;
  return 0;
}

export type Cabeceras = Record<string, string | string[] | undefined>;
export const cabecera = (c: Cabeceras | undefined, nombre: string) => { const v = c?.[nombre]; return Array.isArray(v) ? v[0] : v; };
/** Vercel escribe él mismo `x-forwarded-for`: no se puede falsear desde fuera */
export const ipDe = (c: Cabeceras | undefined) => cabecera(c, 'x-forwarded-for')?.split(',')[0]?.trim() || cabecera(c, 'x-real-ip') || 'sin-ip';
