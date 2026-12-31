#!/bin/bash
# Instala el programa puente de Tickora en MetaTrader 5 para Mac.
# Uso: pega esta línea en la Terminal:
#   curl -fsSL https://mrcss23fx.github.io/tickora/mt5/instalar-mac.sh | bash
URL="https://mrcss23fx.github.io/tickora/mt5"
AS="$HOME/Library/Application Support"
N=0; EX5=1
shopt -s nullglob
for DEST in "$AS"/*/drive_c/Program*/*/MQL5/Experts "$AS"/*/Bottles/*/drive_c/Program*/*/MQL5/Experts; do
  if ! curl -fsSL "$URL/Tickora.mq5" -o "$DEST/Tickora.mq5.tmp"; then
    rm -f "$DEST/Tickora.mq5.tmp"
    echo "✗ No se ha podido descargar el programa. Mira si tienes internet y vuelve a pegar la línea."
    exit 1
  fi
  mv "$DEST/Tickora.mq5.tmp" "$DEST/Tickora.mq5"
  rm -f "$DEST/BitacoraPuente.mq5" "$DEST/BitacoraPuente.ex5"   # versión antigua con el nombre anterior
  if curl -fsSL "$URL/Tickora.ex5" -o "$DEST/Tickora.ex5.tmp" 2>/dev/null; then
    mv "$DEST/Tickora.ex5.tmp" "$DEST/Tickora.ex5"
  else
    rm -f "$DEST/Tickora.ex5.tmp"; EX5=0
  fi
  N=$((N + 1))
done
if [ "$N" = 0 ]; then
  echo "✗ No encuentro MetaTrader 5 para ordenador."
  echo "  - Si lo acabas de instalar: ábrelo una vez, ciérralo y vuelve a pegar la línea."
  echo "  - Si lo bajaste de la App Store, es la app del móvil y no sirve. Instala la de la página oficial:"
  echo "    https://www.metatrader5.com/es/terminal/help/start_advanced/install_mac"
  exit 1
fi
echo "✓ Listo. Tickora ya está en tu MetaTrader."
[ "$EX5" = 0 ] && echo "  Más adelante la guía te pedirá compilarlo: es un botón."
echo "  Vuelve a la página de Tickora y sigue con el paso siguiente."
