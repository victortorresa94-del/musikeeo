# Los avisos: correo, notificaciones y la lista

> Hecho el 26 de diciembre de 2026. Víctor, al preguntarle si quería avisos por correo (*«hoy, si alguien pide a Cataleya, no te enteras hasta que abres la app»*): ***«Sí, claro, y notificaciones»***. En musikeeo.com desde ese día a las 20:55, con su *«Sí, súbelos»*.

## Qué avisa y qué no

| Qué pasa | Suena | Correo | En «Avisos» | Al tocarlo |
|---|---|---|---|---|
| Te escriben, te piden o te proponen un trato | Sí | Sí | No: ya está en Mensajes | La conversación |
| Te dicen que sí o que no a un trato | Sí | Sí | No: ya está en Mensajes | La conversación |
| Se apuntan a tu bolo | Sí | Sí | Sí | El bolo, a la altura de quien se ha apuntado |
| Te aceptan en un bolo | Sí | Sí | Sí | El bolo |
| No te aceptan | Sí | No | Sí | El bolo |
| Comentan tu foto o tu vídeo | Sí | No | Sí | La foto, con los comentarios abiertos |
| Un me gusta | No | No | No | |

Mejor uno al día que importe que cinco que molesten:

- **No llega lo que ya estás viendo.** Se espera 2,5 s antes de sonar: si tienes la conversación abierta, nada.
- **El correo es el último recurso.** Sale si no has abierto la app: 4 minutos después de sonar, o 1 si no tienes ningún aparato encendido.
- **Dejarse la app abierta no es verla.** Con ella delante sale un cartel, pero el correo solo se para si tocas algo: en el ordenador de casa puede que no haya nadie.
- **Uno por conversación o por bolo** hasta que abras la app o pase un día. Si te escriben tres mensajes, van los tres en el mismo.
- **Topes:** 10 correos al día por persona, y 40 al día provocados por una misma persona.
- **Tocando no suena:** en Tocar, «En directo» y el escenario de una canción, ese móvil se calla. El correo sí sale.
- **Se pregunta en su momento:** «¿Te avisamos cuando conteste?», justo después de pedir, publicar o apuntarse. Nunca al abrir la app, y si dice que no, no se le pregunta en dos semanas.
- **Un correo sin confirmar** (se apuntó con esa dirección pero nadie ha dicho que sea suya) solo dice «Tienes algo nuevo en Musikeeo», sin nombres. Al abrirlo con su cuenta queda confirmada.
- **Los teléfonos y las redes** van tapados hasta que hay trato, igual que en la app, y los enlaces que escriba otro no se pueden pulsar desde el correo.

Cada cosa se enciende y se apaga en Ajustes. Cada correo lleva su «No quiero estos correos», que funciona sin entrar.

**Quien no haya abierto la app desde que existe esto no recibe nada:** su ficha se hace la primera vez que entra. Las cuentas de muestra no entran nunca, así que no reciben.

## Cómo va por dentro

1. La app escribe el mensaje en Firestore y, cuando ha llegado, llama a `POST /api/avisar` con la sesión de quien escribe. Solo dice dónde mirar (`{ que, chat, mensaje }`): el servidor lo lee él, con las reglas de siempre, y comprueba que es suyo y de ahora.
2. Sin cobertura, lo que hay que avisar se apunta en el móvil y se avisa cuando el mensaje sale, aunque se haya cerrado la app.
3. El servidor contesta al momento y sigue por detrás (`waitUntil`): mira si ya lo ha leído, suena, espera y escribe.

**Dónde se guarda.** Aquí no hay llave de administrador de Firebase. El servidor tiene una cuenta normal, la suya, y en ella una ficha por persona: su correo, sus aparatos, sus ajustes y sus últimos 40 avisos. Van en `chats/avisos-…` porque las reglas de esa colección ya dejan justo eso (solo lo lee quien participa, y ahí solo participa él): no hizo falta desplegar reglas nuevas. Todo sale de un solo secreto, `AVISOS_SECRETO`.

