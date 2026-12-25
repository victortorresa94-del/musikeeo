# Pendientes de Víctor

> Actualizado el 25 de diciembre de 2026. Lo que solo puedes hacer tú, ordenado por urgencia. Lo demás lo puede hacer Claude.
> La app y la web nuevas están hechas y probadas, pero **todavía no en musikeeo.com**: esperan tu sí.

## 1. La app y la web nuevas

1. **Míralas y di que sí** (o qué cambiarías). El enlace está en el hilo del rediseño. Entra con correo y contraseña: con Google solo funciona en musikeeo.com.
2. **Cuando estén publicadas, abre la app una vez con wifi** antes del siguiente bolo, para que el Cancionero se guarde entero en el móvil. No borres el icono de la pantalla de inicio: ahí están tus canciones.
3. **Desplegar las reglas y los índices de Firestore** desde tu PC, en `C:\Users\Usuario\Desktop\Dev\Musikeeo`:
   ```
   git pull origin main
   firebase deploy --only firestore --project musikeeo-8e766
   ```
   - Hace falta el `git pull` primero: el 25-oct se desplegó una copia vieja y no subió nada.
   - Esto es lo que se queda a medias si no están puestas:
     - las publicaciones del Feed (dan «permiso denegado»), los me gusta y los comentarios;
     - el Cancionero guardado en la cuenta, los bolos y el enlace del grupo que se actualiza solo;
     - tus colores, logos y columnas propias en otros dispositivos;
     - el mapa de músicos cerca;
     - lo nuevo de diciembre: retirar tu solicitud a un bolo, a quién te falta para cada bolo y borrar tus comentarios cuando borras la cuenta.
   - **Y entra con tu cuenta en el Cancionero**: sin cuenta, el enlace del grupo no se publica en la nube (los músicos ven el que les mandaste, pero no los cambios).
   - Si creas el secreto `FIREBASE_SERVICE_ACCOUNT` en GitHub, se despliegan solas y no hay que volver a hacer esto.
4. **Decidir qué hacer con el contenido de demostración.** Hoy lo son 8 de los 9 artistas y los 7 anuncios, y no hay ningún bolo abierto ni publicación en el feed. Para enseñarla con orgullo hacen falta fichas y bolos de verdad: los 20 o 30 perfiles de tu red (punto 9) son lo que más se va a notar.
5. **Borrar `CARTO_API_KEY` de Vercel**, cuando lo nuevo esté publicado: el mapa lo dibujamos nosotros.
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

18. **Rodrigo con Claude:** dices que la clave de Anthropic ya está en Vercel. Cuando toque, Claude comprueba el nombre de la variable y cambia Rodrigo de Kimi a Claude.

## 5. Del Cancionero, por si quedó sin hacer en noviembre

- Pon el logo de Lady Jarana y de Cataleya: Tabla → «Grupos y colores» → el grupo → «Tu logo».
- Repasa tonos y orden del repertorio.
- Pulsa «Poner tempo y duración» en el Cancionero y prueba el botón «Auto» de Tocar con una canción.
- Las «versión Víctor / Cataleya / Mafe»: «Hacer mi versión» y ponle tu duración.
- Dime qué versión tocáis de «El toro y la luna» y «La Marina està morena», y si «Marcha» es de Rosario.

Nunca pegues claves en el chat: van directas a Vercel o a la configuración del entorno.
