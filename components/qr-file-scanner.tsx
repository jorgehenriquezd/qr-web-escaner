'use client';

import React, { useState, useRef } from 'react';
import jsQR from 'jsqr';
import { Upload, Image as ImageIcon, AlertCircle, FileUp, Sparkles, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface QRFileScannerProps {
  onScanSuccess: (value: string) => void;
}

export default function QRFileScanner({ onScanSuccess }: QRFileScannerProps) {
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [success, setSuccess] = useState<boolean>(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Parse and decode QR code from file
  const decodeQRFromFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Por favor, selecciona un archivo de imagen válido (PNG, JPG, WebP o SVG).');
      return;
    }

    setErrorMsg('');
    setIsProcessing(true);
    setSuccess(false);

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setImageSrc(dataUrl);

      // Create browser Image to draw onto Canvas
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            setErrorMsg('No se pudo inicializar el procesador de imágenes del navegador.');
            setIsProcessing(false);
            return;
          }

          ctx.drawImage(img, 0, 0);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height);

          if (code && code.data && code.data.trim()) {
            setSuccess(true);
            setTimeout(() => {
              onScanSuccess(code.data);
              setIsProcessing(false);
            }, 600);
          } else {
            setErrorMsg('No se detectó ningún código QR en la imagen. Intenta con otra foto que tenga un QR claro.');
            setIsProcessing(false);
          }
        } catch (err: any) {
          console.error('Error parsing QR image:', err);
          setErrorMsg('Error al procesar la imagen: ' + (err.message || 'Intente de nuevo.'));
          setIsProcessing(false);
        }
      };

      img.onerror = () => {
        setErrorMsg('Error al cargar el archivo de imagen.');
        setIsProcessing(false);
      };

      img.src = dataUrl;
    };

    reader.onerror = () => {
      setErrorMsg('Error al leer el archivo.');
      setIsProcessing(false);
    };

    reader.readAsDataURL(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      decodeQRFromFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      decodeQRFromFile(e.target.files[0]);
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  const handleReset = (e: React.MouseEvent) => {
    e.stopPropagation();
    setImageSrc(null);
    setErrorMsg('');
    setSuccess(false);
    setIsProcessing(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div id="file-scanner-wrapper" className="w-full max-w-lg mx-auto bg-app-surface border border-gray-100 rounded-3xl p-5 md:p-6 shadow-xl relative transition-all">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
        id="qr-image-uploader-input"
      />

      <div
        id="dropzone-container"
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={triggerFileSelect}
        className={`w-full aspect-[4/3] rounded-2xl border-2 border-dashed flex flex-col items-center justify-center p-6 text-center cursor-pointer transition-all relative overflow-hidden ${
          dragActive
            ? 'border-primary bg-primary-light/40 scale-[0.99] shadow-inner'
            : imageSrc
            ? 'border-gray-200 bg-gray-50/50'
            : 'border-gray-300 hover:border-primary hover:bg-gray-50'
        }`}
      >
        <AnimatePresence mode="wait">
          {imageSrc ? (
            <motion.div
              key="previewed"
              className="absolute inset-0 w-full h-full flex flex-col items-center justify-center p-3 z-10"
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
            >
              <img
                src={imageSrc}
                alt="QR subido preview"
                className="max-h-[70%] max-w-[90%] object-contain rounded-lg shadow-md border border-gray-200 bg-white"
              />
              
              <div className="absolute top-3 right-3 flex gap-2">
                <button
                  id="btn-clear-uploaded-image"
                  onClick={handleReset}
                  className="px-3 py-1.5 bg-danger hover:bg-danger/90 text-white rounded-lg text-xs font-semibold shadow transition-all cursor-pointer"
                >
                  Cambiar imagen
                </button>
              </div>

              {/* Status processing */}
              {isProcessing && (
                <div className="absolute inset-0 bg-white/80 backdrop-blur-xs flex flex-col items-center justify-center z-20">
                  {success ? (
                    <motion.div 
                      initial={{ scale: 0.7 }}
                      animate={{ scale: 1 }}
                      className="p-3 bg-success/15 text-success rounded-full flex items-center justify-center mb-2"
                    >
                      <Check className="w-8 h-8 animate-bounce" />
                    </motion.div>
                  ) : (
                    <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mb-3" />
                  )}
                  <p className="text-xs font-bold text-text-main animate-pulse">
                    {success ? '¡Destino decodificado!' : 'Analizando imagen...'}
                  </p>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="empty-dropzone"
              className="flex flex-col items-center"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <div className={`p-4 rounded-2xl mb-4 transition-all duration-300 ${
                dragActive ? 'bg-primary/20 text-primary scale-110' : 'bg-primary-light text-primary'
              }`}>
                {dragActive ? (
                  <FileUp className="w-8 h-8 animate-pulse" />
                ) : (
                  <Upload className="w-8 h-8 text-primary" />
                )}
              </div>
              <h3 className="text-sm font-bold text-text-main mb-1.5 md:text-base">
                Suelta tu imagen o haz clic para buscar
              </h3>
              <p className="text-xs text-text-muted max-w-xs leading-relaxed">
                Sube una captura de pantalla o foto que contenga un código QR. Formatos admitidos: PNG, JPG, SVG y WebP.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Render error bar */}
      <AnimatePresence>
        {errorMsg && (
          <motion.div
            id="file-scan-error"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="mt-4 p-4 rounded-xl bg-danger/10 text-danger border border-danger/15 flex items-start gap-2.5 text-xs font-medium"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <span className="font-bold">Error al decodificar:</span> {errorMsg}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Small informative tip */}
      <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-text-muted font-medium bg-gray-50 py-2 px-3 rounded-xl border border-gray-100">
        <Sparkles className="w-3.5 h-3.5 text-warning" />
        <span>Consejo: Asegúrate de que el código QR esté bien enfocado e iluminado.</span>
      </div>
    </div>
  );
}
