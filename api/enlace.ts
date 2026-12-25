// Vercel Serverless Function — la tarjeta que sale al pasar un enlace de la app (WhatsApp, Telegram…)
// GET /api/enlace?que=artist&id=rumba-sur → una página pequeña con el nombre, una línea y la foto.
//
// Quien hace esas tarjetas lee la página sin correr su código, así que de la app solo vería «Musikeeo».
// vercel.json los manda aquí por su user-agent; a las personas les sigue llegando la app. Lee Firestore
// sin sesión: solo lo que las reglas dejan ver a cualquiera. No se guarda en la caché de Vercel (la
// dirección es la misma que la de la app).

import { buscarPublico, docPublico } from './_firestore.js';
import { DE_GRUPO, LA_APP, deAnuncio, deArtista, deBolo, dePerfil, deTecnico, pagina, type Vista } from '../src/lib/enlace.js';

export const config = { maxDuration: 10 };

const DOMINIO = 'https://musikeeo.com';

async function deQuien(uid: string): Promise<Vista | null> {
  const [artista, tecnico, perfil] = await Promise.all([buscarPublico('artists', 'userId', uid), buscarPublico('providers', 'userId', uid), docPublico('publicProfiles', uid)]);
  return deArtista(artista) ?? deTecnico(tecnico, perfil) ?? dePerfil(perfil);
}

const BUSCA: Record<string, (id: string) => Promise<Vista | null>> = {
  artist: async slug => deArtista(await buscarPublico('artists', 'slug', slug)),
  profile: deQuien,
  eventos: async id => deBolo(await docPublico('events', id)),
  market: async id => deAnuncio(await docPublico('listings', id)),
  grupo: async () => DE_GRUPO.grupo,
  bolo: async () => DE_GRUPO.bolo,
};

interface Peticion { query?: Record<string, string | string[] | undefined> }
interface Respuesta { status(code: number): Respuesta; send(body: string): unknown; setHeader(name: string, value: string): unknown }
const uno = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v) ?? '';

export default async function handler(req: Peticion, res: Respuesta) {
  const que = uno(req.query?.que), id = uno(req.query?.id), busca = Object.hasOwn(BUSCA, que) ? BUSCA[que] : null;
  const vale = !!busca && id.length <= 200 && !id.includes('/');
  let vista: Vista | null = null;
  try {
    if (vale && (id || que === 'grupo')) vista = await busca(id);
  } catch (e) {
    console.error('enlace:', que, e instanceof Error ? e.name : 'desconocido');
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'private, max-age=300');
  return res.status(200).send(pagina(vista ?? LA_APP, vale ? `/${que}${id ? `/${encodeURIComponent(id)}` : ''}` : '/', DOMINIO));
}
