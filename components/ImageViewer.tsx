import React, { useEffect } from 'react';
import type { ImageState } from '../types';
import { CloseIcon } from './icons/CloseIcon';
import { useTranslation } from '../hooks/useTranslation';

interface ImageViewerProps {
  image: ImageState;
  onClose: () => void;
}

const ImageViewer: React.FC<ImageViewerProps> = ({ image, onClose }) => {
  const { t } = useTranslation();

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const imageUrl = `data:${image.mimeType};base64,${image.base64}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="image-viewer-title"
    >
      <div
        className="relative w-screen h-screen"
        onClick={(e) => e.stopPropagation()} // Prevent closing when clicking on the image itself
      >
        <h2 id="image-viewer-title" className="sr-only">{t('image_viewer.alt_text')}</h2>
        <img
          src={imageUrl}
          alt={t('image_viewer.alt_text')}
          className="block w-full h-full object-contain"
        />
        <button
          onClick={onClose}
          className="absolute top-4 right-4 h-10 w-10 bg-gray-800/50 text-white rounded-full flex items-center justify-center hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-gray-900 transition-colors"
          aria-label={t('image_viewer.close_button_label')}
        >
          <CloseIcon />
        </button>
      </div>
    </div>
  );
};

export default ImageViewer;
