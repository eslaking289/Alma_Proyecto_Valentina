# Biorreactor Pastel

Aplicación para diseñar y simular un biorreactor agitado con serpentín helicoidal. Incluye versión web, PWA, HTML autónomo y aplicación portátil para Windows x64.

## Descargas

- [Windows x64 (.exe)](./public/Biorreactor.exe?raw=true)
- [Paquete portátil (.zip)](./public/Biorreactor-portable.zip?raw=true)
- [HTML autónomo](./public/Biorreactor.html?raw=true)

El host nativo requiere Windows x64 y WebView2 Runtime. El ejecutable no está firmado; SmartScreen puede mostrar una advertencia. Si descargaste el archivo de este repositorio, selecciona **Más información → Ejecutar de todas formas**. En equipos administrados esta opción puede estar bloqueada.

## Abrir sin EXE

Requiere Python 3.7 o posterior. Desde la carpeta del proyecto ejecuta:

```bash
python run.py
```

Se abrirá la aplicación en el navegador. Deja la ventana de terminal abierta y pulsa Ctrl+C para cerrarla. El lanzador usa la biblioteca estándar de Python y sirve la interfaz y los cálculos web existentes.

## Desarrollo

Requisitos: Node.js y npm.

```bash
npm install
npm run dev
npm run lint
npm run build
npm test
```

## Compilar para Windows

En Debian/Ubuntu se requieren MinGW-w64, icoutils, ImageMagick, zip, curl y unzip. El script descarga el SDK WebView2 de NuGet y genera el ejecutable y el paquete portátil.

```bash
./build.sh
```

## Estructura

- `src/`: interfaz React/TypeScript y motor de cálculo.
- `native/`: host Windows en C y recursos WebView2.
- `public/`: HTML, iconos y archivos descargables.
- `build.sh`: compilación cruzada para Windows x64.

Licencia y contacto: no especificados.
