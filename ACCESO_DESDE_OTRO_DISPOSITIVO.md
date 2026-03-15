# Acceso desde otro dispositivo (misma red)

## 1. En la PC donde está el proyecto

### Iniciar el servidor
```bash
npm run dev
```
Deja esa ventana abierta. **Tiene que salir** algo como:
- `Local:   http://localhost:3000/`
- `Network: http://192.168.x.x:3000/`  ← **esa es la IP que usarás**

**Si no aparece la línea "Network"**, el servidor no está escuchando en la red. Cierra todo y vuelve a ejecutar `npm run dev`.

**Si el puerto 3000 da problemas**, prueba:
```bash
npm run dev:puerto8080
```
y usa en el otro dispositivo **http://TU_IP:8080/cajero/login**

### Si NO aparece "Network" o el otro dispositivo no carga

**A. Permitir el puerto 3000 en el Firewall de Windows**

**Opción 1 (más fácil):** En la carpeta del proyecto hay un archivo **`abrir-puerto-3000-firewall.bat`**. Haz **clic derecho** sobre él → **Ejecutar como administrador**. Eso abre el puerto para la red.

**Opción 2:** Abre **PowerShell como Administrador** y ejecuta:

```powershell
New-NetFirewallRule -DisplayName "Vite Dev Server 3000" -Direction Inbound -LocalPort 3000 -Protocol TCP -Action Allow
```

Luego vuelve a intentar desde el otro dispositivo.

**B. Comprobar la IP de tu PC**
```powershell
ipconfig
```
Busca **Adaptador de LAN inalámbrica** o **Ethernet** → **Dirección IPv4** (ej: 192.168.1.100).

---

## 2. En el otro dispositivo (celular, otra PC, tablet)

- Conéctalo a la **misma red Wi‑Fi** que la PC (no uses datos móviles).
- Abre el navegador e ingresa (cambia la IP por la de tu PC):

| Ruta        | URL |
|------------|-----|
| Panel cajero | http://**TU_IP**:3000/cajero/login |
| Admin      | http://**TU_IP**:3000/admin/login |
| Inicio     | http://**TU_IP**:3000/ |

Ejemplo: si tu IP es `192.168.1.100` → **http://192.168.1.100:3000/cajero/login**

---

## Comprobar paso a paso (en la misma PC)

1. Con `npm run dev` corriendo, abre en el navegador de **esa misma PC**:  
   **http://localhost:3000/cajero/login**
   - Si **no** abre → el servidor no está bien o el puerto está ocupado. Prueba `npm run dev:puerto8080` y entonces **http://localhost:8080/cajero/login**.
2. Si localhost sí abre, prueba en la **misma PC**:  
   **http://192.168.1.100:3000/cajero/login** (con tu IP real).
   - Si **no** abre → casi seguro es el **firewall**. Ejecuta **como administrador** el archivo **`abrir-puerto-3000-firewall.bat`** de la carpeta del proyecto.
3. Si en la misma PC ya abre con la IP (192.168.x.x:3000), entonces en el **otro dispositivo** usa esa misma URL (misma IP, mismo puerto).

## Si sigue sin funcionar

1. **Misma red:** El otro dispositivo debe estar en la **misma red Wi‑Fi** que la PC (no datos móviles).
2. **Antivirus:** Algunos antivirus bloquean conexiones entrantes; prueba desactivarlo un momento o añadir excepción para el puerto 3000 (y 8080 si usas ese).
3. **Router:** En redes públicas o de empresa a veces se bloquean dispositivos entre sí; prueba en una red casera.
4. **Probar puerto 8080:** Ejecuta `npm run dev:puerto8080` y en el otro dispositivo usa **http://TU_IP:8080/cajero/login**.
