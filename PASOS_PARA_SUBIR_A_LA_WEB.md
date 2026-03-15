# Pasos para subir el proyecto completo a la web

Guía paso a paso para tener el portal de lotería en internet (jugador, cajero y admin), aunque por ahora **sin backend** (los datos se guardan en el navegador con localStorage).

---

## Fase 1: Dejar el proyecto listo para build

### Paso 1.1: Corregir errores de TypeScript para que el build pase

El comando `npm run build` ejecuta `tsc && vite build`. Si TypeScript falla, no se genera la carpeta `dist`.

**Opción A – Arreglar los errores (recomendado)**  
Abre la terminal en la raíz del proyecto y ejecuta:

```bash
npm run build
```

Revisa los mensajes de error (archivo y línea). Los más habituales en este proyecto son:

- Variables o imports declarados y no usados → quitar o usar.
- Propiedades que faltan en tipos (ej. `balanceAnterior` en `Movimiento`) → añadir al tipo o hacer opcionales.
- Tipos incompatibles (ej. `Set` vs array) → ajustar tipo o convertir con `Array.from()`.

**Opción B – Build solo con Vite (temporal)**  
Si quieres subir a la web ya y dejar TypeScript estricto para después:

1. Abre `package.json`.
2. Cambia el script de build a:

```json
"build": "vite build"
```

3. Vuelve a ejecutar:

```bash
npm run build
```

Se generará la carpeta `dist` con el sitio estático. Luego puedes restaurar `"build": "tsc && vite build"` y corregir TypeScript.

### Paso 1.2: Probar el build en local

```bash
npm run preview
```

Abre la URL que muestra (ej. `http://localhost:4173`). Comprueba:

- Login jugador, cajero y admin.
- Navegación entre secciones.
- Que no salgan errores en consola (F12).

---

## Fase 2: Elegir dónde alojar el sitio

Opciones habituales (gratis para proyectos personales):

| Servicio     | Ventaja                    | URL típica                    |
|-------------|----------------------------|-------------------------------|
| **Vercel**  | Muy fácil con React/Vite   | `tu-proyecto.vercel.app`      |
| **Netlify** | Muy fácil, buenos planes  | `tu-proyecto.netlify.app`    |
| **GitHub Pages** | Gratis con GitHub      | `usuario.github.io/repo`     |

Se recomienda **Vercel** o **Netlify** para este proyecto (SPA con React Router).

---

## Fase 3: Configurar el proyecto para una SPA

En una SPA, todas las rutas (`/login`, `/dashboard`, `/admin/login`, etc.) deben devolver el mismo `index.html` para que React Router funcione.

### Paso 3.1: Crear configuración para Vercel

En la **raíz del proyecto** (junto a `package.json`) crea el archivo `vercel.json`:

