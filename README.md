# AgroMarket Demo en Render

## Probar AgroMarket en Windows con VS Code y Firebase

1. Ten instalados Node.js 22 o superior, Git y Visual Studio Code. Para clonar
   el repositorio privado, inicia sesi�n en GitHub con una cuenta con acceso.
2. Abre la carpeta del proyecto en VS Code. Haz doble clic en
   `ABRIR-AGROMARKET.cmd` o ejecuta `npm install` y `npm run dev` en la terminal
   de VS Code. La primera ejecuci�n descarga Firebase CLI desde npm.
3. Entra en <http://127.0.0.1:5000>. Firebase Hosting sirve la interfaz de manera
   local y Node.js redirige la API al servicio publicado en Render. Se necesita
   internet para iniciar sesi�n y consultar pedidos. Para cerrar, pulsa Ctrl+C
   en la terminal.

El c�digo de la interfaz se extrae a `codigo/public`. Edita esa carpeta en
VS Code y vuelve a iniciar el servidor para ver los cambios. Para guardar un
cambio de la interfaz en el repositorio, vuelve a generar
`agromarket-source.tar.gz` desde la ra�z del proyecto con
`tar -czf agromarket-source.tar.gz -C codigo database public seed.php start.sh`.

## Publicaci�n en Render

Sube el contenido de esta carpeta a la ra�z de un repositorio Git. En Render,
crea un Blueprint con ese repositorio. El archivo `render.yaml` configura el
servicio gratuito y genera la contrase�a de las tres cuentas de prueba.

Consulta `AGROMARKET_DEMO_PASSWORD` en **Environment** en el servicio de Render.

| Rol | Correo |
| --- | --- |
| Administrador | admin.demo@example.test |
| Cliente | cliente.demo@example.test |
| Repartidor | delivery.demo@example.test |

La demo incluye nueve productos y una base MariaDB temporal. Las cuentas de
prueba y el cat�logo inicial se recrean si Render reemplaza el contenedor.
Usa datos ficticios, im�genes de prueba y ubicaciones simuladas.

