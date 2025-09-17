import React from 'react';
import { AnalysisResult, HalalStatus } from '../types';
import { CheckCircleIcon, XCircleIcon, QuestionMarkCircleIcon, LinkIcon } from './icons';

interface ResultDisplayProps {
  result: AnalysisResult;
  onReset: () => void;
}

const statusConfig = {
  [HalalStatus.HALAL]: {
    text: "Halal",
    bgColor: "bg-green-100 dark:bg-green-900/50",
    textColor: "text-green-800 dark:text-green-200",
    borderColor: "border-green-500",
    Icon: CheckCircleIcon,
  },
  [HalalStatus.HARAM]: {
    text: "Haram",
    bgColor: "bg-red-100 dark:bg-red-900/50",
    textColor: "text-red-800 dark:text-red-200",
    borderColor: "border-red-500",
    Icon: XCircleIcon,
  },
  [HalalStatus.DOUBTFUL]: {
    text: "Doubtful",
    bgColor: "bg-yellow-100 dark:bg-yellow-900/50",
    textColor: "text-yellow-800 dark:text-yellow-200",
    borderColor: "border-yellow-500",
    Icon: QuestionMarkCircleIcon,
  }
};

const ResultDisplay: React.FC<ResultDisplayProps> = ({ result, onReset }) => {
  const config = statusConfig[result.determination];

  return (
    <div className="w-full max-w-2xl mx-auto p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-xl space-y-6 animate-fade-in">
      <div className={`p-6 rounded-xl border-2 ${config.borderColor} ${config.bgColor}`}>
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <config.Icon className={`w-16 h-16 ${config.textColor}`} />
          <div className="text-center sm:text-left">
            <p className="text-lg font-medium text-gray-600 dark:text-gray-400">Determination</p>
            <h2 className={`text-4xl font-bold ${config.textColor}`}>{config.text}</h2>
          </div>
        </div>
      </div>
      
      <div className="space-y-4 text-gray-800 dark:text-gray-200">
        <div>
          <h3 className="text-xl font-semibold mb-2 text-gray-900 dark:text-white">Reasoning</h3>
          <p className="text-base leading-relaxed bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg">{result.reason}</p>
        </div>
        
        {result.ingredients && result.ingredients.length > 0 && (
          <div>
            <h3 className="text-xl font-semibold mb-2 text-gray-900 dark:text-white">Key Ingredients Analyzed</h3>
            <ul className="space-y-2">
              {result.ingredients.map((ingredient, index) => (
                <li key={index} className="flex items-center gap-2 bg-gray-50 dark:bg-gray-700/50 p-3 rounded-lg">
                  <span className={`w-2 h-2 rounded-full ${config.bgColor.split(' ')[0].replace('-100', '-500')}`}></span>
                  <span className="font-medium">{ingredient}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {result.groundingChunks && result.groundingChunks.length > 0 && (
          <div>
            <h3 className="text-xl font-semibold mb-2 text-gray-900 dark:text-white">Sources</h3>
             <ul className="space-y-2">
              {result.groundingChunks.map((chunk, index) => (
                <li key={index} className="bg-gray-50 dark:bg-gray-700/50 p-3 rounded-lg">
                   <a href={chunk.web.uri} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-blue-600 dark:text-blue-400 hover:underline">
                      <LinkIcon className="w-5 h-5 flex-shrink-0" />
                      <span className="truncate">{chunk.web.title || chunk.web.uri}</span>
                   </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <button
        onClick={onReset}
        className="w-full mt-4 flex items-center justify-center gap-2 bg-blue-600 text-white font-bold py-3 px-6 rounded-lg hover:bg-blue-700 transition-all duration-300 transform hover:scale-105 shadow-md"
      >
        Scan Another Item
      </button>
    </div>
  );
};

export default ResultDisplay;
