# Portal de Jugador – Banca de Lotería

Aplicación web con **3 paneles** que comparten la misma base de datos (localStorage):

- **Jugador**: `/login` → apostar, tickets, movimientos, recargas, perfil.
- **Cajero**: `/cajero/login` → jugadores, recargas, ventas, reportes.
- **Admin**: `/admin/login` → usuarios (jugadores/cajeros), loterías, tickets, reportes, auditoría, financiero, restricciones.

La información se sincroniza entre los tres: lo que hace Admin o Cajero (crear jugador, recarga, ajuste) se ve en los demás paneles, y lo que hace el Jugador (apuesta, cancelar ticket) se refleja en Cajero y Admin.

## Cómo correr en local

```bash
npm install
npm run dev
```

Abre [http://localhost:8765](http://localhost:8765). Para Admin: [http://localhost:8765/admin/login](http://localhost:8765/admin/login). Para Cajero: [http://localhost:8765/cajero/login](http://localhost:8765/cajero/login).

## Cómo hacerlo público

Ver **[DEPLOY.md](./DEPLOY.md)** para desplegar en Vercel o Netlify y los pasos que debes hacer tú.

## Estructura

- `src/` – frontend React (Vite, TypeScript, Tailwind).
- `backend/` – API NestJS + Prisma (opcional; la app puede funcionar solo con datos en localStorage).
- `src/utils/storageSync.ts` – utilidades para que los 3 paneles lean/escriban los mismos datos.
