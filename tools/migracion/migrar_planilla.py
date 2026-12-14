#!/usr/bin/env python3
"""
Migra una hoja mensual de la planilla "Deudas" a la API de vencimientos.

Uso:
  # 1. Exportar la planilla desde Google Sheets como .xlsx
  # 2. Ver qué se va a cargar (no toca nada):
  python3 migrar_planilla.py Deudas2026.xlsx --hoja Diciembre --periodo 2026-12
  # 3. Cargar en la API y validar contra la fila TOTAL de la hoja:
  python3 migrar_planilla.py Deudas2026.xlsx --hoja Diciembre --periodo 2026-12 --api http://localhost:3000/api

Qué toma de la hoja:
  - Personas: fila 1, columnas B..H.
  - Tarjetas: filas de la columna A cuyo valor en B es un =SUM(...) (Mastercard Nación, Santander, etc.).
  - Consumos: cada fila con montos debajo de una tarjeta. "(n/m)" en el nombre se convierte en cuotas.
    Las filas antes de la primera tarjeta van a la cuenta "Gastos varios".
  - Pagos: fila PAGO. Saldo anterior: fila 5 (arrastre del mes previo), como ajuste en el mes anterior.
  - Recurrencias: bloque "Pagadas / A pagar" (columnas K..M) que no sea una tarjeta.
Requiere openpyxl.
"""
import argparse
import datetime as dt
import json
import re
import sys
import urllib.request

import openpyxl

FILA_PERSONAS, FILA_TOTAL, FILA_PAGO, FILA_ARRASTRE = 1, 3, 4, 5
COL_PRIMERA_PERSONA, COL_ULTIMA_PERSONA = 2, 8  # B..H
RE_CUOTA = re.compile(r"^(.*?)\s*\((\d+)\s*/\s*(\d+)\)\s*$")


def centavos(valor):
    return int(round(float(valor) * 100))


def mes_anterior(periodo):
    a, m = map(int, periodo.split("-"))
    t = a * 12 + (m - 1) - 1
    return f"{t // 12}-{t % 12 + 1:02d}"


def es_numero(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool)


def leer_hoja(ruta, hoja, periodo):
    formulas = openpyxl.load_workbook(ruta, data_only=False)[hoja]
    valores = openpyxl.load_workbook(ruta, data_only=True)[hoja]

    personas = {}
    for c in range(COL_PRIMERA_PERSONA, COL_ULTIMA_PERSONA + 1):
        nombre = valores.cell(FILA_PERSONAS, c).value
        if isinstance(nombre, str) and nombre.strip():
            personas[c] = nombre.strip()

    def montos_fila(r):
        return {
            personas[c]: centavos(valores.cell(r, c).value)
            for c in personas
            if es_numero(valores.cell(r, c).value) and centavos(valores.cell(r, c).value) != 0
        }

    plan = {
        "periodo": periodo,
        "personas": [{"nombre": n, "esYo": c == COL_PRIMERA_PERSONA} for c, n in personas.items()],
        "cuentas": [{"nombre": "Gastos varios", "tipo": "otro"}],
        "consumos": [],
        "pagos": [],
        "recurrencias": [],
        "totales_planilla": montos_fila(FILA_TOTAL),
    }

    cuenta_actual = "Gastos varios"
    for r in range(FILA_ARRASTRE + 1, formulas.max_row + 1):
        etiqueta = valores.cell(r, 1).value
        formula_b = formulas.cell(r, 2).value
        if isinstance(etiqueta, str) and isinstance(formula_b, str) and formula_b.upper().startswith("=SUM("):
            cuenta_actual = etiqueta.strip()
            plan["cuentas"].append({"nombre": cuenta_actual, "tipo": "tarjeta"})
            continue
        montos = montos_fila(r)
        if not montos:
            continue
        concepto = str(etiqueta).strip() if etiqueta else f"Fila {r}"
        m = RE_CUOTA.match(concepto)
        cuota, total = (int(m.group(2)), int(m.group(3))) if m else (1, 1)
        concepto = m.group(1).strip() if m else concepto
        signos = {v > 0 for v in montos.values()}
        grupos = [montos] if len(signos) == 1 else [{p: v} for p, v in montos.items()]
        for grupo in grupos:
            por_cuota = -sum(grupo.values())  # en la hoja un gasto es negativo
            plan["consumos"].append({
                "cuenta": cuenta_actual,
                "concepto": concepto,
                "fila": r,
                "cuotaInicial": cuota,
                "cuotasTotal": total,
                "montoPorCuotaCentavos": por_cuota,
                "reparto": {p: abs(v) for p, v in grupo.items()},
            })

    for persona, monto in montos_fila(FILA_PAGO).items():
        plan["pagos"].append({"persona": persona, "periodo": periodo, "montoCentavos": monto, "nota": "PAGO (planilla)"})
    for persona, monto in montos_fila(FILA_ARRASTRE).items():
        plan["pagos"].append({"persona": persona, "periodo": mes_anterior(periodo), "montoCentavos": monto, "nota": "Saldo inicial (planilla)"})

    tarjetas = {c["nombre"].lower() for c in plan["cuentas"]}
    for r in range(FILA_PAGO, formulas.max_row + 1):
        nombre = valores.cell(r, 11).value  # K
        if not isinstance(nombre, str) or not nombre.strip():
            continue
        if nombre.strip().lower().startswith("pagos a realizar"):
            break
        f_monto = formulas.cell(r, 12).value  # L
        # Las filas que apuntan al subtotal de una tarjeta (=B18, =B27...) son resúmenes, no servicios.
        if isinstance(f_monto, str) and re.fullmatch(r"=B\d+", f_monto.strip()):
            continue
        if nombre.strip().lower() in tarjetas:
            continue
        monto = valores.cell(r, 12).value
        fecha = valores.cell(r, 13).value  # M
        plan["recurrencias"].append({
            "concepto": nombre.strip(),
            "dia": fecha.day if isinstance(fecha, dt.datetime) else 10,
            "desde": periodo,
            "montoEstimadoCentavos": -centavos(monto) if es_numero(monto) else None,
        })
    return plan


