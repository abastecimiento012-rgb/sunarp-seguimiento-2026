#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Publica la base de consulta SUNARP desde un Excel LOCAL. Requiere Python, openpyxl y GitHub CLI.
NO sube el archivo XLSX ni guarda contraseñas o tokens en el repositorio.
"""
from __future__ import annotations

import base64
import json
import re
import shutil
import subprocess
import sys
import tempfile
from datetime import date, datetime, timedelta
from decimal import Decimal, InvalidOperation
from pathlib import Path

REPO = "abastecimiento012-rgb/sunarp-seguimiento-2026"
DEST = "datos.json"
COLUMNAS = {
    "B":"id","C":"descripcion","D":"procedimiento","E":"pac","F":"itemCMN",
    "G":"clasificador","H":"meta","I":"especialista","J":"area","K":"cuantia",
    "L":"inversion","M":"cui","N":"estado","O":"observaciones",
    "P":"plazoEntrega","Q":"relacionHosting","R":"contratoVigente",
    "S":"contratista","T":"vencimiento","U":"naturaleza",
    "V":"estadoNueva","W":"documentosRequerimiento","X":"fechaRequerimiento",
    "Y":"compatibilizacion","Z":"informeSoftware","AA":"modalidadContratacion",
    "AB":"fechaConvocatoria","AC":"fechaBuenaPro","AD":"fechaConsentimiento",
    "AE":"plazoDocumentos","AF":"fechaFirma","AG":"primerDevengado",
    "AH":"detallePagos","AI":"saldoContrato","AJ":"ccp2026","AK":"montoCCP2026",
    "AL":"prevision2027","AM":"montoPrevision2027","AN":"prevision2028",
    "AO":"montoPrevision2028","AP":"prevision2029","AQ":"montoPrevision2029",
    "AR":"prevision2030","AS":"montoPrevision2030","AT":"montoAdelanto",
    "AU":"montoAdjudicado","AV":"numeroContrato","AW":"fechaSuscripcion",
    "AX":"fechaInicio","AY":"montoContratado","AZ":"postor","BA":"plazo",
    "BB":"estadoContrato","BC":"diasVencimientoExcel",
    "BD":"semaforoExcel","BE":"seguimientoExcel",
}
# Columnas opcionales de seguimiento operativo. Se leen solo si tienen
# el encabezado esperado en fila 5; la plantilla antigua sigue siendo válida.
OPCIONALES = {
    "BG": ("proximaActuacion", "PROXIMA ACTUACION"),
    "BH": ("fechaCompromiso", "FECHA DE COMPROMISO"),
    "BI": ("ultimaActuacion", "ULTIMA ACTUACION"),
    "BJ": ("fechaUltimaActuacion", "FECHA ULTIMA ACTUACION"),
}

def normalizar_encabezado(v):
    import unicodedata
    return " ".join("".join(c for c in unicodedata.normalize("NFD", str(v or "").upper())
                           if unicodedata.category(c) != "Mn").split())

CAMPOS_NO_PUBLICAR = {"cuantia", "montoContratado", "montoAdjudicado", "montoCCP2026", "montoPrevision2027", "montoPrevision2028", "montoPrevision2029", "montoPrevision2030", "primerDevengado", "detallePagos", "saldoContrato", "montoAdelanto"}
REFERENCIA_PRESUPUESTAL = re.compile(r"^(?:ccp|prevision)20\d{2}$", re.I)
SOLO_IMPORTE = re.compile(r"^[+\-]?\s*\d[\d.,\s]*$")
MONEDA = re.compile(r"(?:S\s*/\.?|US\$|USD\b|PEN\b|\$|€)\s*[+\-]?\s*\d(?:[\d.,]|\s+(?=\d))*|\b\d(?:[\d.,]|\s+(?=\d))*\s*(?:soles|dólares|dolares|euros)\b", re.I)
IMPORTE_ETIQUETADO = re.compile(r"((?:cuant[ií]a|monto|importe|saldo|adelanto|devengado)(?:\s+(?:estimad[oa]|adjudicad[oa]|contratad[oa]|total|del contrato|referencial))?\s*[:=]\s*)[+\-]?\d(?:[\d.,]|\s+(?=\d))*", re.I)


def registro_publico(registro):
    limpio = {}
    for clave, valor in registro.items():
        if clave in CAMPOS_NO_PUBLICAR or re.match(r"^(?:monto|saldo|cuantia|importe|primerDevengado|detallePagos)", clave, re.I):
            continue
        if REFERENCIA_PRESUPUESTAL.fullmatch(clave) and SOLO_IMPORTE.fullmatch(str(valor).strip()):
            continue
        if isinstance(valor, str):
            valor = IMPORTE_ETIQUETADO.sub(r"\1[importe interno]", MONEDA.sub("[importe interno]", valor))
        limpio[clave] = valor
    return limpio


def texto(celda):
    value = celda.value
    if value is None:
        return ""
    if isinstance(value, bool):
        return "SÍ" if value else "NO"
    if isinstance(value, datetime):
        return value.strftime("%d.%m.%Y")
    if isinstance(value, date):
        return value.strftime("%d.%m.%Y")
    if isinstance(value, (float, int, Decimal)):
        try:
            dec = Decimal(str(value))
            if re.fullmatch(r"0+", str(celda.number_format or "").strip()):
                return str(int(dec)).zfill(len(celda.number_format))
            return format(dec, "f").rstrip("0").rstrip(".") if "." in format(dec, "f") else format(dec, "f")
        except (InvalidOperation, ValueError):
            return str(value).strip()
    return str(value).strip()


# Para fechas almacenadas por Excel como números de serie (por ejemplo, 46351).
# No convertir importes ni otros campos numéricos.
COLUMNAS_FECHA = {
    "plazoEntrega", "vencimiento", "fechaEsperada", "fechaRequerimiento", "fechaConvocatoria",
    "fechaBuenaPro", "fechaConsentimiento", "plazoDocumentos",
    "fechaFirma", "fechaSuscripcion", "fechaInicio",
}

def texto_campo(celda, campo):
    valor = celda.value
    if campo in COLUMNAS_FECHA and isinstance(valor, (int, float)) and not isinstance(valor, bool):
        numero = float(valor)
        if 40000 <= numero <= 75000:
            return (datetime(1899, 12, 30) + timedelta(days=numero)).strftime("%d.%m.%Y")
    return texto(celda)


def fecha_compromiso(raw):
    """Convierte fecha completa P a fecha comparable; no convierte frases en vencimientos."""
    import re
    valor = str(raw or "").strip()
    match = re.fullmatch(r"(\d{1,2})\.(\d{1,2})\.(\d{4})", valor)
    if not match:
        match = re.fullmatch(r"(\d{1,2})\.(\d{2})(\d{4})", valor)
    if not match:
        return ""
    try:
        return datetime(int(match.group(3)), int(match.group(2)), int(match.group(1))).strftime("%d.%m.%Y")
    except ValueError:
        return ""


def nueva_convocatoria(registro):
    import unicodedata
    estado = normalizar_encabezado(registro.get("estado", "") + " " + registro.get("estadoNueva", ""))
    return "SÍ" if any(x in estado for x in (
        "ACTUACIONES PREPARATORIAS", "CONVOCATORIA", "DESIERTO", "EN EVALUACION"
    )) else "NO"


def seleccionar_archivo():
    if len(sys.argv) >= 2:
        return Path(sys.argv[1]).expanduser().resolve()
    try:
        import tkinter as tk
        from tkinter import filedialog
        root = tk.Tk()
        root.withdraw()
        root.attributes("-topmost", True)
        name = filedialog.askopenfilename(
            title="Selecciona el Excel actualizado de seguimiento SUNARP",
            filetypes=[("Excel", "*.xlsx")]
        )
        root.destroy()
        return Path(name).resolve() if name else None
    except Exception as exc:
        print("No se pudo abrir el selector de archivos:", exc)
        name = input("Ruta completa del Excel (.xlsx): ").strip().strip('"')
        return Path(name).expanduser().resolve() if name else None


def convertir_excel(path):
    try:
        from openpyxl import load_workbook
    except ImportError:
        raise RuntimeError("Falta openpyxl. Ejecuta: py -3 -m pip install openpyxl")
    if not path or not path.is_file() or path.suffix.lower() != ".xlsx":
        raise ValueError("Debes seleccionar un archivo .xlsx existente.")
    libro = load_workbook(path, data_only=True, read_only=False)
    try:
        hoja = libro.worksheets[0]  # Misma hoja utilizada por el aplicativo anterior.
        titulo = texto(hoja["C5"]).upper()
        if "DESCRIPCION" not in titulo and "DESCRIPCIÓN" not in titulo:
            raise ValueError("Formato no reconocido: falta DESCRIPCIÓN en C5 de la primera hoja.")
        activos = {col: key for col, (key, title) in OPCIONALES.items()
                   if normalizar_encabezado(texto(hoja[f"{col}5"])) == title}
        if activos:
            print("Campos adicionales habilitados:", ", ".join(activos.values()))
        else:
            print("Sin columnas adicionales de seguimiento: se conserva el formato original.")
        rows = []
        for n in range(6, hoja.max_row + 1):
            if not texto(hoja[f"C{n}"]):
                continue
            registro = {k: texto_campo(hoja[f"{col}{n}"], k) for col, k in COLUMNAS.items() if k not in CAMPOS_NO_PUBLICAR}
            registro.update({key: texto(hoja[f"{col}{n}"]) for col, key in activos.items()})
            registro["fechaCompromiso"] = fecha_compromiso(registro.get("plazoEntrega"))
            if registro["fechaCompromiso"]:
                registro["plazoEntrega"] = registro["fechaCompromiso"]
            registro["fechaEsperada"] = registro.get("plazoEntrega", "")
            registro["nuevaConvocatoria"] = nueva_convocatoria(registro)
            registro["filaExcel"] = n
            rows.append(registro_publico(registro))
        if len(rows) < 10:
            raise ValueError("Solo se detectaron %d registros. Se bloqueó la publicación para evitar un reemplazo accidental." % len(rows))
        ids = [r["id"] for r in rows]
        if not all(ids) or len(ids) != len(set(ids)):
            raise ValueError("Hay números de registro vacíos o repetidos; corrige la columna B antes de publicar.")
        return rows
    finally:
        libro.close()


def gh_api(endpoint, *, payload=None):
    if shutil.which("gh") is None:
        raise RuntimeError("No está instalado GitHub CLI. Instálalo desde https://cli.github.com/ y ejecuta gh auth login.")
    comando = ["gh", "api", endpoint, "-H", "Accept: application/vnd.github+json"]
    archivo_temporal = None
    try:
        if payload is not None:
            with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", suffix=".json", delete=False) as f:
                json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))
                archivo_temporal = f.name
            comando.extend(["--method", "PUT", "--input", archivo_temporal])
        res = subprocess.run(comando, check=False, capture_output=True, text=True, encoding="utf-8", errors="replace")
        if res.returncode:
            raise RuntimeError(res.stderr.strip() or "Error de autenticación GitHub. Ejecuta: gh auth login")
        return json.loads(res.stdout)
    finally:
        if archivo_temporal:
            Path(archivo_temporal).unlink(missing_ok=True)


def main():
    origen = seleccionar_archivo()
    if origen is None:
        print("Operación cancelada; no se modificaron datos.")
        return
    print("Leyendo y comprobando:", origen.name)
    rows = convertir_excel(origen)
    print("Registros válidos:", len(rows))
    actual = gh_api(f"repos/{REPO}/contents/{DEST}?ref=main")
    sha = actual.get("sha")
    if not sha:
        raise RuntimeError("No se encontró la base central en GitHub.")
    # Conservar las capturas de cronogramas ya publicadas.
    previous = {}
    try:
        previous = json.loads(base64.b64decode(actual["content"]).decode("utf-8"))
        print("Registros publicados anteriormente:", len(previous.get("records", [])))
    except (KeyError, ValueError, UnicodeDecodeError):
        pass
    answer = input("¿Publicar estos datos para todas las personas que consulten el enlace? [s/N]: ").strip().lower()
    if answer not in ("s", "si", "sí"):
        print("Cancelado, sin cambios en el repositorio.")
        return
    documento = {
        "schemaVersion": 1,
        "publishedAt": datetime.now().astimezone().isoformat(timespec="seconds"),
        "recordCount": len(rows),
        "records": rows,
        **({"schedules": previous["schedules"]} if isinstance(previous.get("schedules"), list) else {}),
    }
    content = base64.b64encode(json.dumps(documento, ensure_ascii=False, separators=(",", ":")).encode("utf-8")).decode("ascii")
    payload = {
        "message": f"Publicar seguimiento SUNARP: {len(rows)} registros",
        "content": content,
        "sha": sha,
        "branch": "main",
    }
    gh_api(f"repos/{REPO}/contents/{DEST}", payload=payload)
    print()
    print("PUBLICACIÓN CONFIRMADA EN GITHUB.")
    print("Registros publicados:", len(rows))
    print("La página actualizará su consulta de forma automática cuando esté abierta.")
    print("Enlace: https://abastecimiento012-rgb.github.io/sunarp-seguimiento-2026/")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, RuntimeError, OSError) as exc:
        print("\nERROR:", exc)
        sys.exit(1)
