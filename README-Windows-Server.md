# Desplegar Aerotech y Hangares en Windows Server

Esta guía toma como base el `nginx.conf` actualizado. Nginx entrega el frontend por HTTPS y envía las solicitudes de remitos a la API .NET en el puerto `5003`. Aerotech y Hangares usan la misma conexión MySQL. El frontend HNG de `5014` y Turnero de `5031` ya quedaron fuera de esta configuración.

## 1. Preparar y respaldar

- En el equipo de compilación, usá el SDK de .NET 8 y Node.js con npm. En el servidor de destino, instalá el runtime **ASP.NET Core 8 x64** para la publicación de esta guía. Comprobalo con `dotnet --list-runtimes` y buscá `Microsoft.AspNetCore.App 8.0.x`.
- Antes del corte, respaldá y verificá la restauración de MySQL, y guardá copias del frontend, la API publicada y `nginx.conf`. Conservá los certificados y las claves en almacenamiento restringido.
- Los ejemplos usan `C:\Apps\Aerotech\api`, `C:\nginx` y `D:\dist`. Si el servidor no tiene unidad D, adaptá también las directivas `root` y `alias`. Reservá la IP y pedí un nombre DNS para el sitio.
- Si migrás MySQL, restaurá la base completa, incluidos los datos y las tablas `hangares_*`. En el corte, detené las escrituras en origen antes del respaldo final y mantené un único servidor de escritura. Si la base actual ya incluye el histórico de Hangares, el respaldo completo ya lo contiene.

## 2. Publicar API y frontend

Desde la raíz del repositorio, en PowerShell:

```powershell
dotnet publish .\Remitos.API\Remitos.API.csproj -c Release -r win-x64 --self-contained false -o .\artifacts\windows\api
if ($LASTEXITCODE -ne 0) { throw 'Falló la publicación de la API' }

Push-Location .\reactremitos
try {
    npm.cmd ci
    if ($LASTEXITCODE -ne 0) { throw 'Falló npm ci' }
    npm.cmd run build
    if ($LASTEXITCODE -ne 0) { throw 'Falló el build del frontend' }
} finally {
    Pop-Location
}
```

- Copiá el contenido de `artifacts\windows\api` a `C:\Apps\Aerotech\api`. El ejecutable es `Remitos.API.exe`.
- Publicá el contenido de `reactremitos\dist` en `D:\dist`, con `index.html` directamente dentro de esa carpeta. El build toma `VITE_API_URL=/api-remitos` de `reactremitos/.env.production` y usa el mismo host que el navegador.
- Si también movés el Monitor de Impresoras, copiá su build a `D:\MonitorImpresoras\dist` o ajustá los dos bloques `/printer-ui/`. Su API es un componente aparte.

## 3. Configurar y arrancar Aerotech como servicio

En el servidor, configurá `ConnectionStrings:MySqlConnection` y `Jwt:Key` con los valores de producción. Podés ponerlos en `C:\Apps\Aerotech\api\appsettings.Production.json` con acceso restringido a administradores y a la cuenta del servicio. Si conservás la clave JWT, mantenela privada. Si la rotás, los usuarios deberán iniciar sesión de nuevo.

Cuando Nginx y la API estén en la misma máquina, incluí esta configuración en ese mismo archivo, junto con los demás valores:

```json
{
  "Kestrel": {
    "Endpoints": {
      "Http": {
        "Url": "http://127.0.0.1:5003"
      }
    }
  }
}
```

La API ya llama a `UseWindowsService()`. Para instalarla por primera vez, usá PowerShell como administrador:

```powershell
New-Service -Name 'AerotechApi' -DisplayName 'Aerotech API' `
    -BinaryPathName '"C:\Apps\Aerotech\api\Remitos.API.exe" --environment Production' `
    -StartupType Automatic
```

En `services.msc`, configurá la cuenta de inicio de sesión aprobada por TI antes de arrancar el servicio. Dale lectura al directorio de la API y a su configuración. En la pestaña **Recuperación**, configurá el reinicio ante fallas. Para una actualización, conservá la configuración de producción, detené el servicio, copiá la publicación y volvé a iniciarlo.

