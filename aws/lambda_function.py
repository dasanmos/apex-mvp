import json
import os
import urllib.request

import boto3

MODELO = os.environ.get("MODELO", "openai/gpt-4o-mini")
PARAMETRO = os.environ.get("PARAMETRO", "/ficha360/openrouter_key")
SISTEMA = (
    "Eres el asistente de Operaciones de Green Services. Responde en español, en pocas frases, "
    "usando solo los datos del cliente que recibes. Si algo no está en los datos, dilo."
)
_clave = None


def _obtener_clave():
    global _clave
    if _clave is None:
        ssm = boto3.client("ssm")
        _clave = ssm.get_parameter(Name=PARAMETRO, WithDecryption=True)["Parameter"]["Value"]
    return _clave


def _responder(codigo, texto):
    return {
        "statusCode": codigo,
        "headers": {"Content-Type": "application/json"},
        "body": json.dumps({"respuesta": texto}, ensure_ascii=False),
    }


def lambda_handler(event, context):
    try:
        cuerpo = json.loads(event.get("body") or "{}")
    except ValueError:
        return _responder(400, "Solicitud inválida.")
    pregunta = str(cuerpo.get("pregunta", "")).strip()[:500]
    if not pregunta:
        return _responder(400, "Escribe una pregunta.")
    contexto = json.dumps(cuerpo.get("contexto", {}), ensure_ascii=False)[:6000]

    carga = {
        "model": MODELO,
        "max_tokens": 400,
        "messages": [
            {"role": "system", "content": SISTEMA},
            {"role": "user", "content": "Datos del cliente:\n" + contexto + "\n\nPregunta: " + pregunta},
        ],
    }
    peticion = urllib.request.Request(
        "https://openrouter.ai/api/v1/chat/completions",
        data=json.dumps(carga).encode(),
        headers={"Authorization": "Bearer " + _obtener_clave(), "Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(peticion, timeout=25) as r:
            texto = json.load(r)["choices"][0]["message"]["content"]
        return _responder(200, texto)
    except Exception:
        return _responder(502, "No pude consultar el asistente. Intenta de nuevo.")
