# Biorreactor Pastel · Simulador y Aplicación Nativa Windows x64

Simulador interactivo de diseño térmico e hidráulico de un **biorreactor agitado con serpentín helicoidal** para fermentación aeróbica, empaquetado como aplicación web progresiva (PWA) y como **ejecutable nativo ligero para Windows de 64 bits** (`Win32 C + WebView2`, ~676 KB, sin Electron ni conexión a internet).

---

## Descarga directa de la aplicación

### Desde este repositorio en GitHub (1 clic)

| Paquete | Descripción | Tamaño | Descarga directa |
| :--- | :--- | :---: | :--- |
| **Windows 64 bits (`.exe`)** | Ejecutable nativo único (`Win32 C + WebView2`), sin instalador y 100 % sin conexión | ~676 KB | [**Descargar `Biorreactor.exe`**](./public/Biorreactor.exe?raw=true) |
| **Paquete portátil (`.zip`)** | Incluye `Biorreactor.exe` + `Biorreactor.html` + guía `LEEME.txt` | ~241 KB | [**Descargar `Biorreactor-portable.zip`**](./public/Biorreactor-portable.zip?raw=true) |
| **HTML autónomo (`.html`)** | Archivo único multiplataforma (Windows, macOS, Linux) sin servidor | ~170 KB | [**Descargar `Biorreactor.html`**](./public/Biorreactor.html?raw=true) |

### Desde la aplicación web en vivo

- **Abrir simulador web (también instalable como PWA):**  
  [https://ais-pre-nedx6ypsxi3sr7okty4zfg-356599388204.us-east1.run.app](https://ais-pre-nedx6ypsxi3sr7okty4zfg-356599388204.us-east1.run.app)
- **Descarga directa de `Biorreactor.exe`:**  
  [https://ais-pre-nedx6ypsxi3sr7okty4zfg-356599388204.us-east1.run.app/Biorreactor.exe](https://ais-pre-nedx6ypsxi3sr7okty4zfg-356599388204.us-east1.run.app/Biorreactor.exe)
- **Descarga directa de `Biorreactor-portable.zip`:**  
  [https://ais-pre-nedx6ypsxi3sr7okty4zfg-356599388204.us-east1.run.app/Biorreactor-portable.zip](https://ais-pre-nedx6ypsxi3sr7okty4zfg-356599388204.us-east1.run.app/Biorreactor-portable.zip)
- **Descarga directa de `Biorreactor.html`:**  
  [https://ais-pre-nedx6ypsxi3sr7okty4zfg-356599388204.us-east1.run.app/Biorreactor.html](https://ais-pre-nedx6ypsxi3sr7okty4zfg-356599388204.us-east1.run.app/Biorreactor.html)

---

## Características principales

### Simulador de biorreactor
- **Balance térmico y metabólico:** cálculo por estequiometría de combustión/crecimiento, regla de Doran (`460 kJ/mol O₂`) o calor metabólico manual.
- **Agitación y aireación:** potencia sin aire (`Np·ρ·N³·Dimp⁵`) y potencia con aireación, fracción disipada en calor y tasa de calentamiento adiabático si falla el enfriamiento.
- **Transferencia de calor e hidráulica:** correlación de Gnielinski en el serpentín, coeficiente convectivo exterior en tanque agitado, resistencias de pared y ensuciamiento, caída de presión (`ΔPfric + ΔPloc + ΔPz`) y potencia de bomba.
- **Esquema interactivo y despeje inverso:** vista en corte/transparente/cerrado con etiquetas interactivas y botón `⇄ despejar` para resolver variables de entrada a partir de un valor objetivo.

### Ejecutable nativo ligero para Windows (`Biorreactor.exe`)
- **Cero Electron (~676 KB):** escrito en C puro Win32 (`native/main.c`) usando `ICoreWebView2` (`CINTERFACE` / `COBJMACROS`).
- **Un solo archivo portátil:** incrusta el HTML autónomo y `WebView2Loader.dll` (x64) como recursos `RT_RCDATA`, ícono multirresolución (`256×256`, `48×48`, `32×32`, `16×16`), bloque `VERSIONINFO` y manifiesto `PerMonitorV2`.
- **Tolerancia a fallos:** extrae sus recursos en `%LOCALAPPDATA%\Biorreactor\` verificando tamaños existentes antes de sobreescribir; si WebView2 Runtime no está instalado, abre automáticamente el HTML en ventana dedicada (`--app`) de Microsoft Edge o Google Chrome, o usa el navegador predeterminado mediante `ShellExecuteW`.
- **Integración nativa:** ventana centrada en el área de trabajo (`SPI_GETWORKAREA`), barra de título oscura vía `dwmapi.dll` y reajuste fluido en `WM_SIZE` y `WM_DPICHANGED`.

---

## Compilación desde el código fuente

### 1. Compilar la aplicación web (React + Vite + PWA)

```bash
npm install
npm run dev      # Servidor local en http://localhost:3000
npm run build    # Compilación de producción en dist/
npm run lint     # Verificación de tipos TypeScript (tsc --noEmit)
```

### 2. Compilar `Biorreactor.exe` (compilación cruzada Linux → Windows x64)

Requisitos en Debian/Ubuntu:

```bash
sudo apt-get install -y mingw-w64 icoutils imagemagick zip curl unzip
```

Ejecuta el script reproducible (descarga automáticamente `Microsoft.Web.WebView2` desde NuGet si aún no está en `native/webview2/`):

```bash
chmod +x build.sh
./build.sh
```

Esto genera los artefactos listos para distribución en `public/`:
- `public/Biorreactor.exe`
- `public/Biorreactor-portable.zip`
- `public/Biorreactor.html`

---

## Estructura del proyecto

```text
├── build.sh                     # Script de compilación cruzada Win64 + íconos + ZIP
├── native/
│   ├── main.c                   # Host nativo Win32 C + WebView2 con fallback Edge/Chrome
│   ├── resource.rc              # Recursos incrustados (RT_RCDATA, ícono, manifiesto, versión)
│   ├── app.manifest             # Manifiesto Windows 10/11 + Common Controls v6 + PerMonitorV2
│   ├── EventToken.h             # Puente de cabecera para compilación cruzada en Linux
│   └── app.ico                  # Ícono multirresolución generado desde public/icon.svg
├── public/
│   ├── Biorreactor.exe          # Ejecutable nativo x64 listo para descargar
│   ├── Biorreactor-portable.zip # Paquete portátil (.exe + .html + LEEME.txt)
│   ├── Biorreactor.html         # Versión HTML única sin conexión
│   └── icon.svg                 # Ícono vectorial base
└── src/
    ├── App.tsx                  # Interfaz principal del simulador
    ├── components/
    │   └── DownloadModal.tsx    # Modal web de descarga directa (.exe, .zip, .html, PWA)
    └── lib/
        ├── biorreactorCore.ts   # Motor de cálculo termodinámico/hidráulico y despeje
        └── downloadPackages.ts  # Descarga por fetch + Blob y validación PE x64
```
