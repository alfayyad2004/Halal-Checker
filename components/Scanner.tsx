import React, { useRef, useEffect, useCallback, useState } from 'react';
import { CameraIcon, BarcodeIcon } from './icons';

interface ScannerProps {
  onCapture: (imageDataUrl: string) => void;
  onBarcodeScan: (barcode: string) => void;
  onCancel: () => void;
}

type ScanMode = 'ingredients' | 'barcode';

const Scanner: React.FC<ScannerProps> = ({ onCapture, onBarcodeScan, onCancel }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  // FIX: Initialize useRef with null to provide an initial value.
  const animationFrameId = useRef<number | null>(null);
  const [mode, setMode] = useState<ScanMode>('ingredients');
  const [barcodeDetector, setBarcodeDetector] = useState<any>(null);
  const [isBarcodeSupported, setIsBarcodeSupported] = useState(true);

  useEffect(() => {
    if ('BarcodeDetector' in window) {
      const detector = new (window as any).BarcodeDetector({ formats: ['ean_13', 'upc_a', 'qr_code'] });
      setBarcodeDetector(detector);
    } else {
      console.warn("BarcodeDetector API not supported in this browser.");
      setIsBarcodeSupported(false);
    }
  }, []);

  const stopVideoStream = useCallback(() => {
    if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
    }
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
  }, []);

  const detectBarcode = useCallback(async () => {
    if (videoRef.current && barcodeDetector && videoRef.current.readyState === 4) {
      const barcodes = await barcodeDetector.detect(videoRef.current);
      const overlayCanvas = overlayCanvasRef.current;
      const ctx = overlayCanvas?.getContext('2d');

      if (ctx && overlayCanvas) {
         ctx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
      }
      
      if (barcodes.length > 0) {
        stopVideoStream();
        onBarcodeScan(barcodes[0].rawValue);
      } else {
        animationFrameId.current = requestAnimationFrame(detectBarcode);
      }
    } else {
        animationFrameId.current = requestAnimationFrame(detectBarcode);
    }
  }, [barcodeDetector, onBarcodeScan, stopVideoStream]);
  
  const startVideoStream = useCallback(async () => {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia && videoRef.current) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
        });
        videoRef.current.srcObject = stream;
        await videoRef.current.play();

        if (overlayCanvasRef.current && videoRef.current) {
            overlayCanvasRef.current.width = videoRef.current.videoWidth;
            overlayCanvasRef.current.height = videoRef.current.videoHeight;
        }

        if (mode === 'barcode' && barcodeDetector) {
           animationFrameId.current = requestAnimationFrame(detectBarcode);
        }

      } catch (err) {
        console.error("Error accessing camera:", err);
        alert("Could not access the camera. Please ensure permissions are granted.");
        onCancel();
      }
    }
  }, [onCancel, mode, barcodeDetector, detectBarcode]);

  useEffect(() => {
    startVideoStream();
    return () => stopVideoStream();
  }, [startVideoStream, stopVideoStream]);

  const handleCapture = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      if (context) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        context.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        onCapture(dataUrl.split(',')[1]);
        stopVideoStream();
      }
    }
  };

  const InstructionText = () => {
    if (mode === 'ingredients') {
        return "Position item's ingredients in the frame";
    }
    return 'Scanning for barcode...';
  }

  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col items-center justify-center">
      <video ref={videoRef} className="absolute top-0 left-0 w-full h-full object-cover"></video>
      <canvas ref={overlayCanvasRef} className="absolute top-0 left-0 w-full h-full object-cover pointer-events-none"></canvas>
      <div className="absolute inset-0 bg-black bg-opacity-25"></div>
      
      <div className="absolute top-0 left-0 w-full p-4 flex justify-center bg-gradient-to-b from-black/50 to-transparent">
        <div className="bg-gray-800/50 backdrop-blur-sm p-1 rounded-full flex gap-1">
            <button onClick={() => setMode('ingredients')} className={`px-4 py-2 text-sm font-semibold rounded-full transition-colors ${mode === 'ingredients' ? 'bg-white text-black' : 'text-white'}`}>Ingredients</button>
            {isBarcodeSupported && <button onClick={() => setMode('barcode')} className={`px-4 py-2 text-sm font-semibold rounded-full transition-colors ${mode === 'barcode' ? 'bg-white text-black' : 'text-white'}`}>Barcode</button>}
        </div>
      </div>

      <div className="relative w-11/12 max-w-xl aspect-[4/3] sm:aspect-video border-4 border-dashed border-white/80 rounded-2xl bg-white/10 flex items-center justify-center p-4">
         <p className="text-white text-lg font-semibold bg-black/50 px-4 py-2 rounded-lg"><InstructionText /></p>
      </div>
      
      <div className="absolute bottom-0 left-0 w-full p-8 flex justify-between items-center bg-gradient-to-t from-black/70 to-transparent">
        <button onClick={onCancel} className="text-white bg-gray-700/50 backdrop-blur-sm px-6 py-3 rounded-full text-lg font-semibold shadow-lg hover:bg-gray-600/70 transition-colors">
          Cancel
        </button>
        {mode === 'ingredients' && (
          <button onClick={handleCapture} className="p-4 bg-white rounded-full shadow-2xl ring-4 ring-white/50 hover:scale-110 transition-transform focus:outline-none" aria-label="Capture Image">
            <CameraIcon className="w-8 h-8 text-gray-800" />
          </button>
        )}
         <div className="w-[108px]"></div> {/* Spacer to balance the cancel button */}
      </div>

      <canvas ref={canvasRef} className="hidden"></canvas>
    </div>
  );
};

export default Scanner;