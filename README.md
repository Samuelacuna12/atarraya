# Atarraya

Página inicial de Atarraya en español, hecha con Vite y JavaScript. Vite genera el contenido HTML a partir de los textos y las ilustraciones de interfaz en `src/`. Urbanist y las librerías de movimiento se sirven localmente.

Con Node.js 22.12 o posterior, ejecuta `npm ci` y luego `npm run dev`. Usa `npm run build` para crear la versión estática en `dist/` y `npm run preview` para revisarla.

El formulario valida los datos en el navegador. Con `WHATSAPP_DESTINO` vacío en `src/config.js`, solo muestra el aviso de apertura. Al configurar el número internacional, abre WhatsApp con el mensaje preparado.
