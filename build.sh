#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
NATIVE_DIR="$ROOT_DIR/native"
PUBLIC_DIR="$ROOT_DIR/public"
SOURCE_HTML="$PUBLIC_DIR/assets/aistudio/Biorreactor_v8_3_Pastel_843c3450.html"
ICON_SVG="$PUBLIC_DIR/icon.svg"

if [[ ! -f "$SOURCE_HTML" ]]; then
  echo "Error: No se encontró el archivo HTML fuente en $SOURCE_HTML" >&2
  exit 1
fi

if [[ ! -f "$ICON_SVG" ]]; then
  echo "Error: No se encontró el ícono SVG en $ICON_SVG" >&2
  exit 1
fi

# 1. Descargar WebView2 SDK desde NuGet si aún no existe
if [[ ! -f "$NATIVE_DIR/webview2/build/native/include/WebView2.h" || ! -f "$NATIVE_DIR/webview2/build/native/x64/WebView2Loader.dll" ]]; then
  echo "Descargando Microsoft.Web.WebView2 desde NuGet..."
  mkdir -p "$NATIVE_DIR/webview2"
  curl -sSL "https://www.nuget.org/api/v2/package/Microsoft.Web.WebView2" -o "$NATIVE_DIR/webview2/webview2.nupkg"
  unzip -q -o "$NATIVE_DIR/webview2/webview2.nupkg" -d "$NATIVE_DIR/webview2"
fi

# 2. Generar íconos PNG PWA y .ico multirresolución (256, 48, 32, 16)
echo "Generando íconos PNG y .ico multirresolución..."
TMP_ICONS="$(mktemp -d)"
trap 'rm -rf "$TMP_ICONS"' EXIT

convert -background none -density 384 "$ICON_SVG" -resize 512x512 "$PUBLIC_DIR/pwa-512x512.png"
convert -background none -density 256 "$ICON_SVG" -resize 192x192 "$PUBLIC_DIR/pwa-192x192.png"
convert -background none -density 256 "$ICON_SVG" -resize 180x180 "$PUBLIC_DIR/apple-touch-icon.png"
# Maskable icon con zona segura (margen ~12% en todos los lados) sobre fondo sólido #0d0d0d
convert -background none -density 384 "$ICON_SVG" -resize 388x388 "$TMP_ICONS/inner.png"
convert -size 512x512 xc:"#0d0d0d" "$TMP_ICONS/inner.png" -gravity center -composite "$PUBLIC_DIR/pwa-maskable-512x512.png"

# .ico multirresolución (256x256, 48x48, 32x32, 16x16)
convert -background none -density 384 "$ICON_SVG" -resize 256x256 "$TMP_ICONS/icon-256.png"
convert -background none -density 256 "$ICON_SVG" -resize 48x48 "$TMP_ICONS/icon-48.png"
convert -background none -density 256 "$ICON_SVG" -resize 32x32 "$TMP_ICONS/icon-32.png"
convert -background none -density 256 "$ICON_SVG" -resize 16x16 "$TMP_ICONS/icon-16.png"

icotool -c -o "$NATIVE_DIR/app.ico" \
  "$TMP_ICONS/icon-256.png" \
  "$TMP_ICONS/icon-48.png" \
  "$TMP_ICONS/icon-32.png" \
  "$TMP_ICONS/icon-16.png"

cp "$NATIVE_DIR/app.ico" "$PUBLIC_DIR/favicon.ico"

# 3. Preparar HTML autónomo para incrustación y descarga directa
cp "$SOURCE_HTML" "$NATIVE_DIR/app.html"
cp "$SOURCE_HTML" "$PUBLIC_DIR/Biorreactor.html"

# 4. Compilar recursos Win32 (.rc -> .o)
echo "Compilando recursos Win32 (resource.rc)..."
x86_64-w64-mingw32-windres \
  --preprocessor=x86_64-w64-mingw32-gcc-win32 \
  --preprocessor-arg=-E \
  --preprocessor-arg=-xc \
  --preprocessor-arg=-DRC_INVOKED \
  -I "$NATIVE_DIR" \
  -i "$NATIVE_DIR/resource.rc" \
  -o "$NATIVE_DIR/resource.o"

# 5. Compilar y enlazar ejecutable nativo Windows x64 GUI
echo "Compilando public/Biorreactor.exe (x86-64 Windows GUI)..."
x86_64-w64-mingw32-gcc-win32 \
  -O2 -s -Wall -Wextra -mwindows -municode -static-libgcc \
  -I "$NATIVE_DIR" \
  -isystem "$NATIVE_DIR/webview2/build/native/include" \
  "$NATIVE_DIR/main.c" \
  "$NATIVE_DIR/resource.o" \
  -o "$PUBLIC_DIR/Biorreactor.exe" \
  -lole32 -luuid -lshell32 -lshlwapi -lgdi32 -luser32 -lkernel32

# 6. Empaquetar ZIP portátil
echo "Generando paquete portátil public/Biorreactor-portable.zip..."
cat > "$TMP_ICONS/LEEME.txt" <<'EOF'
Biorreactor con serpentín helicoidal · Edición portátil Windows x64
==================================================================

1. Extrae el ZIP y ejecuta Biorreactor.exe (aplicación portátil; no requiere administrador).
2. Compatible con Windows 10/11 x64. Usa WebView2 Runtime; si no está disponible,
   intenta abrir Biorreactor.html en Edge o Chrome.
3. Si no abre, instala WebView2 Runtime desde https://developer.microsoft.com/microsoft-edge/webview2/.
4. El ejecutable no está firmado y Windows puede mostrar SmartScreen.
5. También se incluye Biorreactor.html como respaldo multiplataforma.
EOF

rm -f "$PUBLIC_DIR/Biorreactor-portable.zip"
zip -j -q "$PUBLIC_DIR/Biorreactor-portable.zip" \
  "$PUBLIC_DIR/Biorreactor.exe" \
  "$PUBLIC_DIR/Biorreactor.html" \
  "$TMP_ICONS/LEEME.txt"

echo "Compilación completada:"
ls -lh "$PUBLIC_DIR/Biorreactor.exe" "$PUBLIC_DIR/Biorreactor-portable.zip" "$PUBLIC_DIR/Biorreactor.html"
