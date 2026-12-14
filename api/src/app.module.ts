import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AvisosModule } from './avisos/avisos.module.js';
import { ConsumosModule } from './consumos/consumos.module.js';
import { CuentasModule } from './cuentas/cuentas.controller.js';
import { PagosModule } from './pagos/pagos.module.js';
import { PersonasModule } from './personas/personas.module.js';
import { SaldosModule } from './saldos/saldos.module.js';
import { VencimientosModule } from './vencimientos/vencimientos.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        url: config.getOrThrow<string>('DATABASE_URL'),
        autoLoadEntities: true,
        // Cómodo para arrancar. Antes de producción, pasar a migraciones de TypeORM.
        synchronize: config.get('DB_SYNC', 'true') === 'true',
      }),
    }),
    PersonasModule,
    CuentasModule,
    ConsumosModule,
    VencimientosModule,
    PagosModule,
    SaldosModule,
    AvisosModule,
  ],
})
export class AppModule {}
