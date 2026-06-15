'use client';

import React, { useState, useEffect } from 'react';
import { Menu, Camera, FileImage, History, HelpCircle, ShieldAlert, Sparkles, Check, CheckCircle2, Bookmark, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Components
import QRCameraScanner from '@/components/qr-camera-scanner';
import QRFileScanner from '@/components/qr-file-scanner';
import ScanHistory, { ScannedRecord } from '@/components/scan-history';
import ScanResultModal from '@/components/scan-result-modal';
import SidebarDrawer from '@/components/sidebar-drawer';

// Mobile Hook use
import { useIsMobile } from '@/hooks/use-mobile';

export default function Home() {
  const isMobile = useIsMobile();
  const [selectedTab, setSelectedTab] = useState<'camera' | 'file' | 'history' | 'about'>('camera');
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [scannedValue, setScannedValue] = useState<string | null>(null);
  const [history, setHistory] = useState<ScannedRecord[]>([]);
  const [hasMounted, setHasMounted] = useState<boolean>(false);

  // Load history safely on client mount
  useEffect(() => {
    const stored = localStorage.getItem('qr_scans_history');
    let parsed: ScannedRecord[] = [];
    if (stored) {
      try {
        parsed = JSON.parse(stored);
      } catch (err) {
        console.error('Error loading history from localStorage:', err);
      }
    }
    
    // Defer mounting and state setters to prevent render-cascading errors in strict rulesets
    const timer = setTimeout(() => {
      setHistory(parsed);
      setHasMounted(true);
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  const detectQRType = (val: string): ScannedRecord['type'] => {
    const s = val.trim().toLowerCase();
    if (/^https?:\/\//i.test(s) || /^(www\.)?[\da-z.-]+\.[a-z.]{2,6}/i.test(s)) {
      return 'url';
    }
    if (s.startsWith('mailto:')) {
      return 'email';
    }
    if (s.startsWith('tel:')) {
      return 'phone';
    }
    if (s.startsWith('geo:')) {
      return 'geo';
    }
    return 'text';
  };

  const handleScanSuccess = (value: string) => {
    setScannedValue(value);

    const newRecord: ScannedRecord = {
      id: Math.random().toString(36).substring(2, 9),
      value,
      timestamp: Date.now(),
      type: detectQRType(value),
    };

    setHistory((prev) => {
      const updated = [newRecord, ...prev];
      localStorage.setItem('qr_scans_history', JSON.stringify(updated));
      return updated;
    });
  };

  const handleDeleteRecord = (id: string) => {
    setHistory((prev) => {
      const updated = prev.filter((item) => item.id !== id);
      localStorage.setItem('qr_scans_history', JSON.stringify(updated));
      return updated;
    });
  };

  const handleClearAllHistory = () => {
    setHistory([]);
    localStorage.removeItem('qr_scans_history');
  };

  // Skip rendering until client-side hydration completes to prevent server-to-client UI conflicts
  if (!hasMounted) {
    return (
      <div id="loader-premount" className="min-h-screen bg-app-bg flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mb-3" />
        <span className="text-xs text-text-muted font-bold font-mono tracking-wide uppercase">Cargando Escáner...</span>
      </div>
    );
  }

  return (
    <div id="app-root-frame" className="min-h-screen flex flex-col bg-app-bg text-text-main relative">
      
      {/* Visual background ambient details */}
      <div className="absolute top-0 left-1/4 w-80 h-80 bg-primary/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-12 right-1/4 w-96 h-96 bg-secondary/5 rounded-full blur-3xl pointer-events-none" />

      {/* Primary Sticky Header */}
      <header id="primary-header" className="sticky top-0 z-40 w-full bg-white/90 backdrop-blur-md border-b border-gray-150 py-3.5 px-4 md:px-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          
          {/* Left part: Hamburger menu with Brand Logo */}
          <div className="flex items-center gap-3">
            <button
              id="header-btn-toggle-drawer"
              onClick={() => setDrawerOpen(true)}
              className="p-2 hover:bg-slate-50 border border-gray-100 rounded-xl text-text-muted hover:text-text-main transition-colors cursor-pointer"
              title="Abrir menú"
            >
              <Menu className="w-5.5 h-5.5" />
            </button>

            <div className="flex items-center gap-2">
              <div className="w-8.5 h-8.5 rounded-xl bg-primary flex items-center justify-center text-white font-extrabold text-sm shadow-md">
                QR
              </div>
              <div className="hidden sm:block">
                <h1 className="text-sm font-extrabold text-text-main tracking-tight leading-none">Escáner QR</h1>
                <span className="text-[10px] text-text-muted font-mono leading-none">Instantáneo y Privado</span>
              </div>
            </div>
          </div>

          {/* Center part: Navigation Tabs (Header Nav bar for Large Resolutions) */}
          <nav className="hidden md:flex items-center bg-gray-50 p-1 rounded-xl border border-gray-100">
            <button
              id="top-nav-btn-camera"
              onClick={() => setSelectedTab('camera')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                selectedTab === 'camera'
                  ? 'bg-white text-primary shadow-xs border border-gray-150'
                  : 'text-text-muted hover:text-text-main'
              }`}
            >
              <Camera className="w-4 h-4" />
              Cámara
            </button>
            <button
              id="top-nav-btn-file"
              onClick={() => setSelectedTab('file')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                selectedTab === 'file'
                  ? 'bg-white text-primary shadow-xs border border-gray-150'
                  : 'text-text-muted hover:text-text-main'
              }`}
            >
              <FileImage className="w-4 h-4" />
              Archivo Imagen
            </button>
            <button
              id="top-nav-btn-history"
              onClick={() => setSelectedTab('history')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all  relative cursor-pointer ${
                selectedTab === 'history'
                  ? 'bg-white text-primary shadow-xs border border-gray-150'
                  : 'text-text-muted hover:text-text-main'
              }`}
            >
              <History className="w-4 h-4" />
              Historial
              {history.length > 0 && (
                <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-primary" />
              )}
            </button>
            <button
              id="top-nav-btn-about"
              onClick={() => setSelectedTab('about')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                selectedTab === 'about'
                  ? 'bg-white text-primary shadow-xs border border-gray-150'
                  : 'text-text-muted hover:text-text-main'
              }`}
            >
              <HelpCircle className="w-4 h-4" />
              Información
            </button>
          </nav>

          {/* Right part: Quick actions stat */}
          <div className="flex items-center gap-2">
            <div className="hidden lg:flex items-center gap-1.5 px-3 py-1 bg-success/8 text-success rounded-full border border-success/10 text-xs font-semibold">
              <span className="w-1.5 h-1.5 bg-success rounded-full animate-pulse" />
              Online & Seguro
            </div>
            {history.length > 0 && (
              <button
                id="header-btn-quick-history"
                onClick={() => setSelectedTab('history')}
                className="px-3.5 py-1.5 bg-primary/10 hover:bg-primary text-primary hover:text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs"
              >
                Historial ({history.length})
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Container Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8 flex flex-col justify-start relative z-10">
        
        {/* Animated Active Screen View */}
        <div id="active-panel-container" className="pt-2 pb-12 w-full">
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedTab}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.18, ease: 'easeInOut' }}
              className="w-full flex justify-center"
            >
              {selectedTab === 'camera' && (
                <div className="flex flex-col items-center w-full gap-5">
                  <div className="text-center max-w-md">
                    <span className="text-[10px] bg-primary/8 text-primary font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border border-primary/10 inline-block mb-2">
                      Lectura automática
                    </span>
                    <h2 className="text-xl font-black text-text-main tracking-tight md:text-2xl">
                      Escanear Códigos con Cámara
                    </h2>
                    <p className="text-xs text-text-muted leading-relaxed mt-1">
                      Concede acceso a tu cámara y escanea cualquier código QR instantáneamente. Es compatible con cámaras delanteras, traseras e iluminación ambiental.
                    </p>
                  </div>
                  
                  <QRCameraScanner
                    active={selectedTab === 'camera' && !drawerOpen}
                    onScanSuccess={handleScanSuccess}
                  />
                </div>
              )}

              {selectedTab === 'file' && (
                <div className="flex flex-col items-center w-full gap-5">
                  <div className="text-center max-w-md">
                    <span className="text-[10px] bg-secondary/8 text-secondary font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border border-secondary/10 inline-block mb-2">
                      Soporte de Galería
                    </span>
                    <h2 className="text-xl font-black text-text-main tracking-tight md:text-2xl">
                      Escanear Archivo de Imagen
                    </h2>
                    <p className="text-xs text-text-muted leading-relaxed mt-1">
                      ¿Tienes un código QR en una foto o captura de pantalla? Sube o arrastra la imagen aquí para analizarla y extraer su valor en milisegundos.
                    </p>
                  </div>
                  
                  <QRFileScanner onScanSuccess={handleScanSuccess} />
                </div>
              )}

              {selectedTab === 'history' && (
                <div className="w-full">
                  <ScanHistory
                    history={history}
                    onDeleteRecord={handleDeleteRecord}
                    onClearAll={handleClearAllHistory}
                    onSelectRecord={setScannedValue}
                    onNavigateToScanner={() => setSelectedTab('camera')}
                  />
                </div>
              )}

              {selectedTab === 'about' && (
                <div id="about-info-panel" className="w-full max-w-2xl bg-app-surface border border-gray-100 rounded-3xl p-6 md:p-8 shadow-xl">
                  
                  {/* Badge & Title */}
                  <div className="flex flex-col items-center text-center max-w-md mx-auto mb-8">
                    <div className="p-3 bg-primary-light text-primary rounded-2xl mb-3">
                      <Bookmark className="w-6 h-6 text-primary" />
                    </div>
                    <span className="text-[9px] font-extrabold uppercase tracking-widest text-text-muted">Garantía del Sistema</span>
                    <h2 className="text-lg font-black tracking-tight text-text-main mt-0.5 md:text-xl">
                      Información del Escáner QR
                    </h2>
                    <p className="text-xs text-text-muted leading-relaxed mt-1.5">
                      Una herramienta moderna de lectura, ligera y totalmente privada. Todo ocurre en la memoria del navegador.
                    </p>
                  </div>

                  {/* Bento feature grid list */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                    
                    {/* Item 1 */}
                    <div className="p-4 bg-gray-50/50 rounded-2xl border border-gray-100 flex gap-3.5">
                      <div className="p-2.5 bg-primary/10 text-primary rounded-xl flex-shrink-0 h-10 w-10 flex items-center justify-center">
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-text-main">Lectura Universal</h3>
                        <p className="text-[11px] text-text-muted leading-relaxed mt-1">
                          Escanea y procesa todos los formatos estándar de códigos QR como URLs de sitios web, direcciones de correo electrónico, números telefónicos, geo-ubicaciones y textos planos.
                        </p>
                      </div>
                    </div>

                    {/* Item 2 */}
                    <div className="p-4 bg-gray-50/50 rounded-2xl border border-gray-100 flex gap-3.5">
                      <div className="p-2.5 bg-success/10 text-success rounded-xl flex-shrink-0 h-10 w-10 flex items-center justify-center">
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-text-main">Privacidad Local</h3>
                        <p className="text-[11px] text-text-muted leading-relaxed mt-1">
                          Tu privacidad es la prioridad absoluta. Los fotogramas de video y las imágenes que subes son decodificados directamente en tu dispositivo y nunca se transmiten a internet.
                        </p>
                      </div>
                    </div>

                    {/* Item 3 */}
                    <div className="p-4 bg-gray-50/50 rounded-2xl border border-gray-100 flex gap-3.5">
                      <div className="p-2.5 bg-warning/10 text-warning rounded-xl flex-shrink-0 h-10 w-10 flex items-center justify-center">
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-text-main">Historial Integrado</h3>
                        <p className="text-[11px] text-text-muted leading-relaxed mt-1">
                          Todos los escaneos exitosos pasan a formar parte de un registro local. Almacenado de forma segura en el almacenamiento de tu navegador (localStorage), está disponible siempre que vuelvas.
                        </p>
                      </div>
                    </div>

                    {/* Item 4 */}
                    <div className="p-4 bg-gray-50/50 rounded-2xl border border-gray-100 flex gap-3.5">
                      <div className="p-2.5 bg-secondary/10 text-secondary rounded-xl flex-shrink-0 h-10 w-10 flex items-center justify-center">
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-text-main">Beep y Vibración</h3>
                        <p className="text-[11px] text-text-muted leading-relaxed mt-1">
                          Interactividad móvil mejorada: emite un sonido agradable (vía AudioContext sintético) y vibra en teléfonos celulares compatibles para notificar de manera háptica que el escaneo fue exitoso.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Informative advice foot */}
                  <div className="mt-6 p-4 rounded-2xl bg-primary/5 text-primary border border-primary/10 flex items-start gap-3">
                    <ShieldAlert className="w-5 h-5 mt-0.5 flex-shrink-0 text-primary" />
                    <div className="text-[11px] text-text-main leading-relaxed">
                      <span className="font-bold block mb-0.5">Indicaciones de Uso:</span>
                      1. Asegúrate de otorgar los permisos de cámara cuando tu navegador lo solicite.<br />
                      2. Si el escaneo en la oscuridad es dificultoso, sostén el código a una distancia de entre 15 y 30 cm de la cámara para que pueda enfocar correctamente.<br />
                      3. En iPads o dispositivos iOS, puedes alternar entre las cámaras traseras disponibles usando el menú de configuración de la cámara.
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Floating Bottom Quick Bar for Mobile Users (Aesthetics & Fast Navigation) */}
      <div id="mobile-bottom-tabs-dock" className="md:hidden fixed bottom-4 left-4 right-4 z-30 bg-white/95 backdrop-blur-md rounded-2xl border border-gray-100 shadow-xl py-2 px-3 flex justify-around">
        <button
          id="dock-btn-camera"
          onClick={() => setSelectedTab('camera')}
          className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all ${
            selectedTab === 'camera' ? 'text-primary scale-105' : 'text-text-muted hover:text-text-main'
          }`}
        >
          <Camera className="w-5 h-5" />
          <span className="text-[9px] font-bold">Cámara</span>
        </button>

        <button
          id="dock-btn-file"
          onClick={() => setSelectedTab('file')}
          className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all ${
            selectedTab === 'file' ? 'text-primary scale-105' : 'text-text-muted hover:text-text-main'
          }`}
        >
          <FileImage className="w-5 h-5" />
          <span className="text-[9px] font-bold">Archivo</span>
        </button>

        <button
          id="dock-btn-history"
          onClick={() => setSelectedTab('history')}
          className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all relative ${
            selectedTab === 'history' ? 'text-primary scale-105' : 'text-text-muted hover:text-text-main'
          }`}
        >
          <History className="w-5 h-5" />
          {history.length > 0 && (
            <span className="absolute top-2 right-4 w-1.5 h-1.5 rounded-full bg-primary" />
          )}
          <span className="text-[9px] font-bold">Historial</span>
        </button>

        <button
          id="dock-btn-menu"
          onClick={() => setDrawerOpen(true)}
          className="flex flex-col items-center gap-1 p-2 rounded-xl text-text-muted hover:text-text-main"
          title="Abrir menú completo"
        >
          <Menu className="w-5 h-5" />
          <span className="text-[9px] font-bold">Menú</span>
        </button>
      </div>

      {/* Sidebar Sliding Drawer on Mobile */}
      <SidebarDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        selectedTab={selectedTab}
        setSelectedTab={setSelectedTab}
        totalHistoryCount={history.length}
        onClearAll={handleClearAllHistory}
      />

      {/* Scanned Results Popup Dialog */}
      <ScanResultModal
        value={scannedValue}
        onClose={() => setScannedValue(null)}
      />

    </div>
  );
}
