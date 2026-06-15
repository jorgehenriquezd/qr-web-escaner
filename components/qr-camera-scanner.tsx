'use client';

import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, CameraOff, RefreshCw, Play, Pause, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface QRCameraScannerProps {
  onScanSuccess: (value: string) => void;
  active: boolean;
}

export default function QRCameraScanner({ onScanSuccess, active }: QRCameraScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playBeepRef = useRef<() => void>(() => {});
  
  const [permissionState, setPermissionState] = useState<'prompt' | 'granted' | 'denied' | 'loading'>('loading');
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [scannerActive, setScannerActive] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isSearchingDevices, setIsSearchingDevices] = useState<boolean>(false);
  
  // Create synth beep using browser's AudioContext
  useEffect(() => {
    playBeepRef.current = () => {
      try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioContextClass) return;
        const audioCtx = new AudioContextClass();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        
        oscillator.type = 'sine';
        oscillator.frequency.value = 1046.50; // High C note, perfect for a pleasing clear beep.
        gainNode.gain.setValueAtTime(0.12, audioCtx.currentTime);
        
        oscillator.start(audioCtx.currentTime);
        oscillator.stop(audioCtx.currentTime + 0.12);
      } catch (err) {
        console.warn('Synthetic audio beep not permitted or failed:', err);
      }
    };
  }, []);

  // Sync state with active prop
  useEffect(() => {
    const timer = setTimeout(() => {
      setScannerActive(active);
    }, 0);
    return () => clearTimeout(timer);
  }, [active]);

  // Handle enumerating video devices
  const updateVideoDevices = async () => {
    setIsSearchingDevices(true);
    try {
      const allDevices = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = allDevices.filter(device => device.kind === 'videoinput');
      setDevices(videoInputs);
      
      // Select the rear camera by default if it exists, otherwise the first camera
      if (videoInputs.length > 0) {
        const backCamera = videoInputs.find(device => 
          device.label.toLowerCase().includes('back') || 
          device.label.toLowerCase().includes('trasera') ||
          device.label.toLowerCase().includes('environment')
        );
        setSelectedDeviceId(prev => prev || (backCamera ? backCamera.deviceId : videoInputs[0].deviceId));
      }
    } catch (err) {
      console.error('Error listing camera devices:', err);
    } finally {
      setIsSearchingDevices(false);
    }
  };

  // Start/stop camera stream dependencies: selectedDeviceId, scannerActive, active
  useEffect(() => {
    let stream: MediaStream | null = null;
    let animationFrameId: number;
    let isMounted = true;

    async function initCamera() {
      if (!active || !scannerActive) {
        if (videoRef.current) {
          videoRef.current.srcObject = null;
        }
        return;
      }

      setPermissionState('loading');
      setErrorMsg('');

      try {
        const constraints: MediaStreamConstraints = {
          video: selectedDeviceId 
            ? { deviceId: { exact: selectedDeviceId } }
            : { facingMode: { ideal: 'environment' } }
        };

        const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
        
        if (!isMounted) {
          mediaStream.getTracks().forEach(track => track.stop());
          return;
        }

        stream = mediaStream;
        setPermissionState('granted');

        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          videoRef.current.setAttribute('playsinline', 'true'); // Required for iOS
          try {
            await videoRef.current.play();
          } catch (playErr) {
            console.warn('Playing video stream interrupted:', playErr);
          }
        }

        // Trigger updating available devices so labels are populated (they depend on permission granted)
        updateVideoDevices();
      } catch (err: any) {
        if (isMounted) {
          console.error('Camera access error:', err);
          setPermissionState('denied');
          if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
            setErrorMsg('Permiso de cámara denegado. Por favor habilita el acceso en tu navegador.');
          } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
            setErrorMsg('No se encontró ninguna cámara de video disponible.');
          } else {
            setErrorMsg('Error al conectar con la cámara: ' + (err.message || 'Error desconocido'));
          }
        }
      }
    }

    initCamera();

    // Loop logic to decode frames
    const tick = () => {
      if (!isMounted) return;
      
      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA && scannerActive && active) {
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          // Adjust canvas size to match the incoming stream size
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'dontInvert',
          });

          if (code && code.data.trim()) {
            // Trigger haptic feedback if mobile and supported
            if (typeof navigator !== 'undefined' && navigator.vibrate) {
              navigator.vibrate(100);
            }
            playBeepRef.current();
            onScanSuccess(code.data);
            
            // Momentarily pause scanner to avoid triple-scans
            setScannerActive(false);
            setTimeout(() => {
              if (isMounted) setScannerActive(true);
            }, 2500);
          }
        }
      }
      animationFrameId = requestAnimationFrame(tick);
    };

    animationFrameId = requestAnimationFrame(tick);

    return () => {
      isMounted = false;
      cancelAnimationFrame(animationFrameId);
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [selectedDeviceId, scannerActive, active, onScanSuccess]);

  const toggleScannerState = () => {
    setScannerActive(prev => !prev);
  };

  const handleDeviceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedDeviceId(e.target.value);
  };

  return (
    <div id="camera-scanner-wrapper" className="flex flex-col items-center w-full max-w-lg mx-auto bg-app-surface border border-gray-100 rounded-3xl p-5 md:p-6 shadow-xl relative overflow-hidden transition-all">
      {/* Hidden processing canvas */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Cam preview frame */}
      <div id="video-frame-container" className="w-full aspect-[4/3] rounded-2xl relative overflow-hidden bg-slate-950 border-2 border-primary/20 flex flex-col items-center justify-center">
        
        {/* Invisible original HTML5 Video */}
        <video
          ref={videoRef}
          className="absolute inset-0 w-full h-full object-cover"
          playsInline
          muted
        />

        {/* Viewfinder overlay */}
        <AnimatePresence>
          {active && scannerActive && permissionState === 'granted' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center z-10 pointer-events-none">
              {/* Central scanning focus boundary box */}
              <div id="guide-box" className="w-56 h-56 md:w-64 md:h-64 border-2 border-dashed border-success/80 rounded-2xl relative flex items-center justify-center flex-shrink-0">
                
                {/* Visual corners */}
                <div className="absolute -top-1.5 -left-1.5 w-6 h-6 border-t-4 border-l-4 border-success rounded-tl-lg" />
                <div className="absolute -top-1.5 -right-1.5 w-6 h-6 border-t-4 border-r-4 border-success rounded-tr-lg" />
                <div className="absolute -bottom-1.5 -left-1.5 w-6 h-6 border-b-4 border-l-4 border-success rounded-bl-lg" />
                <div className="absolute -bottom-1.5 -right-1.5 w-6 h-6 border-b-4 border-r-4 border-success rounded-br-lg" />

                {/* Simulated scan laser */}
                <motion.div
                  id="scanner-laser"
                  className="absolute left-0 right-0 h-1.5 bg-gradient-to-r from-transparent via-success to-transparent shadow-[0_0_12px_var(--color-scanner-line)] z-20"
                  initial={{ top: '10%' }}
                  animate={{ top: '90%' }}
                  transition={{
                    duration: 2.2,
                    repeat: Infinity,
                    repeatType: 'reverse',
                    ease: 'easeInOut',
                  }}
                />
              </div>

              <div className="mt-4 px-4 py-1.5 rounded-full bg-slate-900/80 text-white text-xs backdrop-blur-md shadow-lg border border-white/10 font-medium tracking-wide">
                Apunta al código QR
              </div>
            </div>
          )}
        </AnimatePresence>

        {/* Screen: Scanner Paused Overlay */}
        <AnimatePresence>
          {permissionState === 'granted' && !scannerActive && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/90 backdrop-blur-sm flex flex-col items-center justify-center text-white p-6 text-center z-20"
            >
              <div className="p-3 bg-white/10 text-white rounded-full mb-3">
                <Pause className="w-6 h-6 animate-pulse" />
              </div>
              <h3 className="text-lg font-semibold mb-1">Escáner Pausado</h3>
              <p className="text-white/60 text-sm max-w-xs mb-4">La lectura de cámara está detenida temporalmente.</p>
              <button
                id="btn-resume-camera"
                onClick={toggleScannerState}
                className="px-5 py-2.5 bg-success text-white text-sm font-semibold rounded-xl hover:bg-success/90 hover:scale-105 active:scale-95 shadow-md flex items-center gap-2 cursor-pointer transition-all"
              >
                <Play className="w-4 h-4 fill-current" /> Reanudar Escáner
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Screen: Loading Camera */}
        {active && permissionState === 'loading' && (
          <div className="absolute inset-0 bg-slate-950 flex flex-col items-center justify-center text-white z-10">
            <RefreshCw className="w-8 h-8 text-primary animate-spin mb-3" />
            <p className="text-xs text-white/50 tracking-wide font-mono uppercase">Iniciando cámara...</p>
          </div>
        )}

        {/* Screen: Permission Denied or Errors */}
        {active && permissionState === 'denied' && (
          <div className="absolute inset-0 bg-slate-900 p-6 flex flex-col items-center justify-center text-white text-center z-20">
            <div className="p-3 bg-danger/10 text-danger rounded-2xl mb-4">
              <CameraOff className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold mb-2 text-danger-light">Sin acceso a cámara</h3>
            <p className="text-white/70 text-xs leading-relaxed max-w-sm mb-4">
              {errorMsg}
            </p>
            <div className="flex flex-col gap-2 w-full max-w-xs">
              <button
                id="btn-retry-camera"
                onClick={() => {
                  setPermissionState('loading');
                  updateVideoDevices();
                  // Trigger direct flow toggle
                  setScannerActive(false);
                  setTimeout(() => setScannerActive(true), 150);
                }}
                className="w-full px-4 py-2 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary-hover shadow-lg transition-all cursor-pointer"
              >
                Reintentar Conexión
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Control bar / dropdown */}
      {permissionState === 'granted' && (
        <div id="scanner-bottom-controls" className="w-full mt-4 flex flex-col md:flex-row items-center gap-3 bg-gray-50 p-3 rounded-2xl border border-gray-100">
          
          {/* Dropdown devices selector */}
          <div className="relative flex-1 w-full flex items-center gap-2">
            <Camera className="w-4 h-4 text-text-muted flex-shrink-0" />
            <select
              id="camera-select-dropdown"
              value={selectedDeviceId}
              onChange={handleDeviceChange}
              className="w-full text-xs font-medium bg-transparent text-text-main border-none focus:outline-none focus:ring-0 select-none py-1 cursor-pointer pr-4"
              disabled={devices.length <= 1}
            >
              {devices.length === 0 ? (
                <option value="">Cámara Predeterminada</option>
              ) : (
                devices.map((device, idx) => (
                  <option key={device.deviceId} value={device.deviceId} className="bg-white text-text-main">
                    {device.label || `Cámara ${idx + 1}`}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto justify-end flex-shrink-0 border-t md:border-t-0 border-gray-100 pt-2.5 md:pt-0">
            {/* Quick reload cameras list */}
            <button
              id="btn-refresh-cameras"
              onClick={updateVideoDevices}
              title="Buscar cámaras"
              className="p-2 text-text-muted hover:text-primary hover:bg-gray-100 rounded-lg cursor-pointer transition-colors"
              disabled={isSearchingDevices}
            >
              <RefreshCw className={`w-4 h-4 ${isSearchingDevices ? 'animate-spin' : ''}`} />
            </button>

            {/* Play / pause track reading */}
            <button
              id="btn-play-pause-track"
              onClick={toggleScannerState}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all scroll-smooth cursor-pointer ${
                scannerActive 
                  ? 'bg-danger/10 text-danger hover:bg-danger/20' 
                  : 'bg-success/10 text-success hover:bg-success/20'
              }`}
            >
              {scannerActive ? (
                <>
                  <Pause className="w-3.5 h-3.5" /> Pausar
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" /> Reanudar
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
