// Los botones y las letras de toda la app, en UN sitio: si algo se ve distinto en dos pantallas, es
// que no lo ha cogido de aquí.

export const BOTON = 'pulsable inline-flex h-[52px] items-center justify-center gap-2 rounded-full px-7 text-[17px] font-semibold whitespace-nowrap';
/** La acción principal de la pantalla. Una, no dos */
export const AMARILLO = `${BOTON} bg-primary text-primary-foreground`;
export const NEGRO = `${BOTON} bg-foreground text-background`;
export const GRIS = `${BOTON} bg-fill-strong text-foreground`;
/** Lo que se puede hacer pero no es lo principal: letra subrayada, sin botón */
export const ENLACE = 'inline-flex min-h-[44px] items-center text-[16px] font-semibold text-foreground underline decoration-foreground/25 decoration-2 underline-offset-[5px] hover:decoration-foreground';

/** El nombre de la pantalla («Mercado») */
export const TITULO = 'text-[30px] font-extrabold leading-[1.08] tracking-[-0.035em] text-foreground md:text-[36px]';
/** El nombre de un bloque («Bolos cerca de ti») */
export const SECCION = 'text-[22px] font-extrabold leading-tight tracking-[-0.03em] text-foreground md:text-[26px]';

/** El campo de buscar: una pastilla gris (blanca sobre el amarillo del inicio) */
export const CAMPO = 'h-[52px] w-full rounded-full bg-fill pl-12 pr-4 text-[16px] font-medium text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-foreground/70';

export const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground';

/** Donde se escribe: gris, sin borde, y al tocarlo se rodea de negro */
export const ENTRADA = 'h-[54px] w-full min-w-0 rounded-[16px] bg-fill px-4 text-[17px] text-foreground placeholder:text-muted-foreground/75 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-foreground';
/** Un aviso de que algo falta o no ha ido bien */
export const MAL = 'text-[16px] font-semibold leading-snug text-destructive';
