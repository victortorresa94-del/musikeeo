# Pendientes de Víctor

> Actualizado el 25 de diciembre de 2026. Lo que solo puedes hacer tú, ordenado por urgencia. Lo demás lo puede hacer Claude.
> La app y la web nuevas están en musikeeo.com desde el 25 de diciembre a las 22:01.
>
> 📌 **Desde el 25-dic esta lista la lleva aura.** Víctor: *«Deja todo lo pendiente de mi en el brain. Lo hará aura»*. La que manda, con los pasos de cada cosa y lo que ya esté hecho, es la ficha de su Brain «ENCARGO para aura · Lo que queda de parte de Víctor en Musikeeo (25-dic-2026)». Mírala antes de pedirle nada de aquí.

## 1. La app y la web nuevas

1. **Abre la app una vez con wifi** antes del siguiente bolo, para que el Cancionero se guarde entero en el móvil. No borres el icono de la pantalla de inicio: ahí están tus canciones.
2. **Desplegar las reglas y los índices de Firestore** desde tu PC, en `C:\Users\Usuario\Desktop\Dev\Musikeeo`:
   ```
   git pull origin main
   firebase deploy --only firestore --project musikeeo-8e766
   ```
   - Hace falta el `git pull` primero: el 25-oct se desplegó una copia vieja y no subió nada.
   - Las de noviembre ya están puestas (Feed, enlace del grupo, mapa). Faltan las de diciembre: retirar tu solicitud a un bolo, guardar en la cuenta a quién te falta para cada bolo y borrar tus comentarios cuando borras la cuenta.
   - Si creas el secreto `FIREBASE_SERVICE_ACCOUNT` en GitHub, se despliegan solas y no hay que volver a hacer esto.
3. **Poner un tope de gasto a Rodrigo**: en https://platform.claude.com/settings/workspaces crea un espacio que se llame «Musikeeo» y ponle un límite al mes; Rodrigo se pasa a él solo. No se lo pongas a toda la cuenta: pararía también lo demás que la use. Rodrigo contesta sin cuenta a quien entre y lo pagas tú. La app ya frena a quien abusa, pero ese tope es el que no se salta nadie.
4. **Traer fichas, bolos y anuncios de verdad.** Hoy la única banda real es Cataleya, y no hay ningún bolo abierto ni publicación en el feed. Las bandas y los anuncios de muestra se quedan, con la etiqueta «Ejemplo» y sin que se les pueda pedir nada (lo elegiste el 25-dic). Los 20 o 30 perfiles de tu red (punto 9) son lo que más se va a notar.
5. **Borrar de Vercel lo que ya no se usa:** `CARTO_API_KEY` (el mapa lo dibujamos nosotros) y `KIMI_API_KEY` (Rodrigo va con Claude).
6. **Dossier, lámina «Equipo»:** el papel de Adrián y de David, en una línea cada uno, y el apellido de David.
7. **Probar en tu iPhone:**
   - **Mapa:** actívalo en tu zona y prueba «Estoy aquí ahora» en un bolo.
   - **«Rellénalo con tu web o tu Instagram»**, en Mi perfil, con tu web de verdad.
   - **Cancionero:** el sonido de «Dame el tono» con el interruptor de silencio, y el pedal.
   - **Sacar acordes** de una canción de 4 minutos que tengas en Archivos.

## 2. Para conseguir el primer euro

8. **Mesa de eventos de empresa** para el Mobile World Congress (1-4 de marzo de 2027):
   - llamar a empresas, hoteles y agencias con grupos de tu red que facturan;
   - Musikeeo cobra un 12 % de gestión, por factura y transferencia, sin necesitar pagos en la app.
9. **Barcelona, barrio a barrio** (`docs/DECISIONES-COBRO.md`):
   - 20-30 perfiles reales de tu red;
   - 15 bares de Gràcia como «locales fundadores»;
   - 10 fincas y 5 wedding planners que traigan bodas.

   El objetivo es que conseguir unos novios cueste 50 € o menos.

## 3. Antes de cobrar dentro de la app (Reserva protegida)

10. **Una SL** como titular de Musikeeo: hoy figuras tú como persona física.
11. **Un asesor laboral y fiscal** que revise:
   - el IVA (10 % del caché y 21 % de la comisión);
   - las retenciones;
   - cobrar en nombre del artista;
   - qué hacer con los músicos que no son autónomos.
12. **El alta como plataforma en Hacienda** (modelo 040, DAC7): cada enero, el modelo 238 con lo que cobra cada uno.
13. **La cuenta de Stripe Connect** a nombre de la SL.

## 4. Cuando quieras (opcional)

14. **Soñar en Aura Studio** el mapa y la pantalla de «Rellénalo con tu web»: se hicieron sin sueño, por ir rápido.
15. **El Firebase de pruebas `musikeeo-pruebas`** y sus secretos (`docs/AGENTES.md` §3), para que los agentes prueben sin tocar nada tuyo.
16. **Las claves `LLM_API_KEY` (Kimi) y `ZEP_API_KEY` (gratis)** como variables del entorno de Claude: para los comentarios con IA de los agentes y para lanzar MiroFish.

17. **Decidir «Rodrigo con cerebro»** para el lanzamiento: plan en `docs/PLAN-RODRIGO-CEREBRO.md` (si va en el plan Pro y si se conecta Spotify).

## 5. Del Cancionero, por si quedó sin hacer en noviembre

- Pon el logo de Lady Jarana y de Cataleya: Tabla → «Grupos y colores» → el grupo → «Tu logo».
- Repasa tonos y orden del repertorio.
- Pulsa «Poner tempo y duración» en el Cancionero y prueba el botón «Auto» de Tocar con una canción.
- Las «versión Víctor / Cataleya / Mafe»: «Hacer mi versión» y ponle tu duración.
- Dime qué versión tocáis de «El toro y la luna» y «La Marina està morena», y si «Marcha» es de Rosario.

Nunca pegues claves en el chat: van directas a Vercel o a la configuración del entorno.
