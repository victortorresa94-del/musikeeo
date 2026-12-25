// Claude (Anthropic), con su SDK. Contesta por Rodrigo (/api/chat) y redacta la ficha con lo que dice
// una web (/api/leer-perfil). Vercel no publica como ruta los archivos de /api que empiezan por «_».
//
// La clave, ANTHROPIC_API_KEY, solo vive en Vercel. Con CLAUDE_MODELO se cambia de modelo sin tocar
// código: claude-haiku-5-5 cuesta cuarenta veces menos que claude-opus-5-6.
import Anthropic from '@anthropic-ai/sdk';

const MODELO = process.env.CLAUDE_MODELO || 'claude-opus-5-6';

/** Sin lo que se cuela al pegarla en Vercel: espacios, comillas y «Bearer» */
const clave = () => (process.env.ANTHROPIC_API_KEY || '').trim().replace(/^["']|["']$/g, '').replace(/^Bearer\s+/i, '').trim();
export const hayClaude = () => !!clave();

export interface Pregunta {
  /** Lo que no cambia de una pregunta a la siguiente. Anthropic lo recuerda cinco minutos y releerlo cuesta veinte veces menos */
  encargo: string;
  /** Empieza y acaba la persona */
  mensajes: { role: 'user' | 'assistant'; content: string }[];
  /** Lo más que puede escribir, contando lo que piensa antes */
  tope: number;
  /** Lo que se le espera, en milisegundos y en total */
  espera: number;
}

/** Una clave de toda la cuenta de Anthropic tiene que decir en qué espacio trabaja: el que se llame
 *  Musikeeo (ahí se le puede poner su tope de gasto) y, si no hay, el de por defecto. Una clave de un
 *  solo espacio no puede preguntarlo, ni le hace falta */
async function abrir(): Promise<Anthropic> {
  const c = new Anthropic({ apiKey: clave(), maxRetries: 1 });
  try {
    const { data } = await c.beta.organization.workspaces.list({ include_default: true, limit: 100 }, { timeout: 4000, maxRetries: 0 });
    const suyo = data.find(w => /musikeeo/i.test(w.name)) ?? data.find(w => /^default/i.test(w.name)) ?? data[0];
    if (!suyo) return c;
    console.log('Claude trabaja en el espacio', suyo.name);
    return c.withOptions({ defaultHeaders: { 'anthropic-workspace-id': suyo.id } });
  } catch (e) {
    console.log('Claude: la clave no deja ver los espacios de la cuenta', e instanceof Anthropic.APIError ? `${e.status} ${e.type}` : e);
    return c;
  }
}
let abierto: Promise<Anthropic> | undefined;

/** Lo que contesta. Si no puede (sin saldo, caído, tarda demasiado), lanza el error */
export async function preguntarAClaude(p: Pregunta): Promise<{ texto: string; seNiega: boolean }> {
  try {
    return await preguntar(await (abierto ??= abrir()), p);
  } catch (e) {
    // La siguiente empieza de cero, por si lo que falló fue saber el espacio
    abierto = undefined;
    throw e;
  }
}
async function preguntar(cliente: Anthropic, { encargo, mensajes, tope, espera }: Pregunta) {
  const empieza = Date.now();
  const r = await cliente.beta.messages.create({
    model: MODELO,
    max_tokens: tope,
    system: [{ type: 'text', text: encargo, cache_control: { type: 'ephemeral' } }],
    messages: mensajes,
    // Son respuestas cortas y sencillas: que piense lo justo
    output_config: { effort: 'low' },
    // Si se niega por precaución, en la misma llamada lo intenta otro modelo de Anthropic
    fallbacks: 'default',
    betas: ['server-side-fallback-2026-07-01'],
  }, { signal: AbortSignal.timeout(espera) });
  // Lo que gasta cada una, para echar cuentas. Nunca lo que se ha dicho
  const { input_tokens: entra, cache_creation_input_tokens: guarda, cache_read_input_tokens: relee, output_tokens: sale } = r.usage;
  console.log('Claude', JSON.stringify({ modelo: r.model, para: r.stop_reason, ms: Date.now() - empieza, entra, guarda, relee, sale }));
  return { texto: r.content.map(b => (b.type === 'text' ? b.text : '')).join('').trim(), seNiega: r.stop_reason === 'refusal' };
}

/** Al registro de Vercel, por qué no ha contestado. A quien pregunta no se le enseña nunca: lleva datos de la cuenta */
export function apuntarFallo(quien: string, e: unknown) {
  if (e instanceof Anthropic.APIError) console.error(`${quien}: Claude no contesta`, e.status ?? e.name, e.type ?? '', e.apiMessage ?? e.message, e.requestID ?? '');
  else console.error(`${quien}: error`, e);
}
