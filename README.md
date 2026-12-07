# Despensa (PWA)

Registra tu despensa con códigos de barras y recibe avisos antes de que algo se eche a perder. Los datos viven en tu Google Sheets.

## 1. Backend (Google Sheets + Apps Script), 5 minutos
1. Crea una hoja de cálculo nueva en Google Sheets.
2. Extensiones > Apps Script. Borra el contenido y pega `Code.gs`. Guarda.
3. Elige la función `setup` y pulsa Ejecutar (acepta los permisos). Abre Ver > Registros y copia tu **TOKEN**.
4. Implementar > Nueva implementación > tipo "Aplicación web". Ejecutar como: **Yo**. Quién tiene acceso: **Cualquier usuario**. Copia la **URL** que termina en `/exec`.
5. Avisos diarios por correo: ejecuta `installTrigger` una vez (cada día a las 8:00).
   - Telegram (opcional): Configuración del proyecto > Propiedades del script, agrega `TG_TOKEN` (de @BotFather) y `TG_CHAT` (tu chat id).
   - Cambiar los días de aviso: propiedad `WARN` (por defecto 3).

Si cambias `Code.gs` más adelante, usa Implementar > Administrar implementaciones > Editar > Nueva versión.

## 2. Publicar la web (necesita HTTPS para la cámara)
Sube esta carpeta a un hosting estático gratuito: GitHub Pages, Netlify (arrastrar y soltar) o Cloudflare Pages.

## 3. Instalar en el teléfono
- **Android (Chrome)**: menú ⋮ > Instalar aplicación.
- **iPhone (Safari)**: Compartir > Añadir a pantalla de inicio.

Abre la app > Ajustes, pega la URL y el token, y pulsa "Guardar y sincronizar".

## Notas
- Funciona sin internet: los cambios se guardan en el teléfono y se envían al Sheet cuando vuelve la conexión.
- La hoja `items` es tuya: puedes editarla a mano y la app lo verá al abrirse.
- Productos escaneados: datos de Open Food Facts. Si no existe, completas el nombre a mano y la próxima vez la app lo recuerda.
- Frutas y verduras: duración estimada editable; la app aprende los días que corriges.
- Los avisos push del navegador son menos fiables en iPhone; el correo/Telegram diario es el aviso seguro.
