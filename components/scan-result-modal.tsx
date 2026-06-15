'use client';

import React, { useState, useEffect } from 'react';
import { Copy, ExternalLink, Share2, Check, X, Globe, FileText, Phone, Mail, Calendar, MapPin } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ScanResultModalProps {
  value: string | null;
  onClose: () => void;
}

export default function ScanResultModal({ value, onClose }: ScanResultModalProps) {
  const [copied, setCopied] = useState<boolean>(false);
  const [canShare, setCanShare] = useState<boolean>(false);

  useEffect(() => {
    // Check if web sharing is supported in current browser/frame context
    if (typeof navigator !== 'undefined' && typeof navigator.share !== 'undefined') {
      const timer = setTimeout(() => {
        setCanShare(true);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleCopy = async () => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text:', err);
    }
  };

  const handleShare = async () => {
    if (!value) return;
    try {
      await navigator.share({
        title: 'Código QR Escaneado',
        text: value,
        url: isURL(value) ? value : undefined,
      });
    } catch (err) {
      console.warn('Sharing cancelled or failed:', err);
    }
  };

  const isURL = (str: string): boolean => {
    try {
      const url = new URL(str);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch (_) {
      // Direct simple regex test as fallback for domains like google.com
      const pattern = /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([\/\w .-]*)*\/?$/i;
      return pattern.test(str);
    }
  };

  const cleanURL = (str: string): string => {
    if (/^https?:\/\//i.test(str)) {
      return str;
    }
    return `https://${str}`;
  };

  // Content classification
  const getQRTypeDetails = (str: string) => {
    const s = str.trim();
    if (isURL(s)) {
      return {
        label: 'Enlace Web',
        color: 'bg-primary/10 text-primary border-primary/20',
        icon: Globe,
        actionLabel: 'Visitar Sitio Web',
        actionHref: cleanURL(s),
      };
    }
    if (s.toLowerCase().startsWith('mailto:')) {
      const email = s.substring(7).split('?')[0];
      return {
        label: 'Correo Electrónico',
        color: 'bg-warning/10 text-warning border-warning/20',
        icon: Mail,
        actionLabel: 'Redactar Correo',
        actionHref: s,
      };
    }
    if (s.toLowerCase().startsWith('tel:')) {
      return {
        label: 'Número de Teléfono',
        color: 'bg-success/10 text-success border-success/20',
        icon: Phone,
        actionLabel: 'Llamar Teléfono',
        actionHref: s,
      };
    }
    if (s.toLowerCase().startsWith('smsto:')) {
      return {
        label: 'Mensaje SMS',
        color: 'bg-secondary/10 text-secondary border-secondary/20',
        icon: Phone,
        actionLabel: 'Enviar SMS',
        actionHref: s,
      };
    }
    if (s.toLowerCase().startsWith('geo:')) {
      return {
        label: 'Coordenadas Geográficas',
        color: 'bg-danger/10 text-danger border-danger/20',
        icon: MapPin,
        actionLabel: 'Abrir en Mapas',
        actionHref: `https://maps.google.com/?q=${s.substring(4)}`,
      };
    }
    return {
      label: 'Texto Plano',
      color: 'bg-slate-100 text-text-muted border-gray-250',
      icon: FileText,
      actionLabel: null,
      actionHref: null,
    };
  };

  const typeDetails = value ? getQRTypeDetails(value) : null;
  const TypeIcon = typeDetails?.icon;

  return (
    <AnimatePresence>
      {value && (
        <div id="result-modal-root" className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop blur */}
          <motion.div
            id="result-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.6 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm cursor-pointer"
          />

          {/* Modal Content */}
          <motion.div
            id="result-modal-surface"
            initial={{ scale: 0.9, opacity: 0, y: 15 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 15 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className="relative w-full max-w-md bg-white rounded-3xl border border-gray-100 p-6 shadow-2xl overflow-hidden z-10"
          >
            {/* Top close */}
            <button
              id="btn-close-result"
              onClick={onClose}
              className="absolute top-4 right-4 p-1.5 bg-gray-50 hover:bg-gray-100 text-text-muted hover:text-text-main rounded-xl cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Badgified QR Type Header */}
            <div className="flex flex-col items-center text-center mt-3">
              {typeDetails && TypeIcon && (
                <div className={`p-3.5 rounded-2xl mb-3 flex items-center justify-center border ${typeDetails.color}`}>
                  <TypeIcon className="w-6 h-6" />
                </div>
              )}
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">Código Detectado</span>
              <h2 className="text-lg font-extrabold text-text-main tracking-tight mt-0.5">
                {typeDetails?.label || 'Resultado de Lectura'}
              </h2>
            </div>

            {/* Content Textarea-like Display */}
            <div className="mt-5 relative">
              <label className="text-[10px] font-extrabold uppercase tracking-widest text-text-muted/80 block mb-1.5 pl-1">
                Contenido decodificado
              </label>
              <div id="scanned-raw-content" className="w-full bg-gray-50 border border-gray-100 rounded-2xl p-4 text-xs font-mono text-text-main break-all max-h-48 overflow-y-auto selection:bg-primary-light selection:text-primary leading-relaxed shadow-inner">
                {value}
              </div>
            </div>

            {/* Direct primary context actions */}
            <div className="mt-5 flex flex-col gap-2">
              {typeDetails?.actionHref && typeDetails.actionLabel && (
                <a
                  id="link-result-action"
                  href={typeDetails.actionHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-primary text-white hover:bg-primary-hover font-bold text-xs rounded-2xl shadow-md transition-all hover:scale-[1.01] active:scale-95"
                >
                  <ExternalLink className="w-4 h-4" />
                  {typeDetails.actionLabel}
                </a>
              )}

              <div className="flex gap-2 w-full">
                {/* Copy button */}
                <button
                  id="btn-copy-result-raw"
                  onClick={handleCopy}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-bold text-xs border transition-all cursor-pointer ${
                    copied
                      ? 'bg-success-light border-success/20 text-success'
                      : 'bg-white hover:bg-gray-50 border-gray-200 text-text-main'
                  }`}
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 animate-scale-up" /> Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" /> Copiar contenido
                    </>
                  )}
                </button>

                {/* Share button */}
                {canShare && (
                  <button
                    id="btn-share-result"
                    onClick={handleShare}
                    className="flex-shrink-0 p-2.5 bg-white hover:bg-gray-50 border border-gray-200 text-text-main rounded-xl flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer"
                    title="Compartir resultado"
                  >
                    <Share2 className="w-4.5 h-4.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Hint tag */}
            <p className="mt-5 text-[10px] text-text-muted text-center italic">
              Este resultado se ha guardado de forma segura en tu historial local.
            </p>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
