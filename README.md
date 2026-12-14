# App de vencimientos

Reemplazo de la planilla "Deudas" por una app propia: vencimientos con avisos, tarjetas con cuotas,
reparto de gastos entre personas y saldo de cada una mes a mes.

- `api/`: NestJS 12 + TypeORM + Postgres.
- `web/`: Angular 22 + Ionic 9 (standalone), pensada como PWA y después APK con Capacitor.
- `tools/migracion/`: script que pasa una hoja de la planilla a la API y valida los saldos.

## Arrancar en local

```bash
docker compose up -d                       # Postgres en el 5432
cd api && cp .env.example .env && npm install && npm run start:dev   # http://localhost:3000/api
cd web && npm install && npm start         # http://localhost:4200
```

Los dos `package.json` usan `legacy-peer-deps` (en `.npmrc`) porque npm 10 falla resolviendo
algunos peers de Nest 12 / Ionic 9.

## Migrar la planilla

1. En Google Sheets: Archivo > Descargar > .xlsx.
2. Con la API levantada:

```bash
python3 tools/migracion/migrar_planilla.py Deudas2026.xlsx --hoja Diciembre --periodo 2026-12            # muestra qué carga
python3 tools/migracion/migrar_planilla.py Deudas2026.xlsx --hoja Diciembre --periodo 2026-12 --api http://localhost:3000/api
```

Carga personas, tarjetas, consumos (con las cuotas que faltan), pagos, el saldo que arrastra cada persona
y los servicios del bloque "Pagadas / A pagar". Al final compara el saldo de cada persona con la fila TOTAL
de la hoja. Con Diciembre 2026 da igual para todas.

## API

| Método | Ruta | Para qué |
|---|---|---|
| GET/POST | `/api/personas` | Personas (una con `esYo: true`) |
| GET/POST | `/api/cuentas`, `/api/ubicaciones` | Tarjetas, servicios, casas |
| POST | `/api/consumos` | Consumo con N cuotas y reparto entre personas |
| GET | `/api/consumos/cuotas?periodo=` / `/resumen?periodo=` | Cuotas del mes / total por tarjeta |
| GET/POST | `/api/recurrencias` | Servicios y suscripciones mensuales |
| POST | `/api/vencimientos/generar/:periodo` | Genera los vencimientos del mes (idempotente) |
| GET | `/api/vencimientos/proximos?dias=30` | Vencidos y próximos |
| POST/DELETE | `/api/vencimientos/:id/pagar` | Marcar o desmarcar pagado |
| GET/POST | `/api/pagos` | Pagos de personas (negativo = ajuste) |
| GET | `/api/saldos?periodo=` | Cuánto debe cada persona |
| POST | `/api/avisos/correr` | Corre los avisos ya (el cron corre a las 9) |

Montos siempre en centavos (enteros). Periodos en `AAAA-MM`.

## Orden de trabajo sugerido

1. **Hecho:** modelo, lógica de cuotas, reparto y saldos con tests (`npm test` en `api/`), endpoints, migración de una hoja.
2. Front: completar las 4 pestañas (Inicio, Mes, Consumo, Personas) y sumar ABM de cuentas y recurrencias.
3. Auth: Google sign-in con un solo mail permitido (guard en Nest + login en Ionic).
4. Avisos: crear el bot de Telegram y cargar token y chat en `.env` (o cambiar a push con FCM).
5. Deploy: API + Postgres (Railway, Render, Fly.io o servidor propio) y la web como PWA.
6. Pasar de `DB_SYNC=true` a migraciones de TypeORM antes de cargar datos reales.
