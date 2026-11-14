#!/usr/bin/env bash
# Despliega el chat de IA en tu cuenta de AWS. Úsalo en AWS CloudShell (ya trae la CLI).
#   unzip ficha360-green-services.zip && cd ficha360-green-services && bash aws/desplegar.sh
set -euo pipefail

REGION="${AWS_REGION:-${AWS_DEFAULT_REGION:-us-east-1}}"
PARAMETRO="/ficha360/openrouter_key"
PILA="ficha360-chat"

echo "Región: $REGION"
read -rsp "Pega tu clave NUEVA de OpenRouter (no se muestra al escribir): " CLAVE
echo
if [ -z "$CLAVE" ]; then echo "No pegaste ninguna clave."; exit 1; fi

aws ssm put-parameter --region "$REGION" --name "$PARAMETRO" --type SecureString \
  --value "$CLAVE" --overwrite >/dev/null
unset CLAVE
echo "Clave guardada en SSM Parameter Store (cifrada)."

aws cloudformation deploy --region "$REGION" --stack-name "$PILA" \
  --template-file aws/plantilla.yaml --capabilities CAPABILITY_IAM \
  --parameter-overrides NombreParametro="$PARAMETRO" "$@"

URL=$(aws cloudformation describe-stacks --region "$REGION" --stack-name "$PILA" \
  --query "Stacks[0].Outputs[?OutputKey=='UrlChat'].OutputValue" --output text)
echo
echo "Listo. URL del chat:"
echo "  $URL"
echo
echo 'Pégala en config.json del sitio:  { "chatUrl": "'"$URL"'" }'
