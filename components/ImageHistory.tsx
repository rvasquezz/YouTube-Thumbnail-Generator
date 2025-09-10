import React from 'react';
import type { ImageState } from '../types';
import { useTranslation } from '../hooks/useTranslation';

interface ImageHistoryProps {
  history: ImageState[];
  currentIndex: number;
  onRestore: (index: number) => void;
}

const ImageHistory: React.FC<ImageHistoryProps> = ({ history, currentIndex, onRestore }) => {
  const { t } = useTranslation();

  if (history.length <= 1) {
    return null; // Don't show history if there's only one version
  }

  return (
    <div className="mb-6">
      <h3 className="text-xl font-semibold mb-3">{t('editor.history_title')}</h3>
      <div className="flex overflow-x-auto space-x-3 pb-3 -mx-4 px-4">
        {history.map((imageState, index) => (
          <div
            key={index}
            className="flex-shrink-0 group relative"
            onClick={() => onRestore(index)}
            role="button"
            aria-label={`Restore version ${index + 1}`}
            tabIndex={0}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onRestore(index)}
          >
            <img
              src={`data:${imageState.mimeType};base64,${imageState.base64}`}
              alt={`History version ${index + 1}`}
              className={`w-28 h-auto aspect-video rounded-md object-cover cursor-pointer border-4 transition-all duration-200 ease-in-out ${
                currentIndex === index ? 'border-red-500' : 'border-gray-700 group-hover:border-gray-500'
              }`}
            />
            {index === 0 && (
              <span className="absolute bottom-1 left-1 bg-black/60 text-white text-xs font-bold px-2 py-0.5 rounded">
                {t('editor.history_original_label')}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default ImageHistory;