| Fichero | Qué hace |
|---|---|
| `api/avisar.ts` | «Acabo de escribirle»: cuándo suena y cuándo sale el correo |
| `api/avisos.ts` | Lo de cada uno: aparatos, ajustes, lo visto, darse de baja |
| `api/_novedades.ts` | Qué ha pasado, contado para quien lo recibe, y a dónde lleva |
| `api/_avisos.ts` | La ficha, las notificaciones y los remitentes |
| `api/_correos.ts` | Cómo se ven los correos |
| `src/services/avisosService.ts`, `src/lib/avisos.ts` | Lo mismo, del lado de la app |
| `src/components/avisos/*` | La lista, los ajustes, la pregunta y lo que está en marcha con la app abierta |
| `public/service-worker.js` (al final) | Enseñar la notificación y abrir lo suyo al tocarla |

## En qué aparatos suena

- **Android y ordenador:** en Chrome, Edge y Firefox, también sin instalar. En un Mac, también en Safari.
- **iPhone:** solo con Musikeeo en la pantalla de inicio (iOS 16.4 o más). Ese icono tiene su propia sesión: hay que entrar otra vez desde él. En Safari sin instalar, la app lo explica en vez de preguntar.
- **Dentro de Instagram o WhatsApp**, no se puede. Llega por correo.
- Una notificación solo suena en la dirección donde se encendió: la de un enlace de prueba no vale para musikeeo.com. Y con lo que pasa en musikeeo.com no suenan los aparatos encendidos en un enlace de prueba (`prueba` en la ficha): el mismo móvil sonaría dos veces.

## Por dónde salen los correos

`AVISOS_CORREO` lleva los remitentes por orden, separados por una barra: primero `avisos@musikeeo.com` y detrás el de reserva. Cada clave de Resend solo puede enviar, y solo desde su dominio. Mientras musikeeo.com no esté verificado en Resend, salen por el de reserva; en cuanto lo esté, se pasa solo en diez minutos, sin tocar nada. Quien contesta al correo escribe a `hola@musikeeo.com`.

Para saber por cuál están saliendo, se mira el remitente de los últimos en Resend.

## Probarlo

```bash
npm test avisos                    # sin internet, en segundos
npm test correos                   # deja cada correo como página en /tmp/musikeeo-correos

# La app entera, con cuentas de mentira. Cada una en su terminal:
npx --yes firebase-tools@14 emulators:start --only auth,firestore
node scripts/avisos/en-local.mjs   # http://localhost:5173. Los correos no salen: se guardan como páginas
```

**En un despliegue:** `/api/avisos?salud=<sello>` dice dónde está (`production` o `preview`), si guarda, por qué remitente ha salido un correo de prueba (a un buzón de Resend que no es de nadie) y la clave pública. `/api/avisar?salud=<sello>` prueba lo que solo se ve en Vercel, que se siga trabajando cuatro minutos después de haber contestado: dice la hora (`desde`) y, pasado ese rato, la primera tiene que enseñar la misma en `detras`. El sello, el mismo para las dos, se saca del secreto al crearlo, porque después Vercel ya no lo enseña:

```bash
AVISOS_SECRETO=… node -e "const c=require('crypto'),k=Buffer.from(c.hkdfSync('sha256',process.env.AVISOS_SECRETO,'musikeeo-avisos','salud',32));console.log(c.createHmac('sha256',k).update('mira').digest('base64url'))"
```

## Trampas

- **Sin `AVISOS_SECRETO` no hay avisos** y la app no enseña nada de esto. Es lo normal en `npm run dev`.
- **Cambiar el secreto es empezar de cero:** se pierden los aparatos y los ajustes de todos, y los enlaces de baja de los correos ya mandados dejan de valer.
- **La sesión de quien escribe tiene que durar** lo que tarda en salir el correo: con ella se mira si el otro ya lo ha leído (`sesionConRato`).
- **El iPhone solo pregunta si pedir permiso es lo primero** que pasa al tocar el botón. Nada de esperar a nada antes de `requestPermission`.
- **Safari quita el permiso** a una app que recibe una notificación y no la enseña. Chrome y Firefox dejan callarla si la app está delante, y entonces sale un cartel dentro.
- **Las notificaciones van como las pide Apple** (`web_push: 8030`): el iPhone con iOS 18.4 o más las enseña él solo, sin pasar por nuestro service worker.
- **En Playwright** hace falta `chromium.launch({ channel: 'chromium' })`: el navegador de serie se cierra al enseñar una.

## Lo que queda

- Oírlas en un iPhone de verdad.
- Los registros DNS de musikeeo.com en Nominalia, para que los correos salgan de `avisos@musikeeo.com`.
- Un resumen de la semana, o avisar de bolos nuevos que te encajan: no se ha hecho, y habría que preguntarlo.
