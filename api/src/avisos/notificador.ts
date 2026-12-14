import { Injectable, Logger } from '@nestjs/common';
import { Vencimiento } from '../vencimientos/vencimiento.entity.js';

export abstract class Notificador {
  abstract enviar(vencimientos: Vencimiento[]): Promise<void>;
}

const formato = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });

export function textoAviso(vencimientos: Vencimiento[]): string {
  const lineas = vencimientos.map((v) => {
    const monto = v.montoEstimadoCentavos != null ? ` · ${formato.format(v.montoEstimadoCentavos / 100)}` : '';
    return `• ${v.concepto}: vence ${v.fechaVencimiento.split('-').reverse().join('/')}${monto}`;
  });
  return ['Vencimientos para pagar:', ...lineas].join('\n');
}

/** Por defecto solo loguea. Sirve en desarrollo. */
@Injectable()
export class LogNotificador extends Notificador {
  private readonly log = new Logger('Avisos');
  async enviar(vencimientos: Vencimiento[]) {
    this.log.log(textoAviso(vencimientos));
  }
}

/** Manda el aviso por un bot de Telegram (TELEGRAM_BOT_TOKEN y TELEGRAM_CHAT_ID). */
@Injectable()
export class TelegramNotificador extends Notificador {
  constructor(
    private readonly token: string,
    private readonly chatId: string,
  ) {
    super();
  }

  async enviar(vencimientos: Vencimiento[]) {
    const res = await fetch(`https://api.telegram.org/bot${this.token}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: this.chatId, text: textoAviso(vencimientos) }),
    });
    if (!res.ok) throw new Error(`Telegram respondió ${res.status}`);
  }
}
