import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const roles = await Promise.all([
    prisma.role.upsert({
      where: { slug: 'admin' },
      update: {},
      create: { name: 'Administrador', slug: 'admin', description: 'Acceso total al sistema' },
    }),
    prisma.role.upsert({
      where: { slug: 'supervisor' },
      update: {},
      create: { name: 'Supervisor', slug: 'supervisor', description: 'Supervisión de cajeros y jugadores' },
    }),
    prisma.role.upsert({
      where: { slug: 'cashier' },
      update: {},
      create: { name: 'Cajero', slug: 'cashier', description: 'Venta de tickets y atención a jugadores' },
    }),
    prisma.role.upsert({
      where: { slug: 'player' },
      update: {},
      create: { name: 'Jugador', slug: 'player', description: 'Portal de jugador' },
    }),
  ]);

  const adminRole = roles[0];
  const passwordHash = await bcrypt.hash('admin123', 10);

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@banca.local' },
    update: {},
    create: {
      email: 'admin@banca.local',
      passwordHash,
      roleId: adminRole.id,
      status: 'active',
    },
  });

  const betTypes = await Promise.all([
    prisma.betType.upsert({
      where: { slug: 'quiniela' },
      update: {},
      create: {
        slug: 'quiniela',
        name: 'Quiniela',
        numbersCount: 1,
        minAmountPts: 0,
        maxAmountPts: 100000,
        isActive: true,
      },
    }),
    prisma.betType.upsert({
      where: { slug: 'pale' },
      update: {},
      create: {
        slug: 'pale',
        name: 'Palé',
        numbersCount: 2,
        minAmountPts: 0,
        maxAmountPts: 50000,
        isActive: true,
      },
    }),
    prisma.betType.upsert({
      where: { slug: 'tripleta' },
      update: {},
      create: {
        slug: 'tripleta',
        name: 'Tripleta',
        numbersCount: 3,
        minAmountPts: 0,
        maxAmountPts: 25000,
        isActive: true,
      },
    }),
    prisma.betType.upsert({
      where: { slug: 'superpale' },
      update: {},
      create: {
        slug: 'superpale',
        name: 'Super Palé',
        numbersCount: 2,
        minAmountPts: 0,
        maxAmountPts: 30000,
        isActive: true,
      },
    }),
  ]);

  const lotteries = await Promise.all([
    prisma.lottery.upsert({
      where: { code: 'LEIDSA' },
      update: {},
      create: { name: 'Leidsa', code: 'LEIDSA', isActive: true },
    }),
    prisma.lottery.upsert({
      where: { code: 'LOTEKA' },
      update: {},
      create: { name: 'Loteka', code: 'LOTEKA', isActive: true },
    }),
    prisma.lottery.upsert({
      where: { code: 'NACIONAL' },
      update: {},
      create: { name: 'Nacional', code: 'NACIONAL', isActive: true },
    }),
  ]);

  const validFrom = new Date('2025-01-01');
  const multipliers: Record<string, number> = {
    quiniela: 15,
    pale: 150,
    tripleta: 1000,
    superpale: 75,
  };
  const existingPayoutCount = await prisma.payoutConfig.count();
  if (existingPayoutCount === 0) {
    for (const bt of betTypes) {
      const mult = multipliers[bt.slug] ?? 15;
      for (const lot of lotteries) {
        await prisma.payoutConfig.create({
          data: {
            betTypeId: bt.id,
            lotteryId: lot.id,
            variant: 'default',
            multiplier: mult,
            isActive: true,
            validFrom,
            validTo: null,
          },
        });
      }
      await prisma.payoutConfig.create({
        data: {
          betTypeId: bt.id,
          lotteryId: null,
          variant: 'default',
          multiplier: mult,
          isActive: true,
          validFrom,
          validTo: null,
        },
      });
    }
  }

  console.log('Seed OK: roles', roles.length, 'admin', adminUser.email, 'betTypes', betTypes.length, 'lotteries', lotteries.length);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
