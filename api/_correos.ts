// Cómo se ven los correos de los avisos y lo que dicen. Texto de verdad, sin imágenes que carguen el
// mensaje: con las fotos bloqueadas se lee igual. Tablas y estilos dentro de cada etiqueta porque Outlook
// y Gmail no entienden otra cosa. Para verlos: npm test correos, que los deja en /tmp/musikeeo-correos

import type { Correo } from './_avisos.js';

const WEB = 'https://www.musikeeo.com';
const LETRA = "-apple-system,BlinkMacSystemFont,'SF Pro Text','Segoe UI',Roboto,Helvetica,Arial,sans-serif";
export const limpio = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Lo que ha escrito otro: en una línea por párrafo y sin enlaces, que en un correo se pulsan sin mirar */
export const sinEnlaces = (t: string) => t.replace(/\b(?:https?:\/\/|www\.)\S+/gi, '[enlace]').trim();

export interface Contenido {
    asunto: string;
    /** Lo que se lee en la lista de correos, al lado del asunto */
    previo: string;
    titulo: string;
    /** Quién es: su foto, su nombre y una línea */
    quien?: { nombre: string; foto?: string; linea?: string };
    /** Lo que ha dicho, un globo por mensaje */
    dice?: string[];
    /** «Cuándo: sábado 14 de febrero» */
    filas?: [string, string][];
    parrafo?: string;
    boton: { texto: string; a: string };
    /** Por qué le llega */
    motivo: string;
    baja: string;
}

const globo = (t: string) => `<tr><td style="padding:0 0 8px"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td class="globo" style="background:#F2F2F7;border-radius:18px;padding:12px 16px;font:400 17px/1.45 ${LETRA};color:#111111;word-break:break-word">${limpio(t).replace(/\n+/g, '<br>')}</td></tr></table></td></tr>`;
const fila = ([que, valor]: [string, string]) => `<tr><td class="suave raya" style="padding:11px 16px 11px 0;font:400 16px/1.4 ${LETRA};color:#6B6B70;border-top:1px solid #E8E8ED;vertical-align:top;white-space:nowrap">${limpio(que)}</td><td class="tinta raya" style="padding:11px 0;font:600 16px/1.4 ${LETRA};color:#111111;border-top:1px solid #E8E8ED;width:100%">${limpio(valor)}</td></tr>`;
/** Sin foto, su inicial en un círculo, como en la app */
const cara = (nombre: string, foto?: string) => foto
    ? `<img src="${limpio(foto)}" width="48" height="48" alt="" style="display:block;width:48px;height:48px;border-radius:24px;object-fit:cover;background:#F2F2F7">`
    : `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td class="globo" width="48" height="48" align="center" valign="middle" style="width:48px;height:48px;border-radius:24px;background:#F2F2F7;font:700 20px/48px ${LETRA};color:#111111">${limpio((nombre.trim()[0] ?? 'M').toUpperCase())}</td></tr></table>`;

