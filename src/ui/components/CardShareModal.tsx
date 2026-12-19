import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  MessageCircle,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import type { OwnedCard } from '@domain/models/collection';
import {
  buildCardShareMessage,
  buildWhatsAppShareUrl,
  detectShareCapabilities,
  type ShareMessagePreset,
} from '../share/cardShareFormatter';
import { renderCardSharePng, type CardShareAsset } from '../share/cardShareImage';

interface CardShareModalProps {
  readonly card: OwnedCard;
  readonly trainerName: string;
  readonly onClose: () => void;
  readonly onNotify: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

const PRESETS: readonly { id: ShareMessagePreset; label: string }[] = [
  { id: 'hype', label: 'Presumir' },
  { id: 'value', label: 'Con valor' },
  { id: 'short', label: 'Corto' },
];

export function CardShareModal({
  card,
  trainerName,
  onClose,
  onNotify,
}: CardShareModalProps) {
  const [preset, setPreset] = useState<ShareMessagePreset>('hype');
  const [message, setMessage] = useState<string>(() =>
    buildCardShareMessage(card, trainerName, 'hype'),
  );
  const [asset, setAsset] = useState<CardShareAsset | null>(null);
  const [rendering, setRendering] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [copied, setCopied] = useState(false);
  const copiedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
      }
    };
  }, []);

  const capabilities = useMemo(
    () => detectShareCapabilities(typeof navigator !== 'undefined' ? navigator : undefined),
    [],
  );

  useEffect(() => {
    let cancelled = false;
    let createdUrl: string | null = null;
    setRendering(true);
    setAsset(null);

    void renderCardSharePng(card, trainerName)
      .then((generated) => {
        if (cancelled) {
          URL.revokeObjectURL(generated.previewUrl);
          return;
        }
        createdUrl = generated.previewUrl;
        setAsset(generated);
      })
      .catch(() => {
        if (!cancelled) {
          onNotify('No se pudo generar la postal PNG, pero podés compartir el mensaje.', 'info');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setRendering(false);
        }
      });

    return () => {
      cancelled = true;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [card, trainerName, onNotify]);

  const handleSelectPreset = (nextPreset: ShareMessagePreset) => {
    setPreset(nextPreset);
    setMessage(buildCardShareMessage(card, trainerName, nextPreset));
  };

  const handleNativeShare = async () => {
    if (sharing || typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
      return;
    }
    const trimmed = message.trim();
    const title = `${card.snapshot.name} — PokéVault`;

    setSharing(true);
    try {
      if (asset && capabilities.canShareFiles) {
        await navigator.share({
          title,
          text: trimmed,
          files: [asset.file],
        });
      } else {
        await navigator.share({
          title,
          text: trimmed,
        });
      }
      onNotify('¡Tarjeta compartida!', 'success');
    } catch (error) {
      if (
        (error instanceof DOMException || error instanceof Error) &&
        error.name === 'AbortError'
      ) {
        return;
      }
      onNotify('No se pudo abrir el menú de compartir. Probá con WhatsApp o Descargar PNG.', 'info');
    } finally {
      setSharing(false);
    }
  };

  const handleOpenWhatsApp = () => {
    const url = buildWhatsAppShareUrl(message);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleDownloadPng = () => {
    if (!asset) return;
    const link = document.createElement('a');
    link.href = asset.previewUrl;
    link.download = asset.filename;
    link.click();
    onNotify('Postal PNG descargada. ¡Ya podés adjuntarla en WhatsApp o cualquier app!', 'success');
  };

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message.trim());
      setCopied(true);
      onNotify('Mensaje copiado al portapapeles.', 'success');
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
      }
      copiedTimerRef.current = window.setTimeout(() => {
        copiedTimerRef.current = null;
        setCopied(false);
      }, 1800);
    } catch {
      onNotify('No se pudo copiar automáticamente. Seleccioná el texto y copialo.', 'info');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Compartir ${card.snapshot.name}`}
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/85 p-0 backdrop-blur-md sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border-2 border-emerald-400/30 bg-slate-900/95 p-5 shadow-[0_24px_64px_rgba(0,0,0,0.85)] sm:rounded-3xl sm:p-6"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40">
              <Share2 className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2 className="font-game truncate text-xl font-bold text-white">
                Compartir tarjeta
              </h2>
              <p className="truncate text-xs text-slate-400">
                {card.snapshot.name} • {card.snapshot.setName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar compartir"
            className="rounded-xl bg-white/10 p-2 text-slate-200 hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-[220px_1fr]">
          {/* Postcard PNG Live Preview */}
          <div className="flex flex-col items-center gap-2">
            <div className="relative flex aspect-[5/7] w-full max-w-[220px] items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-slate-950 shadow-xl">
              {rendering ? (
                <div className="flex flex-col items-center gap-2 text-slate-400">
                  <Sparkles className="h-6 w-6 animate-spin text-amber-300" />
                  <span className="text-[11px] font-bold">Generando postal...</span>
                </div>
              ) : asset ? (
                <img
                  src={asset.previewUrl}
                  alt={`Postal de ${card.snapshot.name}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="px-4 text-center text-xs text-slate-400">
                  Vista previa no disponible
                </span>
              )}
            </div>
            <span className="text-[10px] font-bold text-slate-400">
              Postal PNG lista para enviar
            </span>
          </div>

          {/* Message Editor & Share Actions */}
          <div className="flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="share-card-message"
                  className="text-xs font-extrabold text-slate-200"
                >
                  Mensaje personalizado
                </label>
                <div className="flex items-center gap-1">
                  {PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectPreset(p.id)}
                      className={`rounded-lg px-2 py-1 text-[10px] font-black transition ${
                        preset === p.id
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-white/10 text-slate-300 hover:bg-white/20'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                id="share-card-message"
                rows={4}
                maxLength={900}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Escribí un mensaje para acompañar tu carta..."
                className="w-full resize-none rounded-2xl border border-white/15 bg-slate-950/90 p-3 text-xs leading-relaxed font-medium text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
              />
              <p className="text-right text-[10px] font-semibold text-slate-500">
                {message.length} / 900
              </p>
            </div>

            <div className="space-y-2.5">
              {capabilities.canShareFiles || capabilities.canShareText ? (
                <button
                  type="button"
                  disabled={sharing || rendering}
                  onClick={() => void handleNativeShare()}
                  className="game-btn font-game flex w-full items-center justify-center gap-2 rounded-2xl border-emerald-700 bg-gradient-to-b from-emerald-400 to-teal-600 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg disabled:opacity-50"
                >
                  <Share2 className="h-4 w-4" />
                  {sharing
                    ? 'Abriendo apps...'
                    : capabilities.canShareFiles
                      ? 'Compartir imagen y mensaje'
                      : 'Compartir por otra app'}
                </button>
              ) : null}

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleOpenWhatsApp}
                  className="game-btn inline-flex items-center justify-center gap-1.5 rounded-2xl border-green-800 bg-gradient-to-b from-green-500 to-emerald-700 px-4 py-2.5 text-xs font-black text-white"
                >
                  <MessageCircle className="h-4 w-4" />
                  Enviar por WhatsApp
                </button>

                <button
                  type="button"
                  disabled={!asset || rendering}
                  onClick={handleDownloadPng}
                  className="game-btn inline-flex items-center justify-center gap-1.5 rounded-2xl border-indigo-800 bg-indigo-600/90 px-4 py-2.5 text-xs font-black text-white disabled:opacity-50"
                >
                  <Download className="h-4 w-4" />
                  Descargar PNG
                </button>
              </div>

              {capabilities.canCopyText ? (
                <button
                  type="button"
                  onClick={() => void handleCopyMessage()}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-extrabold text-slate-300 transition hover:bg-white/10 hover:text-white"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-300" />
                      Mensaje copiado
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copiar mensaje
                    </>
                  )}
                </button>
              ) : null}

              {!capabilities.canShareFiles ? (
                <p className="text-[11px] leading-snug text-slate-400">
                  Tip: en escritorio podés descargar la postal PNG y arrastrarla directo a tu chat de WhatsApp Web junto con el mensaje.
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
