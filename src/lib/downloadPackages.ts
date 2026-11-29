export interface DownloadPackageOption {
  id: 'exe' | 'zip' | 'html';
  title: string;
  subtitle: string;
  filename: string;
  url: string;
  mimeType: string;
  primary?: boolean;
  details: string[];
}

export const DOWNLOAD_PACKAGES: DownloadPackageOption[] = [
  {
    id: 'exe',
    title: 'Windows 64 bits (.exe)',
    subtitle: 'Aplicación nativa ligera · Win32 C + WebView2',
    filename: 'Biorreactor.exe',
    url: '/Biorreactor.exe',
    mimeType: 'application/vnd.microsoft.portable-executable',
    primary: true,
    details: [
      'Ejecutable portátil sin instalador ni Electron (< 700 KiB)',
      'HTML completo y WebView2Loader.dll incrustados como RT_RCDATA',
      'Funciona 100 % sin conexión; fallback automático a Edge/Chrome app',
    ],
  },
  {
    id: 'zip',
    title: 'Paquete portátil (.zip)',
    subtitle: 'Ejecutable .exe + HTML autónomo + guía',
    filename: 'Biorreactor-portable.zip',
    url: '/Biorreactor-portable.zip',
    mimeType: 'application/zip',
    details: [
      'Incluye Biorreactor.exe y Biorreactor.html listos para USB o red local',
    ],
  },
  {
    id: 'html',
    title: 'HTML único (.html)',
    subtitle: 'Archivo autónomo multiplataforma',
    filename: 'Biorreactor.html',
    url: '/Biorreactor.html',
    mimeType: 'text/html;charset=utf-8',
    details: [
      'Abre directo en cualquier navegador sin servidor ni internet',
    ],
  },
];

export function formatBytes(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined || !Number.isFinite(bytes) || bytes <= 0) {
    return '—';
  }
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function validateExecutableHeader(bytes: Uint8Array): {
  isValidPE: boolean;
  is64Bit: boolean;
} {
  if (bytes.length < 64) return { isValidPE: false, is64Bit: false };
  // Check DOS 'MZ' signature
  if (bytes[0] !== 0x4d || bytes[1] !== 0x5a) {
    return { isValidPE: false, is64Bit: false };
  }
  const peOffset =
    bytes[0x3c] | (bytes[0x3d] << 8) | (bytes[0x3e] << 16) | (bytes[0x3f] << 24);
  if (peOffset <= 0 || peOffset + 26 >= bytes.length) {
    return { isValidPE: false, is64Bit: false };
  }
  // Check 'PE\0\0' signature
  const isPE =
    bytes[peOffset] === 0x50 &&
    bytes[peOffset + 1] === 0x45 &&
    bytes[peOffset + 2] === 0x00 &&
    bytes[peOffset + 3] === 0x00;
  if (!isPE) return { isValidPE: false, is64Bit: false };
  // Machine field (IMAGE_FILE_MACHINE_AMD64 = 0x8664)
  const machine = bytes[peOffset + 4] | (bytes[peOffset + 5] << 8);
  return { isValidPE: true, is64Bit: machine === 0x8664 };
}

export async function downloadAssetViaBlob(
  pkg: DownloadPackageOption
): Promise<{ ok: true; size: number } | { ok: false; error: string }> {
  try {
    const response = await fetch(pkg.url, { cache: 'no-store' });
    if (!response.ok) {
      return {
        ok: false,
        error: `No se pudo descargar ${pkg.filename} (HTTP ${response.status}).`,
      };
    }
    const buffer = await response.arrayBuffer();
    if (buffer.byteLength === 0) {
      return {
        ok: false,
        error: `El archivo ${pkg.filename} está vacío.`,
      };
    }
    if (pkg.id === 'exe') {
      const check = validateExecutableHeader(new Uint8Array(buffer));
      if (!check.isValidPE || !check.is64Bit) {
        return {
          ok: false,
          error: `El archivo recibido no es un ejecutable PE x64 válido.`,
        };
      }
    }
    const blob = new Blob([buffer], { type: pkg.mimeType });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = pkg.filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 4000);
    return { ok: true, size: buffer.byteLength };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Error de red al descargar el archivo.',
    };
  }
}

export async function probeAssetSizes(): Promise<Record<string, number | null>> {
  const entries = await Promise.all(
    DOWNLOAD_PACKAGES.map(async (pkg) => {
      try {
        const res = await fetch(pkg.url, { method: 'HEAD', cache: 'no-store' });
        if (!res.ok) return [pkg.id, null] as const;
        const len = Number(res.headers.get('content-length'));
        return [pkg.id, Number.isFinite(len) && len > 0 ? len : null] as const;
      } catch {
        return [pkg.id, null] as const;
      }
    })
  );
  return Object.fromEntries(entries);
}