export function correo(c: Contenido): Correo {
    const html = `<!DOCTYPE html>
<html lang="es" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${limpio(c.asunto)}</title>
<style>
  @media (max-width:520px) { .hoja { padding:26px 20px 28px !important } .titulo { font-size:26px !important } }
  @media (prefers-color-scheme:dark) {
    .fondo { background:#000000 !important } .hoja { background:#1C1C1E !important } .globo { background:#2C2C2E !important; color:#FFFFFF !important }
    .tinta { color:#FFFFFF !important } .suave { color:#A1A1A8 !important } .raya { border-color:#38383A !important }
  }
</style>
</head>
<body class="fondo" style="margin:0;padding:0;background:#F5F5F7">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${limpio(c.previo)}${'&#847;&zwnj;&nbsp;'.repeat(60)}</div>
<table role="presentation" class="fondo" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#F5F5F7"><tr><td align="center" style="padding:24px 12px 36px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px">
<tr><td style="padding:0 4px 18px"><a href="${WEB}" style="text-decoration:none"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td><img src="${WEB}/icons/musikeeo-192.png" width="36" height="36" alt="" style="display:block;border:0"></td><td class="tinta" style="padding-left:10px;font:800 20px/36px ${LETRA};letter-spacing:-0.02em;color:#111111">Musikeeo</td></tr></table></a></td></tr>
<tr><td class="hoja" style="background:#FFFFFF;border-radius:24px;padding:32px 32px 34px">
<h1 class="titulo tinta" style="margin:0 0 20px;font:800 28px/1.2 ${LETRA};letter-spacing:-0.02em;color:#111111">${limpio(c.titulo)}</h1>
${c.quien ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px"><tr><td>${cara(c.quien.nombre, c.quien.foto)}</td><td style="padding-left:12px"><div class="tinta" style="font:700 17px/1.3 ${LETRA};color:#111111">${limpio(c.quien.nombre)}</div>${c.quien.linea ? `<div class="suave" style="font:400 15px/1.35 ${LETRA};color:#6B6B70">${limpio(c.quien.linea)}</div>` : ''}</td></tr></table>` : ''}
${c.dice?.length ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0">${c.dice.map(globo).join('')}</table>` : ''}
${c.parrafo ? `<p class="tinta" style="margin:0 0 8px;font:400 17px/1.5 ${LETRA};color:#111111">${limpio(c.parrafo)}</p>` : ''}
${c.filas?.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:12px 0 0">${c.filas.map(fila).join('')}</table>` : ''}
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 0"><tr><td style="background:#FFD60A;border-radius:26px"><a href="${limpio(c.boton.a)}" style="display:inline-block;padding:0 28px;font:700 17px/52px ${LETRA};color:#111111;text-decoration:none">${limpio(c.boton.texto)}</a></td></tr></table>
</td></tr>
<tr><td class="suave" style="padding:20px 8px 0;font:400 14px/1.5 ${LETRA};color:#6B6B70">${limpio(c.motivo)} <a href="${limpio(c.baja)}" class="suave" style="color:#6B6B70;text-decoration:underline">No quiero estos correos</a>.</td></tr>
</table>
</td></tr></table>
</body>
</html>`;
    const texto = [
        c.titulo, '',
        ...(c.quien && !c.titulo.includes(c.quien.nombre) ? [c.quien.nombre] : []), ...(c.dice ?? []).map(t => `«${t}»`), ...(c.parrafo ? [c.parrafo] : []),
        ...(c.filas?.length ? ['', ...c.filas.map(([q, v]) => `${q}: ${v}`)] : []),
        '', `${c.boton.texto}: ${c.boton.a}`, '', '--', c.motivo, `No quiero estos correos: ${c.baja}`,
    ].join('\n');
    return { asunto: c.asunto, html, texto };
}

/** Una página nuestra pequeña, para cuando se llega desde un correo: darse de baja */
export const paginaSuelta = (titulo: string, dentro: string) => `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><meta name="color-scheme" content="light dark"><title>${limpio(titulo)} · Musikeeo</title>
<style>
  body { margin:0; min-height:100dvh; display:grid; place-items:center; background:#fff; color:#111; font:400 18px/1.5 ${LETRA} }
  main { max-width:420px; padding:32px 24px; text-align:center } h1 { margin:22px 0 10px; font-size:30px; line-height:1.15; letter-spacing:-.02em; font-weight:800 } p { margin:0 0 26px; color:#6B6B70 }
  button, .boton { display:inline-block; border:0; border-radius:26px; padding:0 28px; background:#FFD60A; color:#111; font:700 17px/52px ${LETRA}; text-decoration:none; cursor:pointer }
  @media (prefers-color-scheme:dark) { body { background:#0A0A0A; color:#fff } p { color:#A1A1A8 } }
</style></head><body><main><img src="/icons/musikeeo-192.png" width="72" height="72" alt="Musikeeo"><h1>${limpio(titulo)}</h1>${dentro}</main></body></html>`;