```powershell
Start-Service AerotechApi
Get-Service AerotechApi
Test-NetConnection 127.0.0.1 -Port 5003
```

La prueba del puerto confirma que la API escucha. Verificá MySQL iniciando sesión en Aerotech y abriendo un listado autenticado.

Referencia [Microsoft Learn — ASP.NET Core como servicio de Windows](https://learn.microsoft.com/aspnet/core/host-and-deploy/windows-service).

## 4. Elegir el certificado HTTPS

### Opción A. Certificado de la CA corporativa

Pedile al equipo de certificados un **certificado TLS de servidor** para el nombre DNS que van a usar los técnicos. Coordiná también el registro DNS. Si quieren seguir entrando por IP, pedí que la CA interna incluya esa IP como SAN de tipo IP, si su política lo permite. Para la IP privada `10.35.144.252`, una CA pública no puede emitir un certificado que la incluya. Un nombre DNS bajo un dominio registrado de la organización puede ser una opción si el equipo puede validar el dominio ante la CA.

Texto listo para enviar:

> Necesitamos un certificado TLS de servidor para Aerotech en Windows Server. El sitio es interno y lo sirve Nginx. ¿Podemos definir un nombre DNS y emitir el certificado con ese nombre en el SAN? Si necesitamos acceso por IP privada durante la transición, ¿su CA interna permite incluirla como SAN de tipo IP? Podemos generar el CSR en el servidor si nos pasan los requisitos. Para Nginx necesitamos el certificado y la cadena de intermedios en PEM, y confirmar cómo se distribuirá la confianza a los equipos.

En Nginx, `ssl_certificate` apunta al PEM con el certificado del servidor primero y los intermedios después. `ssl_certificate_key` apunta a la clave correspondiente. Si ofrecen un PFX, coordiná con TI la exportación a PEM y la custodia de la clave. Si la CA es interna, validá que los equipos clientes ya confían en ella. Los usuarios deben abrir el nombre que figure en el SAN.

Referencias [CA/Browser Forum — requisitos de emisión](https://cabforum.org/working-groups/server/baseline-requirements/requirements/) y [Nginx — HTTPS y cadena de certificados](https://nginx.org/en/docs/http/configuring_https_servers.html).

### Opción B. mkcert para pruebas o como transición aprobada por TI

Si sigue la misma IP y los clientes ya confían en la CA de mkcert, podés reutilizar el certificado y su clave de servidor mientras sigan vigentes. Si cambia la IP, emití otro certificado con la IP nueva. Este ejemplo usa la IP actual como referencia:

```powershell
$ipAerotech = '10.35.144.252'
$rutaCertAerotech = 'C:\nginx\conf\certs'
New-Item -ItemType Directory -Path $rutaCertAerotech -Force | Out-Null
mkcert -install
mkcert -cert-file "$rutaCertAerotech\aerotech.pem" -key-file "$rutaCertAerotech\aerotech-key.pem" $ipAerotech localhost
mkcert -CAROOT
```

`mkcert -install` instala la confianza en el equipo donde se ejecuta. Si usás una CA de mkcert nueva, los clientes también deberán confiar en su certificado raíz `rootCA.pem`, idealmente mediante el canal administrado por TI. Nunca distribuyas `rootCA-key.pem`. Nginx solo necesita el certificado emitido para el servidor y su clave de servidor. Protegé esa clave y asigná permiso de lectura solo a la cuenta que ejecuta Nginx y a los administradores autorizados.

Referencia [mkcert — instalación y confianza en otros equipos](https://github.com/FiloSottile/mkcert).

## 5. Configurar Nginx e instalarlo como servicio

Partí del `nginx.conf` actual, que tiene cuatro bloques:

| Puerto | Aplicación | Dependencias que hay que trasladar o reconfigurar |
| --- | --- | --- |
| `80` | phpMyAdmin | `C:/nginx/html/phpmyadmin/` y PHP FastCGI en `127.0.0.1:9000` |
| `5041` | Inventario IT | `D:/Inventario/dist`. Verificá cómo se conecta su frontend a su API |
| `8443` | Monitor de Impresoras directo por HTTPS | `D:/MonitorImpresoras/dist/` y backend en `5023` |
| `443` | Aerotech y Monitor de Impresoras integrado | `D:/dist`, `D:/MonitorImpresoras/dist/` y los proxys de abajo |

En `443` y `8443` hoy se usan `10.35.144.252+1.pem` y `10.35.144.252+1-key.pem` bajo `C:/nginx/conf/certs/`. Si generás los archivos `aerotech.pem` y `aerotech-key.pem` del ejemplo, actualizá las dos directivas TLS en ambos bloques. Si pasás a un nombre DNS, actualizá `server_name` en los bloques que atiendan ese nombre. Conservá las rutas de proxy según dónde corra cada API:

| Ruta de Nginx | Destino actual si se ejecuta en el mismo servidor |
| --- | --- |
| `/api-remitos/` | `http://127.0.0.1:5003/` |
| `/api/` y `/printerHub` | `http://127.0.0.1:5023` |
| `/api-nagios/` | `http://127.0.0.1:5500/` |
| `/api-switch/` | `http://127.0.0.1:5063/` |
| `/api-inventario/` | `http://127.0.0.1:5043/` |
| `/ws-ssh/` | `http://127.0.0.1:5064/` |

Preservá la barra final en `proxy_pass` de `/api-remitos/`. Así, `/api-remitos/api/hangares/Remitos` llega a Kestrel como `/api/hangares/Remitos`. Conservá los encabezados WebSocket de `/printerHub` y `/ws-ssh/` y las reglas del service worker al copiar la configuración. Si una API sigue en el equipo anterior, reemplazá su `127.0.0.1` por el destino real.

Nginx para Windows corre como aplicación de consola. Si querés que arranque como servicio, podés instalarlo con WinSW en modo integrado. En `C:\nginx`, colocá el ejecutable de WinSW como `AerotechNginx.exe` y guardá este XML como `AerotechNginx.xml`:

```xml
<service>
  <id>AerotechNginx</id>
  <name>Aerotech Nginx</name>
  <executable>%BASE%\nginx.exe</executable>
  <workingdirectory>%BASE%</workingdirectory>
  <stoparguments>-s quit</stoparguments>
  <startmode>Automatic</startmode>
  <onfailure action="restart" delay="10 sec" />
</service>
```

Comprobá que no esté corriendo otra instancia de Nginx en esos puertos. Instalá el servicio, configurá la cuenta de ejecución y asegurá que pueda leer certificados y frontends, y escribir en las carpetas de logs y temporales de Nginx.

```powershell
Set-Location C:\nginx
.\nginx.exe -t
if ($LASTEXITCODE -ne 0) { throw 'Revisá nginx.conf antes de instalar' }
.\AerotechNginx.exe install
# Tras configurar la cuenta y sus permisos:
Start-Service AerotechNginx
```

Cuando cambies la configuración o renueves el certificado, ejecutá `nginx.exe -t` antes de recargar. Si la cuenta de administración no puede señalar al proceso, coordiná un reinicio del servicio.

Referencias [Nginx en Windows](https://nginx.org/en/docs/windows.html) y [WinSW](https://github.com/winsw/winsw).

## 6. Verificar antes del corte definitivo

1. Desde otra PC, abrí Aerotech usando el nombre o IP del certificado. Confirmá que el navegador confía en la cadena y no muestra alertas.
2. Probá inicio de sesión, listados de Remitos y Hangares, próximo número de Hangares, y apertura de la IP de una impresora en otra pestaña. En una base de prueba, verificá creación, aprobación e impresión.
3. Reiniciá Windows Server y comprobá que los servicios arrancan sin iniciar sesión en el escritorio. Probá también Inventario IT y phpMyAdmin desde los equipos que deban acceder. Con API local, `5003` queda ligado a loopback. Verificá que Nginx no escucha en `5014` ni en `5031`.
4. Si falla un proxy, revisá primero el destino y el puerto, después `C:\nginx\logs\error.log` y el registro **Aplicación** de Windows para la API. Si el sitio carga un build anterior, comprobá el `root` activo y el estado de actualización de la PWA.

Para volver atrás, conservá las publicaciones y la configuración anteriores hasta validar el cambio. Si la base nueva ya recibió movimientos después del corte, coordiná cómo recuperar esas escrituras antes de volver a apuntar a la base anterior.
