import React, { useEffect, useState } from 'react';
import { Archive, Check, Download, FileCode2, Laptop, MonitorDown, X } from 'lucide-react';
import {
  DOWNLOAD_PACKAGES,
  type DownloadPackageOption,
  downloadAssetViaBlob,
  formatBytes,
  probeAssetSizes,
} from '../lib/downloadPackages';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface DownloadModalProps {
  open: boolean;
  onClose: () => void;
}

export const DownloadModal: React.FC<DownloadModalProps> = ({ open, onClose }) => {
  const [sizes, setSizes] = useState<Record<string, number | null>>({});
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [showPwaGuide, setShowPwaGuide] = useState(false);

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  useEffect(() => {
    if (!open) return;
    setStatusMsg(null);
    probeAssetSizes().then(setSizes);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const primaryPkg = DOWNLOAD_PACKAGES.find((p) => p.primary)!;
  const secondaryPkgs = DOWNLOAD_PACKAGES.filter((p) => !p.primary);

  const handleDownload = async (pkg: DownloadPackageOption) => {
    setDownloadingId(pkg.id);
    setStatusMsg(null);
    const result = await downloadAssetViaBlob(pkg);
    setDownloadingId(null);
    if (result.ok) {
      setStatusMsg({
        kind: 'ok',
        text: `Descarga iniciada: ${pkg.filename} (${formatBytes(result.size)})`,
      });
    } else {
      setStatusMsg({
        kind: 'err',
        text: result.error,
      });
    }
  };

  const handlePwaAction = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) {
        setStatusMsg({ kind: 'ok', text: 'Aplicación web instalada correctamente.' });
      }
      return;
    }
    setShowPwaGuide((v) => !v);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="download-modal-title"
        className="w-full max-w-xl rounded-[28px] border border-white/15 bg-[#111111] p-6 text-[#f4f4f0] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-[#9b92b3]">
              Distribución sin conexión
            </p>
            <h2 id="download-modal-title" className="mt-1 text-2xl font-normal tracking-tight text-white">
              Descargar aplicación nativa
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana de descarga"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/25 text-white/80 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-[#ff5a2d]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Opción principal: Windows x64 .exe */}
        <div className="mt-5 rounded-3xl bg-[#d9e3d8] p-5 text-[#0d0d0d]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-black/70">
              <MonitorDown className="h-4 w-4" />
              Recomendado · Windows 10 / 11 (x64)
            </span>
            <span className="font-mono text-xs tabular-nums text-black/75">
              {sizes[primaryPkg.id] ? formatBytes(sizes[primaryPkg.id]) : 'Ejecutable x64'}
            </span>
          </div>

          <h3 className="mt-2 text-xl font-medium text-black">{primaryPkg.title}</h3>
          <p className="mt-0.5 text-sm text-black/75">{primaryPkg.subtitle}</p>

          <ul className="mt-3 space-y-1 text-xs text-black/80">
            {primaryPkg.details.map((line) => (
              <li key={line}>• {line}</li>
            ))}
          </ul>

          <button
            type="button"
            disabled={downloadingId !== null}
            onClick={() => handleDownload(primaryPkg)}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#ff5a2d] px-5 py-3 text-sm font-medium text-black transition hover:bg-[#ff7048] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            {downloadingId === primaryPkg.id
              ? 'Preparando Biorreactor.exe...'
              : 'Descargar Biorreactor.exe'}
          </button>
        </div>

        {/* Opciones secundarias */}
        <div className="mt-5">
          <p className="mb-2.5 text-xs uppercase tracking-wider text-white/60">
            Opciones secundarias
          </p>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {secondaryPkgs.map((pkg) => (
              <button
                key={pkg.id}
                type="button"
                disabled={downloadingId !== null}
                onClick={() => handleDownload(pkg)}
                className="flex flex-col items-start justify-between rounded-2xl border border-white/15 bg-white/5 p-3.5 text-left transition hover:border-white/35 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#ff5a2d] disabled:opacity-60"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  {pkg.id === 'zip' ? (
                    <Archive className="h-4 w-4 text-[#d9e3d8]" />
                  ) : (
                    <FileCode2 className="h-4 w-4 text-[#9b92b3]" />
                  )}
                  <span className="font-mono text-[11px] tabular-nums text-white/55">
                    {sizes[pkg.id] ? formatBytes(sizes[pkg.id]) : pkg.id.toUpperCase()}
                  </span>
                </div>
                <span className="mt-2.5 text-sm font-medium text-white">{pkg.title}</span>
                <span className="mt-0.5 text-xs text-white/60">{pkg.subtitle}</span>
              </button>
            ))}

            {/* Opción secundaria: Instalación PWA */}
            <button
              type="button"
              onClick={handlePwaAction}
              className="flex flex-col items-start justify-between rounded-2xl border border-white/15 bg-white/5 p-3.5 text-left transition hover:border-white/35 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#ff5a2d]"
            >
              <div className="flex w-full items-center justify-between gap-2">
                {isInstalled ? (
                  <Check className="h-4 w-4 text-[#6be0a0]" />
                ) : (
                  <Laptop className="h-4 w-4 text-[#ff5a2d]" />
                )}
                <span className="font-mono text-[11px] text-white/55">PWA</span>
              </div>
              <span className="mt-2.5 text-sm font-medium text-white">
                {isInstalled ? 'PWA instalada' : 'Instalar PWA'}
              </span>
              <span className="mt-0.5 text-xs text-white/60">
                {isInstalled
                  ? 'Ejecutándose en modo independiente'
                  : isInstallable
                  ? 'Instalar acceso directo offline'
                  : 'Instrucciones para navegador'}
              </span>
            </button>
          </div>
        </div>

        {showPwaGuide && !isInstalled && (
          <div className="mt-3 rounded-2xl border border-white/15 bg-white/5 p-3.5 text-xs text-white/80">
            {isIOS ? (
              <p>
                En Safari para iOS: pulsa <strong>Compartir</strong> y selecciona{' '}
                <strong>Añadir a la pantalla de inicio</strong>.
              </p>
            ) : (
              <p>
                En Edge o Chrome de escritorio: haz clic en el ícono de{' '}
                <strong>Instalar aplicación</strong> en la barra de direcciones (o menú ⋮ →{' '}
                <em>Guardar y compartir → Instalar Biorreactor Pastel</em>).
              </p>
            )}
          </div>
        )}

        {statusMsg && (
          <p
            role="status"
            className={`mt-4 rounded-2xl border px-3.5 py-2.5 text-xs ${
              statusMsg.kind === 'ok'
                ? 'border-[#6be0a0]/40 bg-[#6be0a0]/10 text-[#6be0a0]'
                : 'border-[#ff6b6b]/40 bg-[#ff6b6b]/10 text-[#ff6b6b]'
            }`}
          >
            {statusMsg.text}
          </p>
        )}
      </div>
    </div>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-40 rounded-full border border-[#ff5a2d]/50 bg-[#111111] px-3.5 py-1.5 text-xs text-[#f4f4f0] shadow-lg"
    >
      Modo sin conexión · Usando caché local
    </div>
  );
};
