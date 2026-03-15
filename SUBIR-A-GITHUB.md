# Cómo subir este proyecto a GitHub

## Paso 1: Crear el repositorio en GitHub

1. Entra en **https://github.com** e inicia sesión.
2. Clic en el **+** (arriba derecha) → **New repository**.
3. **Repository name**: por ejemplo `portal-jugador-loteria` (o el nombre que quieras).
4. Elige **Public**.
5. **No** marques "Add a README" ni "Add .gitignore" (ya tienes archivos en tu PC).
6. Clic en **Create repository**.

Te saldrá una página con la URL del repo, algo como:
`https://github.com/TU_USUARIO/portal-jugador-loteria.git`

---

## Paso 2: Abrir terminal en la carpeta del proyecto

Abre **PowerShell** o **CMD** y ve a la carpeta del proyecto:

```powershell
cd "c:\Users\river\OneDrive\Desktop\loteria 2 portal de jugador"
```

---

## Paso 3: Configurar Git (solo la primera vez en tu PC)

Si nunca has usado Git en esta computadora, ejecuta una vez (con tu nombre y email de GitHub):

```powershell
git config --global user.email "tu-email@ejemplo.com"
git config --global user.name "Tu Nombre"
```

## Paso 4: Inicializar Git y hacer el primer commit

En la carpeta del proyecto:

```powershell
git add .
git commit -m "Primer commit - Portal Jugador, Cajero y Admin"
```

(El `git init` ya se hizo; si trabajas en otra PC o borraste la carpeta `.git`, ejecuta antes `git init`.)

---

## Paso 5: Conectar con tu repo de GitHub y subir

Sustituye `TU_USUARIO` y `portal-jugador-loteria` por tu usuario de GitHub y el nombre del repo que creaste.

```powershell
git remote add origin https://github.com/TU_USUARIO/portal-jugador-loteria.git
git branch -M main
git push -u origin main
```

Si GitHub te pide **usuario y contraseña**:
- Usuario: tu usuario de GitHub.
- Contraseña: ya **no** se usa la contraseña normal; tienes que usar un **Personal Access Token (PAT)**.
  - GitHub → Settings → Developer settings → Personal access tokens → Generate new token.
  - Marca al menos `repo`.
  - Copia el token y úsalo como “contraseña” cuando `git push` te lo pida.

---

## Resumen rápido

| Paso | Qué hacer |
|------|-----------|
| 1 | Crear repo en GitHub (vacío, sin README) |
| 2 | Abrir terminal en la carpeta del proyecto |
| 3 | Configurar nombre/email con `git config --global user.email` y `user.name` (solo primera vez) |
| 4 | `git add .` → `git commit -m "Primer commit"` |
| 5 | `git remote add origin https://github.com/TU_USUARIO/NOMBRE-REPO.git` |
| 6 | `git branch -M main` → `git push -u origin main` |

Después de esto, tu código estará en GitHub y podrás conectar Vercel o Netlify a ese repositorio.
