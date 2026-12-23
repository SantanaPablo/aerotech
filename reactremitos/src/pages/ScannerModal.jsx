import React, { useEffect } from "react";
import { Html5QrcodeScanner, Html5QrcodeSupportedFormats } from "html5-qrcode";

const ScannerModal = ({ onScan, onClose }) => {
  useEffect(() => {
    const scanner = new Html5QrcodeScanner(
      "reader",
      { 
        fps: 20,
        qrbox: { width: 300, height: 100 }, 
        rememberLastUsedCamera: true,
        formatsToSupport: [Html5QrcodeSupportedFormats.CODE_128],
        videoConstraints: {
          facingMode: "environment",
          focusMode: "continuous",
          width: { ideal: 1920, min: 1280 }, 
          height: { ideal: 1080, min: 720 }
        }
      },
      false
    );

    scanner.render(
      (decodedText) => {
        scanner.clear();
        onScan(decodedText);
      },
      () => {}
    );

    return () => {
      try {
        scanner.clear();
      } catch {
        // El lector puede estar detenido al desmontar.
      }
    };
  }, [onScan]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col overflow-auto bg-slate-950/95 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="titulo-escaner">
      <div className="mx-auto flex w-full max-w-lg items-center justify-between gap-4 p-4 text-white">
        <h2 id="titulo-escaner" className="text-xl font-semibold">Escanear código</h2>
        <button type="button" onClick={onClose} aria-label="Cerrar escáner" className="at-accion at-accion--secundaria">
          &times;
        </button>
      </div>
      <div className="flex-1 flex flex-col items-center justify-center p-4">
        <div id="reader" className="w-full max-w-md bg-white rounded-xl overflow-hidden shadow-2xl pb-4"></div>
      </div>
    </div>
  );
};

export default ScannerModal;
