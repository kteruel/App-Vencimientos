import { Injectable, Logger, Module, Post, Controller } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron } from '@nestjs/schedule';
import { periodoDe, sumarMeses } from '../dominio/periodo.js';
import { VencimientosModule } from '../vencimientos/vencimientos.module.js';
import { VencimientosService } from '../vencimientos/vencimientos.service.js';
import { LogNotificador, Notificador, TelegramNotificador } from './notificador.js';

@Injectable()
export class AvisosService {
  private readonly log = new Logger(AvisosService.name);

  constructor(
    private readonly vencimientos: VencimientosService,
    private readonly notificador: Notificador,
  ) {}

  /** Todos los días a las 9 (hora de Buenos Aires): genera el mes y avisa lo que corresponde. */
  @Cron('0 9 * * *', { timeZone: 'America/Argentina/Buenos_Aires' })
  async correr() {
    const actual = periodoDe(new Date());
    await this.vencimientos.generarPeriodo(actual);
    await this.vencimientos.generarPeriodo(sumarMeses(actual, 1));
    const pendientes = await this.vencimientos.paraAvisar();
    if (pendientes.length === 0) return { avisados: 0 };
    await this.notificador.enviar(pendientes);
    await this.vencimientos.marcarAvisado(pendientes.map((v) => v.id));
    this.log.log(`Avisé ${pendientes.length} vencimientos`);
    return { avisados: pendientes.length };
  }
}

@Controller('avisos')
export class AvisosController {
  constructor(private readonly avisos: AvisosService) {}

  /** Para probar sin esperar al cron. */
  @Post('correr') correr() {
    return this.avisos.correr();
  }
}

@Module({
  imports: [VencimientosModule],
  controllers: [AvisosController],
  providers: [
    AvisosService,
    {
      provide: Notificador,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const token = config.get<string>('TELEGRAM_BOT_TOKEN');
        const chatId = config.get<string>('TELEGRAM_CHAT_ID');
        return token && chatId ? new TelegramNotificador(token, chatId) : new LogNotificador();
      },
    },
  ],
})
export class AvisosModule {}