```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

### Paso 3.2: Crear configuración para Netlify (si usas Netlify)

En la raíz del proyecto crea `public/_redirects` (o `netlify.toml`).

**Opción con archivo `public/_redirects`:**

1. Crea la carpeta `public` si no existe.
2. Dentro de `public`, crea el archivo `_redirects` con esta única línea:

```
/*    /index.html   200
```

**Opción con `netlify.toml` en la raíz:**

```toml
[build]
  command = "npm run build"
  publish = "dist"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

---

## Fase 4: Subir a la web

### Opción A: Vercel (recomendada)

#### Paso 4A.1: Cuenta y Vercel CLI (opcional)

- Entra en [vercel.com](https://vercel.com) y crea cuenta (con GitHub es rápido).
- Opcional: instala Vercel CLI para desplegar desde la terminal:

```bash
npm i -g vercel
```

#### Paso 4A.2: Desplegar desde la web (sin CLI)

1. Entra en [vercel.com/new](https://vercel.com/new).
2. **Import Git Repository:** conecta tu cuenta de GitHub/GitLab/Bitbucket y elige el repositorio de este proyecto.  
   Si el proyecto **no está en Git**:
   - Inicializa Git en la carpeta del proyecto: `git init`, añade los archivos, haz commit.
   - Sube el repo a GitHub y luego conéctalo en Vercel.
3. En **Configure Project**:
   - **Framework Preset:** Vite.
   - **Build Command:** `npm run build` (o el que tengas en `package.json`).
   - **Output Directory:** `dist`.
   - **Root Directory:** dejar en blanco si el proyecto está en la raíz del repo.
4. Clic en **Deploy**.
5. Cuando termine, te dará una URL tipo `https://portal-jugador-loteria-xxx.vercel.app`. Ahí está el proyecto en la web.

#### Paso 4A.3: Desplegar desde la terminal (con CLI)

En la carpeta del proyecto:

```bash
vercel
```

Sigue las preguntas (proyecto nuevo, configuración por defecto). Al final te dará la URL del despliegue.

---

### Opción B: Netlify

#### Paso 4B.1: Cuenta

- Entra en [netlify.com](https://www.netlify.com) y crea cuenta (con GitHub es rápido).

#### Paso 4B.2: Desplegar con “Drag and drop”

1. En tu PC, genera el build: `npm run build`.
2. En Netlify: **Sites** → **Add new site** → **Deploy manually**.
3. Arrastra la carpeta **`dist`** (la que generó `npm run build`) a la zona de “Drag and drop”.
4. Netlify publicará el sitio y te dará una URL tipo `https://random-name-xxx.netlify.app`.

Si usas **Git** (recomendado para actualizaciones):

1. **Add new site** → **Import an existing project**.
2. Conecta GitHub y elige el repositorio.
3. **Build command:** `npm run build`.  
   **Publish directory:** `dist`.  
   Si creaste `netlify.toml`, Netlify usará esos valores.
4. **Deploy site**. Cada vez que hagas push a la rama principal, se volverá a desplegar.

---

### Opción C: GitHub Pages

#### Paso 4C.1: Base path en Vite

En `vite.config.ts` añade `base` con el nombre de tu repositorio (ej. si el repo es `loteria-portal`, la URL será `usuario.github.io/loteria-portal`):

```ts
export default defineConfig({
  base: '/loteria-portal/',   // Sustituye por el nombre de tu repo
  plugins: [react()],
  // ... resto
})
```

Ajusta `base` al nombre real del repositorio en GitHub.

#### Paso 4C.2: Instalar y configurar gh-pages

```bash
npm install --save-dev gh-pages
```

En `package.json` añade:

```json
"scripts": {
  "dev": "vite",
  "build": "tsc && vite build",
  "preview": "vite preview",
  "deploy": "npm run build && gh-pages -d dist"
}
```

(Usa el mismo `build` que tengas: con o sin `tsc` según hayas elegido en Fase 1.)

#### Paso 4C.3: Subir el sitio a GitHub Pages

1. Crea un repositorio en GitHub y sube tu código (si no lo has hecho).
2. En GitHub: **Settings** del repo → **Pages** → **Source**: “Deploy from a branch”.
3. Branch: `gh-pages`, carpeta: `/ (root)`. Save.
4. En tu PC, en la carpeta del proyecto:

```bash
npm run deploy
```

5. Tras unos minutos, el sitio estará en `https://tu-usuario.github.io/loteria-portal/` (o el nombre de repo que hayas puesto en `base`).

---

## Fase 5: Después de subir a la web

### Paso 5.1: Probar todas las rutas

Abre la URL que te haya dado el servicio y prueba:

- `/` (redirección a dashboard o login).
- `/login` (jugador).
- `/cajero/login` (cajero).
- `/admin/login` (admin).

Comprueba que al navegar y recargar la página no salga 404 (gracias a la configuración de rewrites/redirects).

### Paso 5.2: Dominio propio (opcional)

- **Vercel / Netlify:** en la configuración del sitio hay “Domain” / “Add custom domain”. Añades tu dominio y sigues las instrucciones (DNS).
- **GitHub Pages:** en Settings → Pages puedes usar un dominio personalizado y configurar CNAME/DNS según la ayuda de GitHub.

### Paso 5.3: Cuando tengas backend (API)

1. Crea tu API (Node, Python, etc.) y alójala (Vercel, Railway, Render, etc.).
2. En el proyecto frontend crea un archivo `.env.production` (y no lo subas a Git si tiene secretos). Ejemplo:

```env
VITE_API_URL=https://tu-api.ejemplo.com
```

3. En el código usa `import.meta.env.VITE_API_URL` para llamar a la API.
4. Vuelve a desplegar el frontend (Vercel/Netlify lo harán solos si usas Git).

---

## Resumen rápido (mínimo para verlo en la web)

1. **Build:** en la raíz del proyecto ejecuta `npm run build` (y si hace falta usa temporalmente `"build": "vite build"` para que no bloquee TypeScript).
2. **SPA:** crea `vercel.json` (o `public/_redirects` / `netlify.toml`) como en Fase 3.
3. **Subir:**  
   - **Vercel:** conectar repo en vercel.com/new o usar `vercel` en la terminal.  
   - **Netlify:** arrastrar la carpeta `dist` o conectar el repo y poner build `npm run build` y publish `dist`.
4. **Probar:** abrir la URL que te den y probar `/login`, `/admin/login`, `/cajero/login` y la navegación.

Con esto el proyecto queda **completo en la web** desde el punto de vista del frontend. Los datos seguirán siendo por navegador (localStorage) hasta que conectes un backend real.
