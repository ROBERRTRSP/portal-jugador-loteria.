# Cómo hacer el proyecto público (despliegue)

Pasos para publicar el **Portal de Jugador / Banca de Lotería** en internet.

---

## TU PARTE (pasos que debes hacer tú)

1. **Build**: en la raíz ejecuta `npm run build`. Si falla por errores de TypeScript, usa **`npm run build:deploy`** (solo genera `dist` sin comprobar tipos). En Vercel/Netlify puedes poner como comando de build: `npm run build:deploy` si hace falta.
2. **Subir el código a GitHub**: crea un repositorio, haz commit de todo (excepto `node_modules`, `dist`, `.env`) y haz push. Así podrás conectar Vercel/Netlify con el repo.
3. **Desplegar**: entra en [vercel.com](https://vercel.com) o [netlify.com](https://netlify.com), conecta tu repositorio, configura build = `npm run build` y publish = `dist`, y despliega.
4. **Hacer el repo público** (opcional): en GitHub → Settings → Danger Zone → Change repository visibility → Public.

Los **3 paneles** (Jugador, Cajero, Admin) están en la misma app y comparten datos vía `localStorage`; al desplegar, todos usan la misma URL (ej. `/login`, `/cajero/login`, `/admin/login`).

---

## 1. Frontend (portal web) – Vercel o Netlify

El frontend ya está configurado para desplegarse como SPA.

### Opción A: Vercel

1. Crea una cuenta en [vercel.com](https://vercel.com) (con GitHub si quieres).
2. Instala Vercel CLI (opcional): `npm i -g vercel`
3. En la raíz del proyecto:
   ```bash
   cd "c:\Users\river\OneDrive\Desktop\loteria 2 portal de jugador"
   npm run build
   ```
4. En [vercel.com/new](https://vercel.com/new):
   - Importa el repositorio Git del proyecto (o sube la carpeta).
   - **Root Directory**: deja la raíz (donde está `package.json` y `vite.config.ts`).
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - Despliega.

Tu app quedará en una URL como: `https://portal-jugador-loteria.vercel.app`

### Opción B: Netlify

1. Cuenta en [netlify.com](https://netlify.com).
2. **Add new site → Import an existing project** (conecta Git o arrastra la carpeta).
3. Configuración (el `netlify.toml` ya lo define):
   - Build command: `npm run build`
   - Publish directory: `dist`
4. Despliega.

URL tipo: `https://nombre-proyecto.netlify.app`

---

## 2. Backend (API) – opcional

Si más adelante quieres que el portal use la API real (NestJS + Prisma):

1. **Base de datos**: Crea una base PostgreSQL en [Neon](https://neon.tech), [Supabase](https://supabase.com) o [Railway](https://railway.app).
2. **Hosting del backend**: Por ejemplo en [Railway](https://railway.app) o [Render](https://render.com):
   - Proyecto nuevo → servicio Node.
   - Root: `backend`
   - Build: `npm install && npx prisma generate && npm run build`
   - Start: `npm run start:prod`
   - Variables de entorno: `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN` (pon la URL de tu frontend en Vercel/Netlify).
3. En el frontend, configura la URL del API (cuando la uses):
   - Crea `.env` en la raíz con: `VITE_API_URL=https://tu-api.railway.app/api`
   - En el código, usa `import.meta.env.VITE_API_URL` como base para las peticiones.

---

## 3. Repositorio público (GitHub)

Para que el código sea público:

1. Crea un repo en GitHub (por ejemplo `portal-jugador-loteria`).
2. No subas archivos sensibles: mantén `.env` en `.gitignore` y usa `.env.example` como plantilla.
3. En **Settings → Danger Zone** puedes cambiar el repo a **Public**.

---

## Resumen rápido

| Qué quieres           | Dónde / Cómo                                      |
|-----------------------|----------------------------------------------------|
| App web en internet   | Vercel o Netlify (frontend) → ver paso 1           |
| API en internet       | Railway / Render + PostgreSQL → ver paso 2         |
| Código público        | Repo GitHub en Public → ver paso 3                 |

Con solo el **paso 1** ya puedes tener la app pública en una URL; el backend es opcional si por ahora usas datos en localStorage/demo.
