import React, { useState, useCallback } from 'react';
import Scanner from './components/Scanner';
import ResultDisplay from './components/ResultDisplay';
import LoadingSpinner from './components/LoadingSpinner';
import { CameraIcon, BarcodeIcon, ShoppingBasketIcon } from './components/icons';
import { analyzeImageForHalalStatus, analyzeBarcodeForHalalStatus } from './services/geminiService';
import type { AnalysisResult } from './types';

const App: React.FC = () => {
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingMessage, setLoadingMessage] = useState<string>('');
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const startAnalysis = (message: string) => {
    setIsScanning(false);
    setIsLoading(true);
    setLoadingMessage(message);
    setError(null);
  }

  const handleCapture = useCallback(async (base64Image: string) => {
    startAnalysis('The AI is checking the ingredients from the image...');
    try {
      const result = await analyzeImageForHalalStatus(base64Image);
      setAnalysisResult(result);
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
      setError(`Failed to analyze image: ${errorMessage}`);
      setAnalysisResult(null);
    } finally {
      setIsLoading(false);
    }
  }, []);
  
  const handleBarcodeScan = useCallback(async (barcode: string) => {
    startAnalysis(`Searching for product with barcode: ${barcode}...`);
     try {
      const result = await analyzeBarcodeForHalalStatus(barcode);
      setAnalysisResult(result);
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
      setError(`Failed to analyze barcode: ${errorMessage}`);
      setAnalysisResult(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleReset = () => {
    setIsScanning(false);
    setIsLoading(false);
    setAnalysisResult(null);
    setError(null);
    setLoadingMessage('');
  };

  const renderContent = () => {
    if (isLoading) {
      return <LoadingSpinner message={loadingMessage} />;
    }
    if (error) {
      return (
        <div className="text-center p-6 bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-200 rounded-lg">
          <p className="font-semibold">Error</p>
          <p>{error}</p>
          <button onClick={handleReset} className="mt-4 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700">Try Again</button>
        </div>
      );
    }
    if (analysisResult) {
      return <ResultDisplay result={analysisResult} onReset={handleReset} />;
    }
    return (
      <div className="text-center">
        <div className="mx-auto mb-6 bg-green-100 dark:bg-green-900/50 p-6 rounded-full w-fit shadow-md">
            <ShoppingBasketIcon className="w-20 h-20 text-green-600 dark:text-green-300" />
        </div>
        <h1 className="text-4xl sm:text-5xl font-extrabold text-gray-900 dark:text-white tracking-tight">Is It Halal?</h1>
        <p className="mt-4 text-lg text-gray-600 dark:text-gray-300 max-w-xl mx-auto">
          Use our AI-powered scanner to check a food product's ingredients or barcode to help determine its Halal status.
        </p>
        <button
          onClick={() => setIsScanning(true)}
          className="mt-10 inline-flex items-center gap-3 bg-green-600 text-white font-bold py-4 px-8 rounded-full hover:bg-green-700 transition-all duration-300 transform hover:scale-105 shadow-xl text-xl"
        >
          <CameraIcon className="w-7 h-7" />
          Start Scanning
        </button>
        
        <div className="mt-12 pt-8 border-t border-gray-200 dark:border-gray-700">
            <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-4">How It Works</h2>
            <div className="flex flex-col md:flex-row justify-center gap-6 max-w-3xl mx-auto">
                <div className="flex-1 text-left p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <p className="font-bold text-green-600 dark:text-green-400">1. Scan Ingredients</p>
                    <p className="text-sm text-gray-600 dark:text-gray-300">Point your camera at the product's ingredient list for a direct analysis.</p>
                </div>
                 <div className="flex-1 text-left p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <p className="font-bold text-green-600 dark:text-green-400">2. Scan Barcode</p>
                    <p className="text-sm text-gray-600 dark:text-gray-300">Alternatively, scan the product's barcode to search for information online.</p>
                </div>
                 <div className="flex-1 text-left p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <p className="font-bold text-green-600 dark:text-green-400">3. Get Results</p>
                    <p className="text-sm text-gray-600 dark:text-gray-300">Receive an AI-powered determination: Halal, Haram, or Doubtful.</p>
                </div>
            </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 flex flex-col items-center justify-center p-4 sm:p-6 transition-colors duration-300">
      <main className="w-full max-w-4xl">
        {isScanning && <Scanner onCapture={handleCapture} onBarcodeScan={handleBarcodeScan} onCancel={() => setIsScanning(false)} />}
        <div className="bg-white dark:bg-gray-800/50 dark:backdrop-blur-sm shadow-2xl rounded-3xl p-6 sm:p-10 border border-gray-200 dark:border-gray-700">
           {renderContent()}
        </div>
        <footer className="text-center mt-8 text-gray-500 dark:text-gray-400 text-sm">
          <p>Powered by Gemini AI. This is not a religious ruling. Always double-check with certified authorities.</p>
          <p>&copy; {new Date().getFullYear()} Halal Scanner AI. All Rights Reserved.</p>
        </footer>
      </main>
    </div>
  );
};

export default App;
