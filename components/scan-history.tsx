'use client';

import React, { useState, useMemo } from 'react';
import { Search, Trash2, Copy, Check, ExternalLink, Filter, Calendar, FileText, Globe, Mail, Phone, MapPin, Sparkles, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export interface ScannedRecord {
  id: string;
  value: string;
  timestamp: number;
  type: 'url' | 'email' | 'phone' | 'text' | 'geo';
}

interface ScanHistoryProps {
  history: ScannedRecord[];
  onDeleteRecord: (id: string) => void;
  onClearAll: () => void;
  onSelectRecord: (value: string) => void;
  onNavigateToScanner: () => void;
}

export default function ScanHistory({
  history,
  onDeleteRecord,
  onClearAll,
  onSelectRecord,
  onNavigateToScanner,
}: ScanHistoryProps) {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filterType, setFilterType] = useState<'all' | 'url' | 'text' | 'other'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (e: React.MouseEvent, id: string, text: string) => {
    e.stopPropagation(); // Prevent launching result view details
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch (err) {
      console.error('Failed to copy history item:', err);
    }
  };

  const getRelativeTime = (timestamp: number): string => {
    try {
      const now = new Date();
      const date = new Date(timestamp);
      const diffMs = now.getTime() - date.getTime();
      
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMins / 60);

      if (diffMins < 1) {
        return 'Hace unos instantes';
      }
      if (diffMins < 60) {
        return `Hace ${diffMins} ${diffMins === 1 ? 'minuto' : 'minutos'}`;
      }
      if (diffHours < 24) {
        return `Hace ${diffHours} ${diffHours === 1 ? 'hora' : 'horas'}`;
      }
      
      // Standard local date string if older
      return date.toLocaleDateString('es-ES', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch (_) {
      return 'Reciente';
    }
  };

  const isLinkClass = (val: string): boolean => {
    try {
      const url = new URL(val);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch (_) {
      const pattern = /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([\/\w .-]*)*\/?$/i;
      return pattern.test(val);
    }
  };

  const cleanLink = (val: string): string => {
    if (/^https?:\/\//i.test(val)) return val;
    return `https://${val}`;
  };

  const filteredHistory = useMemo(() => {
    return history.filter(item => {
      // 1. Text Search Filter
      const matchesSearch = item.value.toLowerCase().includes(searchTerm.toLowerCase());
      if (!matchesSearch) return false;

      // 2. Tab Category Filter
      if (filterType === 'all') return true;
      if (filterType === 'url') return item.type === 'url';
      if (filterType === 'text') return item.type === 'text';
      if (filterType === 'other') {
        return item.type === 'email' || item.type === 'phone' || item.type === 'geo';
      }
      return true;
    });
  }, [history, searchTerm, filterType]);

  const getIconForType = (type: ScannedRecord['type']) => {
    switch (type) {
      case 'url':
        return Globe;
      case 'email':
        return Mail;
      case 'phone':
        return Phone;
      case 'geo':
        return MapPin;
      default:
        return FileText;
    }
  };

  const getLabelForType = (type: ScannedRecord['type']) => {
    switch (type) {
      case 'url':
        return 'Enlace Web';
      case 'email':
        return 'Email';
      case 'phone':
        return 'Teléfono';
      case 'geo':
        return 'Ubicación';
      default:
        return 'Texto Plano';
    }
  };

  const getColorClassForType = (type: ScannedRecord['type']) => {
    switch (type) {
      case 'url':
        return 'bg-primary/8 text-primary border-primary/10';
      case 'email':
        return 'bg-warning/8 text-warning border-warning/10';
      case 'phone':
        return 'bg-success/8 text-success border-success/10';
      case 'geo':
        return 'bg-danger/8 text-danger border-danger/10';
      default:
        return 'bg-slate-100 text-text-muted border-gray-150';
    }
  };

  return (
    <div id="history-box-wrapper" className="w-full max-w-2xl mx-auto flex flex-col gap-5">
      {/* Header operations bar */}
      <div className="bg-app-surface border border-gray-100 rounded-3xl p-4 md:p-6 shadow-xl flex flex-col gap-4">
        
        {/* Title row */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-extrabold text-text-main tracking-tight md:text-lg">
              Historial de Escaneos
            </h2>
            <p className="text-xs text-text-muted">
              {history.length === 0 
                ? 'Ningún elemento guardado' 
                : `${history.length} ${history.length === 1 ? 'código registrado' : 'códigos registrados'}`
              }
            </p>
          </div>
          
          {history.length > 0 && (
            <button
              id="btn-history-clear-all"
              onClick={() => {
                if (confirm('¿Deseas eliminar permanentemente todo el historial?')) {
                  onClearAll();
                }
              }}
              className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-danger hover:bg-danger/10 rounded-xl border border-danger/10 transition-all cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Borrar Todo
            </button>
          )}
        </div>

        {history.length > 0 && (
          <div className="flex flex-col md:flex-row gap-3 w-full">
            {/* Search Bar Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="search-history-input"
                type="text"
                placeholder="Buscar por contenido..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 hover:bg-gray-50/80 focus:bg-white text-xs rounded-xl focus:outline-none border border-gray-100 focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all text-text-main"
              />
            </div>

            {/* Quick Category Tab Filters */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-thin">
              <button
                id="filter-history-all"
                onClick={() => setFilterType('all')}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  filterType === 'all'
                    ? 'bg-primary text-white shadow-md'
                    : 'bg-gray-50 hover:bg-gray-100 text-text-muted'
                }`}
              >
                Todos
              </button>
              <button
                id="filter-history-url"
                onClick={() => setFilterType('url')}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  filterType === 'url'
                    ? 'bg-primary text-white shadow-md'
                    : 'bg-gray-50 hover:bg-gray-100 text-text-muted'
                }`}
              >
                Enlaces
              </button>
              <button
                id="filter-history-text"
                onClick={() => setFilterType('text')}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  filterType === 'text'
                    ? 'bg-primary text-white shadow-md'
                    : 'bg-gray-50 hover:bg-gray-100 text-text-muted'
                }`}
              >
                Texto
              </button>
              <button
                id="filter-history-other"
                onClick={() => setFilterType('other')}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  filterType === 'other'
                    ? 'bg-primary text-white shadow-md'
                    : 'bg-gray-50 hover:bg-gray-100 text-text-muted'
                }`}
              >
                Otros
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Scanned Items Results List */}
      <div className="w-full">
        {history.length === 0 ? (
          <div id="history-empty-state" className="bg-app-surface border border-gray-100 rounded-3xl p-10 text-center shadow-xl flex flex-col items-center justify-center">
            <div className="p-4 bg-primary-light text-primary rounded-3xl mb-4">
              <FileText className="w-8 h-8 text-primary" />
            </div>
            <h3 className="text-base font-extrabold text-text-main mb-1">
              Tu historial de escaneo está vacío
            </h3>
            <p className="text-xs text-text-muted max-w-sm leading-relaxed mb-5">
              Escanea tu primer código QR para guardarlo automáticamente de forma local. Podrás ver tus códigos, copiarlos y acceder a ellos rápidamente.
            </p>
            <button
              id="history-btn-goto-scanner"
              onClick={onNavigateToScanner}
              className="px-5 py-2.5 bg-primary text-white font-bold text-xs rounded-xl hover:bg-primary-hover shadow-lg hover:scale-105 active:scale-95 transition-all cursor-pointer"
            >
              Comenzar a Escanear
            </button>
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="bg-app-surface border border-gray-100 rounded-3xl p-8 text-center shadow-xl flex flex-col items-center justify-center">
            <AlertCircle className="w-6 h-6 text-text-muted mb-2" />
            <p className="text-xs text-text-muted font-bold mb-1">No se encontraron resultados</p>
            <p className="text-[11px] text-text-muted max-w-xs leading-none">
              Prueba cambiando tu búsqueda o seleccionando otro filtro de formato.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            <AnimatePresence initial={false}>
              {filteredHistory.map((item, idx) => {
                const Icon = getIconForType(item.type);
                const colorTheme = getColorClassForType(item.type);
                const typeLabel = getLabelForType(item.type);
                const hasLink = isLinkClass(item.value);
                const isCopied = copiedId === item.id;

                return (
                  <motion.div
                    key={item.id}
                    id={`history-item-row-${item.id}`}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ delay: Math.min(idx * 0.04, 0.25) }}
                    onClick={() => onSelectRecord(item.value)}
                    className="group w-full bg-app-surface border border-gray-100 hover:border-primary/25 rounded-2xl p-4 flex gap-3.5 items-start text-left cursor-pointer shadow-xs hover:shadow-md transition-all duration-300 relative overflow-hidden"
                  >
                    {/* Format Type badge */}
                    <div className={`p-2.5 rounded-xl border flex-shrink-0 flex items-center justify-center ${colorTheme}`}>
                      <Icon className="w-4.5 h-4.5" />
                    </div>

                    {/* Value content details */}
                    <div className="flex-1 min-w-0 pr-12">
                      <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                        <span className="text-[9px] font-extrabold uppercase tracking-wider text-text-muted px-1.5 py-0.5 rounded-md bg-gray-100 leading-none">
                          {typeLabel}
                        </span>
                        <span className="text-[9px] font-medium text-text-muted flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {getRelativeTime(item.timestamp)}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-text-main line-clamp-1 break-all group-hover:text-primary transition-colors">
                        {item.value}
                      </p>
                    </div>

                    {/* Float operations bar right */}
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-1 z-10">
                      {/* Copy action icon */}
                      <button
                        id={`btn-copy-history-item-${item.id}`}
                        onClick={(e) => handleCopy(e, item.id, item.value)}
                        className={`p-2 rounded-xl border transition-colors flex items-center justify-center cursor-pointer ${
                          isCopied 
                            ? 'bg-success/10 text-success border-success/15' 
                            : 'bg-white hover:bg-slate-50 border-gray-100 hover:border-gray-200 text-text-muted hover:text-text-main'
                        }`}
                        title="Copiar este valor"
                      >
                        {isCopied ? (
                          <Check className="w-3.5 h-3.5 animate-scale-up" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>

                      {/* Direct launch link if URL */}
                      {hasLink && (
                        <a
                          id={`link-visit-history-item-${item.id}`}
                          href={cleanLink(item.value)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="p-2 bg-primary/10 hover:bg-primary text-primary hover:text-white rounded-xl border border-primary/10 flex items-center justify-center transition-all cursor-pointer"
                          title="Visitar enlace"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}

                      {/* Delete action indicator */}
                      <button
                        id={`btn-delete-history-item-${item.id}`}
                        onClick={(e) => {
                          e.stopPropagation(); // Avoid launch summary
                          onDeleteRecord(item.id);
                        }}
                        className="p-2 bg-white hover:bg-danger/10 text-text-muted hover:text-danger rounded-xl border border-gray-100 hover:border-danger/10 flex items-center justify-center transition-all cursor-pointer"
                        title="Eliminar del historial"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}
