# AgroMarket con Firebase y Cloudinary

Guía para practicar en tu PC y repetir el despliegue desde cero en la PC del
profesor. El flujo sigue el [video de Robert Moreira](https://www.youtube.com/watch?v=G9YYUmGTXGU)
y la guía de FeriaViva. Conserva la carpeta completa al pasar los archivos.

| Momento del video | Qué debes mostrar |
| --- | --- |
| [0:24](https://www.youtube.com/watch?v=G9YYUmGTXGU&t=24s) | VS Code, Git, Node.js y Firebase CLI en Windows |
| [12:41](https://www.youtube.com/watch?v=G9YYUmGTXGU&t=761s) | El repositorio que indica el profesor |
| [32:04](https://www.youtube.com/watch?v=G9YYUmGTXGU&t=1924s) | Firebase Hosting y la conexión al proyecto nuevo |
| [37:21](https://www.youtube.com/watch?v=G9YYUmGTXGU&t=2241s) | Despliegue de las reglas de Firestore |
| [44:46](https://www.youtube.com/watch?v=G9YYUmGTXGU&t=2686s) | Subida de imágenes a Cloudinary |
| [2:05:55](https://www.youtube.com/watch?v=G9YYUmGTXGU&t=7555s) | Confirmación y asignación del pedido al repartidor |

## 1. Herramientas y carpeta en Windows

Instala VS Code, Git y Node.js. Extrae el ZIP y abre la carpeta que contiene
`firebase.json` desde **Archivo → Abrir carpeta** en VS Code. En **Terminal →
Nueva terminal** ejecuta:

```powershell
git --version
node -v
npm.cmd -v
npm.cmd install -g firebase-tools
firebase.cmd --version
```

Si Windows no encuentra `firebase.cmd`, reinicia VS Code. También puedes usar el
ejecutable oficial de Firebase CLI para Windows y ejecutar los mismos comandos
con `firebase` desde su terminal.

## 2. Crear el proyecto y conectar la aplicación

1. Abre la [consola de Firebase](https://console.firebase.google.com/). Crea un
   proyecto nuevo, por ejemplo **AgroMarket Exposición**, y anota el **ID del
   proyecto** que Firebase le asigna.
2. Pulsa **Agregar app → Web (</>)** y registra **AgroMarket Web**. Copia el
   objeto `firebaseConfig` del SDK web en `public/firebase-config.js`. Conserva
   `export const firebaseConfig` y la sección de Cloudinary.
3. En **Authentication → Comenzar → Método de acceso**, activa **Correo
   electrónico/contraseña**.
4. En **Firestore Database → Crear base de datos**, crea la base
   **(default)** en modo producción. Selecciona una región para la práctica.
5. Desde la terminal, vincula la carpeta y publica las reglas. Sustituye
   `ID_REAL` por el ID exacto del paso 1. Cuando el navegador se abra, usa la
   cuenta que tiene acceso al proyecto.

```powershell
firebase.cmd login
firebase.cmd projects:list
firebase.cmd use --add
firebase.cmd deploy --only firestore:rules --project ID_REAL
```

En `firebase use --add`, elige ese proyecto y escribe un alias como
`exposicion`. Comprueba que **Firestore Database → Reglas** muestra las reglas
del archivo `firestore.rules`.

## 3. Crear las cuentas y sus perfiles

Para cada cuenta, abre **Authentication → Usuarios → Agregar usuario** y
elige una contraseña de prueba. Copia el **UID**. Luego, en **Firestore →
Datos**, crea un documento en la colección `usuarios`. Usa ese UID como ID
del documento. Completa estos campos:

| Campo | Tipo | Valor |
| --- | --- | --- |
| `nombre` | string | Nombre del usuario de prueba |
| `correo` | string | El mismo correo de Authentication |
| `rol` | string | `admin`, `cliente` o `repartidor` |
| `creadoEn` | timestamp | Fecha y hora actuales |

Ejemplos de correos para la demostración: `admin.demo@example.test`,
`cliente.demo@example.test` y `delivery.demo@example.test`. Usa un correo real
que controles si vas a probar la recuperación por correo. El botón público
**Crear cuenta** asigna solamente el rol `cliente`. Los roles con permisos
especiales los configura quien administra el proyecto en la consola.

## 4. Configurar Cloudinary

1. Abre tu [consola de Cloudinary](https://console.cloudinary.com/) y busca
   el **Cloud name** del entorno que usarás para la exposición.
2. En **Settings → Upload → Upload presets**, crea un preset de demostración
   en modo **Unsigned**. Restringe los formatos a **JPG, JPEG, PNG y WebP**,
   activa **Disallow public ID** si está disponible y separa los archivos en
   una carpeta de prueba.
3. Copia el nombre del entorno y del preset en `cloudinaryConfig` dentro de
   `public/firebase-config.js`. El código guarda la URL HTTPS de la foto en
   Firestore. Las claves privadas de Cloudinary y Firebase se quedan fuera
   del código.
4. Usa únicamente fotos de catálogo que puedas hacer públicas. El preset sin
   firma permite cargas a cualquiera que conozca su nombre. Desactívalo al
   terminar la exposición si es desechable.

## 5. Publicar con Firebase Hosting

```powershell
firebase.cmd deploy --only hosting --project ID_REAL
```

Abre el **Hosting URL** que aparece al terminar. Carga el catálogo de ejemplo
desde el panel de administrador, crea o edita un producto con foto y comprueba
que la imagen aparece en el catálogo del cliente.

## 6. Guardar en GitHub y publicar también en Render

En un repositorio nuevo y vacío, desde la carpeta abierta en VS Code:

```powershell
git init
git branch -M main
git config user.name "Tu nombre"
git config user.email "Tu correo de GitHub"
git add .
git status --short
git commit -m "Publicar AgroMarket con Firebase y Cloudinary"
git remote add origin https://github.com/USUARIO/REPOSITORIO.git
git push -u origin main
```

Si el profesor ya creó un repositorio con archivos, clónalo primero y copia el
contenido de esta entrega al clon antes de confirmar y subir tus cambios.

Para obtener también una URL de Render, crea **New → Static Site**, selecciona
el repo y la rama que contiene estos archivos. Configura **Root Directory**
vacío, **Build Command** con `echo "AgroMarket"` y **Publish Directory** con
`public`. La dirección de Render y la de Firebase Hosting usarán el
mismo proyecto Firebase y el mismo catálogo. En **Firebase → Authentication →
Settings → Authorized domains**, agrega el dominio `.onrender.com` si quieres
usar desde allí operaciones con enlaces de Firebase. El archivo
`render.yaml` permite crear ese sitio estático desde un Blueprint.

## 7. Demostración de la base de datos

1. **Administrador:** carga el catálogo, agrega una foto pública y enseña el
   documento en Firestore, colección `productos`.
2. **Cliente:** agrega productos al carrito y envía un pedido con un punto de
   entrega ficticio. Muestra el documento nuevo en `pedidos`.
3. **Administrador:** confirma el pedido y asigna al repartidor. El sistema
   descuenta el stock y guarda el total en una transacción.
4. **Repartidor:** abre **Mis entregas**, inicia la entrega y marca el pedido
   como entregado. Verifica el cambio desde la cuenta del cliente.

Puedes explicar la conexión así: “`firebase-config.js` identifica mi proyecto.
Authentication verifica la cuenta. El UID apunta a su documento en
`usuarios`, donde está el rol. Firestore comprueba las reglas al leer o
escribir productos y pedidos. Cloudinary devuelve la URL de la foto.”

Esta versión incluye catálogo, carrito y pedidos con pago en efectivo simulado,
inventario, asignación de repartidor y fotos de productos. La demostración
utiliza esos flujos. En el paquete se entrega la configuración web vacía para
que hagas la conexión con el proyecto nuevo delante del profesor.

Fuentes oficiales: [Firebase CLI](https://firebase.google.com/docs/cli),
[Firebase Hosting](https://firebase.google.com/docs/hosting/quickstart),
[reglas de Firestore](https://firebase.google.com/docs/firestore/security/get-started)
y [presets de Cloudinary](https://cloudinary.com/documentation/upload_presets).
