# Estructura de carpetas del backend

```
src/
  main.ts
  app.module.ts

  config/
    app.config.ts
    auth.config.ts
    database.config.ts

  prisma/
    prisma.module.ts
    prisma.service.ts

  common/
    decorators/
      current-user.decorator.ts
      roles.decorator.ts
      public.decorator.ts
    guards/
      jwt-auth.guard.ts
      roles.guard.ts
    interfaces/
      jwt-payload.interface.ts
      current-user.interface.ts
    enums/
      role.enum.ts
      user-status.enum.ts
      ticket-status.enum.ts
    dto/
      pagination.dto.ts
    utils/
      normalize-bet.util.ts
    constants/
      public-key.constant.ts

  modules/
    auth/
      auth.module.ts
      auth.controller.ts
      auth.service.ts
      dto/
        login.dto.ts
        change-password.dto.ts
      strategies/
        jwt.strategy.ts

    users/
      users.module.ts
      users.controller.ts
      users.service.ts
      dto/
        create-user.dto.ts
        update-user.dto.ts

    roles/
      roles.module.ts
      roles.controller.ts
      roles.service.ts

    cashiers/
      cashiers.module.ts
      cashiers.controller.ts
      cashiers.service.ts
      dto/
        create-cashier.dto.ts
        update-cashier.dto.ts
        update-cashier-status.dto.ts
        update-cashier-commission.dto.ts

    players/
      players.module.ts
      players.controller.ts
      players.service.ts
      dto/
        create-player.dto.ts
        update-player.dto.ts

    lotteries/
      lotteries.module.ts
      lotteries.controller.ts
      lotteries.service.ts
      dto/
        create-lottery.dto.ts
        update-lottery.dto.ts
        create-lottery-schedule.dto.ts
        update-schedule.dto.ts

    bet-types/
      bet-types.module.ts
      bet-types.controller.ts
      bet-types.service.ts
      dto/
        create-bet-type.dto.ts
        update-bet-type.dto.ts

    payout-configs/
      payout-configs.module.ts
      payout-configs.controller.ts
      payout-configs.service.ts
      dto/
        create-payout-config.dto.ts
        update-payout-config.dto.ts

    tickets/
      tickets.module.ts
      tickets.controller.ts
      tickets.service.ts
      dto/
        create-ticket.dto.ts
        create-ticket-item.dto.ts

    audit/
      audit.module.ts
      audit.service.ts

prisma/
  schema.prisma
  seed.ts
```