def llamar(api, metodo, ruta, cuerpo=None):
    req = urllib.request.Request(
        f"{api}{ruta}",
        method=metodo,
        data=json.dumps(cuerpo).encode() if cuerpo is not None else None,
        headers={"content-type": "application/json"},
    )
    with urllib.request.urlopen(req) as res:
        return json.loads(res.read() or "null")


def cargar(plan, api):
    periodo = plan["periodo"]
    ids_persona = {p["nombre"]: llamar(api, "POST", "/personas", p)["id"] for p in plan["personas"]}
    ids_cuenta = {c["nombre"]: llamar(api, "POST", "/cuentas", c)["id"] for c in plan["cuentas"]}
    for c in plan["consumos"]:
        llamar(api, "POST", "/consumos", {
            "cuentaId": ids_cuenta[c["cuenta"]],
            "concepto": c["concepto"],
            "fecha": f"{periodo}-01",
            "montoTotalCentavos": c["montoPorCuotaCentavos"] * c["cuotasTotal"],
            "cuotasTotal": c["cuotasTotal"],
            "cuotaInicial": c["cuotaInicial"],
            "primerPeriodo": periodo,
            "reparto": {"tipo": "partes", "personas": [
                {"personaId": ids_persona[p], "partes": peso} for p, peso in c["reparto"].items()
            ]},
        })
    for p in plan["pagos"]:
        llamar(api, "POST", "/pagos", {
            "personaId": ids_persona[p["persona"]],
            "fecha": f"{p['periodo']}-01",
            "periodo": p["periodo"],
            "montoCentavos": p["montoCentavos"],
            "nota": p["nota"],
        })
    for r in plan["recurrencias"]:
        llamar(api, "POST", "/recurrencias", {k: v for k, v in r.items() if v is not None})
    llamar(api, "POST", f"/vencimientos/generar/{periodo}")

    # Validación: el saldo de cada persona (menos "Yo") tiene que dar igual que la fila TOTAL.
    diferencias = []
    for s in llamar(api, "GET", f"/saldos?periodo={periodo}"):
        nombre = s["persona"]["nombre"]
        esperado = plan["totales_planilla"].get(nombre, 0)
        if abs(s["saldoCentavos"] - esperado) > 1:
            diferencias.append((nombre, esperado, s["saldoCentavos"]))
    return diferencias


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("xlsx")
    ap.add_argument("--hoja", required=True)
    ap.add_argument("--periodo", required=True, help="AAAA-MM")
    ap.add_argument("--api", help="URL base de la API, ej. http://localhost:3000/api")
    ap.add_argument("--json", action="store_true", help="Imprimir el plan completo")
    args = ap.parse_args()

    plan = leer_hoja(args.xlsx, args.hoja, args.periodo)
    if args.json:
        json.dump(plan, sys.stdout, ensure_ascii=False, indent=2)
        print()
    pendientes = [c for c in plan["consumos"] if c["cuotaInicial"] < c["cuotasTotal"]]
    print(f"Personas: {len(plan['personas'])} · Cuentas: {len(plan['cuentas'])} · "
          f"Consumos: {len(plan['consumos'])} ({len(pendientes)} con cuotas pendientes) · "
          f"Pagos/ajustes: {len(plan['pagos'])} · Recurrencias: {len(plan['recurrencias'])}")
    if args.api:
        diferencias = cargar(plan, args.api)
        if diferencias:
            print("No coinciden con la fila TOTAL:")
            for nombre, esperado, obtenido in diferencias:
                print(f"  {nombre}: planilla {esperado / 100:.2f} · app {obtenido / 100:.2f}")
            sys.exit(1)
        print("Saldos por persona iguales a la fila TOTAL de la planilla.")


if __name__ == "__main__":
    main()
