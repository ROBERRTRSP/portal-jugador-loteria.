# Backend – Banca de Lotería Dominicana

API NestJS para el sistema de banca de lotería (paneles admin, cajero, jugador).

## Stack

- NestJS, Prisma, PostgreSQL
- JWT, bcrypt, class-validator, class-transformer
- ConfigModule, Swagger

## Cómo correr

1. **Dependencias**
   ```bash
   npm install
   ```

2. **Variables de entorno**  
   Copiar `.env.example` a `.env` y ajustar `DATABASE_URL` y `JWT_SECRET`.

3. **Base de datos**
   ```bash
   npx prisma migrate dev
   npx prisma db seed
   ```

4. **Servidor**
   ```bash
   npm run start:dev
   ```

- API: `http://localhost:3000/api`
- Swagger: `http://localhost:3000/api/docs`

## Usuario inicial (seed)

- Email: `admin@banca.local`
- Password: `admin123`

## Scripts

- `npm run start:dev` – desarrollo con watch
- `npm run build` – compilar
- `npm run prisma:generate` – generar cliente Prisma
- `npm run prisma:migrate` – migraciones
- `npm run prisma:seed` – ejecutar seed
- `npm run prisma:studio` – Prisma Studio
