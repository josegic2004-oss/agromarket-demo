# AgroMarket Demo

[Abrir la demo publicada en Render](https://agromarket-demo.onrender.com/).
En Windows, tambi�n puedes abrir `ABRIR-AGROMARKET.cmd`.

## Cuentas de prueba

| Rol | Correo |
| --- | --- |
| Administrador | admin.demo@example.test |
| Cliente | cliente.demo@example.test |
| Repartidor | delivery.demo@example.test |

Las tres cuentas usan la contrase�a guardada como `AGROMARKET_DEMO_PASSWORD`
en [Environment de Render](https://dashboard.render.com/web/srv-dcclre5bedkc73emmse0/env).

## C�digo y publicaci�n

- `main` contiene el c�digo que usa Render. El `Dockerfile` extrae el c�digo de
  `agromarket-source.tar.gz` y configura PHP y MariaDB.
- Para editar con VS Code, extrae el paquete en una carpeta `codigo` desde la
  ra�z del repositorio y abre esa carpeta.

  ```text
  mkdir codigo
  tar -xzf agromarket-source.tar.gz -C codigo
  ```

- Despu�s de editar, reconstruye el paquete desde la ra�z del repositorio y
  guarda el cambio con Git. Render puede desplegar los cambios de `main`.

  ```text
  tar -czf agromarket-source.tar.gz -C codigo database public seed.php start.sh
  ```

El servicio usa el plan gratuito. El cat�logo inicial y las cuentas de
demostraci�n se recrean cuando Render reemplaza el contenedor. Usa datos
ficticios, im�genes de prueba y ubicaciones simuladas.

