'use client';

import React, { useEffect } from 'react';
import { Camera, FileImage, History, HelpCircle, X, Shield, Info, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface SidebarDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  selectedTab: 'camera' | 'file' | 'history' | 'about';
  setSelectedTab: (tab: 'camera' | 'file' | 'history' | 'about') => void;
  totalHistoryCount: number;
  onClearAll: () => void;
}

export default function SidebarDrawer({
  isOpen,
  onClose,
  selectedTab,
  setSelectedTab,
  totalHistoryCount,
  onClearAll,
}: SidebarDrawerProps) {
  
  // Prevent body scrolling when drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleTabClick = (tab: 'camera' | 'file' | 'history' | 'about') => {
    setSelectedTab(tab);
    onClose();
  };

  const navItems = [
    {
      id: 'camera' as const,
      label: 'Escanear con Cámara',
      icon: Camera,
      description: 'Usa tu cámara trasera o delantera',
    },
    {
      id: 'file' as const,
      label: 'Subir Archivo Imagen',
      icon: FileImage,
      description: 'Carga una foto o captura con QR',
    },
    {
      id: 'history' as const,
      label: 'Historial de Escaneos',
      icon: History,
      badge: totalHistoryCount > 0 ? totalHistoryCount : undefined,
      description: 'Ver y gestionar códigos antiguos',
    },
    {
      id: 'about' as const,
      label: 'Acerca del Escáner',
      icon: HelpCircle,
      description: 'Formatos soportados e información',
    },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <div id="drawer-system-root" className="fixed inset-0 z-50 flex overflow-hidden">
          {/* Backdrop blur overlay */}
          <motion.div
            id="drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-md cursor-pointer"
          />

          {/* Drawer container panel */}
          <motion.div
            id="drawer-surface"
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 20, stiffness: 220 }}
            className="relative w-full max-w-xs h-full bg-app-surface border-r border-gray-100 flex flex-col shadow-2xl justify-between"
          >
            {/* Header */}
            <div>
              <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-primary-light/30">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center text-white font-black text-sm shadow-md">
                    QR
                  </div>
                  <div>
                    <h2 className="text-sm font-extrabold text-text-main tracking-tight leading-none">Escáner QR</h2>
                    <span className="text-[10px] text-text-muted font-mono tracking-wide font-medium">Versión Web 1.1</span>
                  </div>
                </div>
                <button
                  id="btn-close-drawer"
                  onClick={onClose}
                  className="p-1.5 hover:bg-gray-100 rounded-lg text-text-muted hover:text-text-main cursor-pointer transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Navigation Items list */}
              <nav className="p-4 flex flex-col gap-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isSelected = selectedTab === item.id;
                  return (
                    <button
                      id={`drawer-btn-tab-${item.id}`}
                      key={item.id}
                      onClick={() => handleTabClick(item.id)}
                      className={`w-full flex items-center gap-3.5 p-3 rounded-2xl text-left transition-all relative group cursor-pointer ${
                        isSelected 
                          ? 'bg-primary/10 text-primary font-bold' 
                          : 'hover:bg-slate-50 text-text-muted hover:text-text-main'
                      }`}
                    >
                      <div className={`p-2 rounded-xl transition-colors ${
                        isSelected ? 'bg-primary text-white shadow-sm' : 'bg-gray-100 group-hover:bg-white text-text-muted group-hover:text-text-main'
                      }`}>
                        <Icon className="w-4.5 h-4.5" />
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold">{item.label}</span>
                          {item.badge !== undefined && (
                            <span className="text-[10px] px-2 py-0.5 font-bold rounded-full bg-primary text-white shadow-xs">
                              {item.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-text-muted font-normal mt-0.5 truncate leading-none">
                          {item.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Bottom Actions footer */}
            <div className="p-4 border-t border-gray-100 bg-slate-50/50">
              {totalHistoryCount > 0 && (
                <button
                  id="drawer-btn-clear-history"
                  onClick={() => {
                    if (confirm('¿Estás seguro de que quieres borrar todo tu historial de escaneos? Esta acción no se puede deshacer.')) {
                      onClearAll();
                      onClose();
                    }
                  }}
                  className="w-full flex items-center justify-center gap-2 p-2.5 bg-danger/10 hover:bg-danger text-danger hover:text-white rounded-xl text-xs font-bold transition-all border border-danger/10 mb-4 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  Limpiar Todo el Historial
                </button>
              )}

              <div id="drawer-legal-footer" className="p-3 bg-white border border-gray-100 rounded-xl flex items-start gap-2.5">
                <Shield className="w-4 h-4 text-success flex-shrink-0 mt-0.5" />
                <div className="text-[10px] text-text-muted leading-relaxed">
                  <span className="font-semibold text-text-main block mb-0.5">Escáner 100% Privado</span>
                  Tus datos se procesan localmente en el dispositivo. Nada se envía a servidores externos.
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
