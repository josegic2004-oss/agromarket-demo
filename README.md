# AgroMarket Demo en Render

Sube el contenido de esta carpeta a la raíz de un repositorio Git. En Render,
crea un Blueprint con ese repositorio. El archivo `render.yaml` configura el
servicio gratuito y genera la contraseña de las tres cuentas de prueba.

Consulta `AGROMARKET_DEMO_PASSWORD` en **Environment** en el servicio de Render.

| Rol | Correo |
| --- | --- |
| Administrador | admin.demo@example.test |
| Cliente | cliente.demo@example.test |
| Repartidor | delivery.demo@example.test |

La demo incluye nueve productos y una base MariaDB temporal. Las cuentas de
prueba y el catálogo inicial se recrean si Render reemplaza el contenedor.
Usa datos ficticios, imágenes de prueba y ubicaciones simuladas.
