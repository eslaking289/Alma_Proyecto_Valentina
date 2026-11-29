# Biorreactor Pastel · Simulador y Aplicación Nativa Windows x64

Simulador interactivo de diseño térmico e hidráulico de un **biorreactor agitado con serpentín helicoidal** para fermentación aeróbica (v8.3), empaquetado como aplicación web progresiva (PWA) y como **ejecutable nativo ligero para Windows de 64 bits** (`Win32 C + WebView2`, ~698 KiB, sin Electron y con los cálculos integrados localmente).

![Lenguaje principal](https://img.shields.io/github/languages/top/eslaking289/Alma_Proyecto_Valentina)

> **Descarga para Windows x64:** [**Paquete portátil `.zip` (253 KiB)**](./public/Biorreactor-portable.zip?raw=true) · [**Solo ejecutable `.exe` (698 KiB)**](./public/Biorreactor.exe?raw=true)

El `.exe` es portátil; no es un instalador con asistente. Para instalarlo, extrae el ZIP en una carpeta y crea un acceso directo al ejecutable. Requiere Windows 10/11 de 64 bits. Si WebView2 no puede iniciar y no hay navegador compatible, la aplicación mostrará un mensaje para instalar el [WebView2 Runtime oficial](https://developer.microsoft.com/microsoft-edge/webview2/).

El ejecutable no está firmado digitalmente. Windows puede mostrar una advertencia de SmartScreen al descargarlo; la compilación por sí sola no elimina esa advertencia. Comprueba que el archivo provenga de este repositorio antes de ejecutarlo.

---

## Descarga directa de la aplicación

| Paquete | Descripción | Tamaño | Descarga directa |
| :--- | :--- | :---: | :--- |
| **Windows 64 bits (`.exe`)** | Ejecutable portátil (`Win32 C + WebView2`), sin asistente de instalación | 698 KiB | [**Descargar `Biorreactor.exe`**](./public/Biorreactor.exe?raw=true) |
| **Paquete portátil (`.zip`)** | Incluye `Biorreactor.exe` + `Biorreactor.html` + guía `LEEME.txt` | 253 KiB | [**Descargar `Biorreactor-portable.zip`**](./public/Biorreactor-portable.zip?raw=true) |
| **HTML autónomo (`.html`)** | Archivo único multiplataforma (Windows, macOS, Linux) sin servidor | 187 KiB | [**Descargar `Biorreactor.html`**](./public/Biorreactor.html?raw=true) |

---

## Características principales

### Simulador de biorreactor
- **Balance térmico y metabólico:** cálculo por estequiometría de combustión, crecimiento (`μ·X` con fórmula configurable de biomasa `CHαOβNδ` y sustrato propio), regla de Doran (`460 kJ/mol O₂`) o calor metabólico manual, con pérdidas opcionales por evaporación y ambiente.
- **Agitación y aireación:** potencia sin aire (`Np·ρ·N³·Dimp⁵`), potencia con aireación mediante la curva `Pg/P0` vs `Flg` de Doran (Fig. 8.32) con detección de inundación o correlación de Michel–Miller, y tasa de calentamiento adiabático.
- **Transferencia de calor e hidráulica:** correlación de Gnielinski con corrección de curvatura en hélice (Jeschke en `hi` e Ito en `f`), coeficiente convectivo exterior en tanque agitado, resistencias de pared y ensuciamiento, caída de presión (`ΔPfric + ΔPloc + ΔPz`) y potencia de bomba.
- **Análisis avanzado:** gráfica interactiva de **sensibilidad** (`Areq` y `U`), **verificación automática contra el Problema 9.13 de Doran**, **casos precargados** (piloto `5 m³`, industrial `20 m³`, sustrato propio) y botón `⇄ despejar` para resolver variables de entrada desde una meta.

### Ejecutable nativo ligero para Windows (`Biorreactor.exe`)
- **Cero Electron (~698 KiB):** escrito en C puro Win32 (`native/main.c`) usando `ICoreWebView2` (`CINTERFACE` / `COBJMACROS`).
- **Un solo archivo portátil:** incrusta el HTML autónomo y `WebView2Loader.dll` (x64) como recursos `RT_RCDATA`, ícono multirresolución (`256×256`, `48×48`, `32×32`, `16×16`), bloque `VERSIONINFO` y manifiesto `PerMonitorV2`; enlaza el runtime de GCC para no depender de DLL de MinGW en la laptop destino.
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
npm test         # Pruebas del motor de cálculo y de descargas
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
    │   └── DownloadModal.tsx    # Indicador de modo sin conexión (OfflineIndicator)
    ├── lib/
    │   ├── biorreactorCore.ts   # Motor de cálculo termodinámico/hidráulico y despeje
    │   ├── biorreactorRuntime.ts# Renderizado interactivo de cálculos, sensibilidad y casos
    │   └── downloadPackages.ts  # Descarga por fetch + Blob y validación PE x64
    └── styles/
        └── biorreactor.css      # Estilos Pastel, diagramas y soporte de impresión
```

## Firma digital y SmartScreen

El ejecutable actual no está firmado. El flujo manual `.github/workflows/sign-windows.yml` firma el binario y lo publica en `audit/cleanup-improvements` cuando GitHub Actions tiene los secretos `WINDOWS_SIGNING_CERTIFICATE_BASE64` (un PFX codificado en Base64) y `WINDOWS_SIGNING_CERTIFICATE_PASSWORD`. Se necesita un certificado de firma emitido por una autoridad de confianza; uno autofirmado no elimina la advertencia. SmartScreen podría seguir mostrando avisos mientras el editor y el archivo reúnen reputación.

## Aviso de Microsoft Defender SmartScreen

El ejecutable distribuido no está firmado. En la primera descarga, Windows puede mostrar «Windows protegió su PC». Si descargaste el archivo desde este repositorio y verificaste que sea el EXE esperado, selecciona **Más información → Ejecutar de todas formas**. Esta decisión se aplica a ese archivo en esa computadora; no desactives SmartScreen globalmente. En equipos administrados, la política de la organización puede impedir continuar. [Más información sobre la reputación de SmartScreen](https://learn.microsoft.com/windows/apps/package-and-deploy/smartscreen-reputation).

## Licencia y contacto

- Licencia: [COMPLETAR].
- Autor o contacto: [COMPLETAR].
