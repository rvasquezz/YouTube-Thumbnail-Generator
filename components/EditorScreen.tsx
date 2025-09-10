import React, { useState, useRef, useCallback } from 'react';
import type { ImageState, TextOverlay } from '../types';
import { editImageWithPrompt, suggestEditPromptForImage, MAX_EDIT_RETRIES } from '../services/geminiService';
import { BackIcon } from './icons/BackIcon';
import { DownloadIcon } from './icons/DownloadIcon';
import { MagicIcon } from './icons/MagicIcon';
import { TextIcon } from './icons/TextIcon';
import Spinner from './Spinner';
import { useTranslation } from '../hooks/useTranslation';
import ImageHistory from './ImageHistory';
import ImageViewer from './ImageViewer';
import SavedPrompts from './SavedPrompts';
import { SaveIcon } from './icons/SaveIcon';

interface EditorScreenProps {
  initialImage: ImageState;
  onBack: () => void;
  savedPrompts: string[];
  setSavedPrompts: (prompts: string[]) => void;
}

const EditorScreen: React.FC<EditorScreenProps> = ({ initialImage, onBack, savedPrompts, setSavedPrompts }) => {
  const { t } = useTranslation();
  const [imageHistory, setImageHistory] = useState<ImageState[]>([initialImage]);
  const [currentHistoryIndex, setCurrentHistoryIndex] = useState<number>(0);
  const currentImage = imageHistory[currentHistoryIndex];
  
  const [editPrompt, setEditPrompt] = useState<string>('');
  const [textOverlays, setTextOverlays] = useState<TextOverlay[]>([]);
  const [selectedTextId, setSelectedTextId] = useState<number | null>(null);
  
  const [isApplyingEdit, setIsApplyingEdit] = useState<boolean>(false);
  const [isSuggesting, setIsSuggesting] = useState<boolean>(false);
  const [editAttempt, setEditAttempt] = useState<number>(0);
  const [isImageViewerOpen, setIsImageViewerOpen] = useState<boolean>(false);

  const [error, setError] = useState<string | null>(null);
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isLoading = isApplyingEdit || isSuggesting;

  const selectedText = textOverlays.find(t => t.id === selectedTextId);

  const handleApplyEdit = async () => {
    if (!editPrompt.trim()) {
      setError(t('editor.error_empty_prompt'));
      return;
    }
    setIsApplyingEdit(true);
    setError(null);
    setEditAttempt(0);
    try {
      const newImage = await editImageWithPrompt(
        currentImage, 
        editPrompt,
        (attempt) => setEditAttempt(attempt)
      );
      const newHistory = [...imageHistory.slice(0, currentHistoryIndex + 1), newImage];
      setImageHistory(newHistory);
      setCurrentHistoryIndex(newHistory.length - 1);
      setEditPrompt('');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('editor.error_edit'));
    } finally {
      setIsApplyingEdit(false);
      setEditAttempt(0);
    }
  };
  
  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter') {
        event.preventDefault(); 
        if (!isLoading && editPrompt.trim()) {
            handleApplyEdit();
        }
    }
  };

  const handleSuggestPrompt = async () => {
    setIsSuggesting(true);
    setError(null);
    try {
      const suggestion = await suggestEditPromptForImage(currentImage);
      setEditPrompt(suggestion);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('editor.error_suggestion'));
    } finally {
      setIsSuggesting(false);
    }
  };
  
  const handleSavePrompt = () => {
    const trimmedPrompt = editPrompt.trim();
    if (trimmedPrompt && !savedPrompts.includes(trimmedPrompt)) {
        setSavedPrompts([trimmedPrompt, ...savedPrompts]);
    }
  };

  const handleAddText = () => {
    const newText: TextOverlay = {
      id: Date.now(),
      text: t('editor.default_text_overlay'),
      color: '#FFFFFF',
      size: 48,
      y: 50,
    };
    setTextOverlays([...textOverlays, newText]);
    setSelectedTextId(newText.id);
  };

  const updateSelectedText = (updates: Partial<TextOverlay>) => {
    if (selectedTextId === null) return;
    setTextOverlays(
      textOverlays.map(t =>
        t.id === selectedTextId ? { ...t, ...updates } : t
      )
    );
  };
  
  const handleDownload = useCallback(() => {
    const canvas = canvasRef.current;
    const imageEl = new Image();
    imageEl.crossOrigin = 'anonymous';
    imageEl.src = `data:${currentImage.mimeType};base64,${currentImage.base64}`;

    imageEl.onload = () => {
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        
        canvas.width = imageEl.naturalWidth;
        canvas.height = imageEl.naturalHeight;
        
        ctx.drawImage(imageEl, 0, 0);
        
        textOverlays.forEach(overlay => {
            const fontSize = (overlay.size / 720) * canvas.height; // Adjusted reference height
            ctx.font = `900 ${fontSize}px sans-serif`;
            ctx.fillStyle = overlay.color;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            
            ctx.strokeStyle = 'black';
            ctx.lineWidth = fontSize / 8;
            
            const x = canvas.width / 2;
            const y = (overlay.y / 100) * canvas.height;
            
            ctx.strokeText(overlay.text, x, y);
            ctx.fillText(overlay.text, x, y);
        });

        const link = document.createElement('a');
        link.download = 'thumbnail.png';
        link.href = canvas.toDataURL('image/png');
        link.click();
    };
    imageEl.onerror = () => {
        setError(t('editor.error_download'));
    }
  }, [currentImage, textOverlays, t]);
  
  const imageUrl = `data:${currentImage.mimeType};base64,${currentImage.base64}`;

  return (
    <div className="w-full flex flex-col h-full">
      <div className="flex justify-between items-center mb-4">
        <button onClick={onBack} className="flex items-center space-x-2 text-gray-400 hover:text-white transition-colors">
          <BackIcon />
          <span>{t('editor.back_button')}</span>
        </button>
        <button onClick={handleDownload} className="flex items-center space-x-2 bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-lg transition-colors">
          <DownloadIcon />
          <span>{t('editor.download_button')}</span>
        </button>
      </div>

      <div 
        className="relative w-full aspect-video bg-gray-800 rounded-lg overflow-hidden mb-6 shadow-lg cursor-zoom-in"
        onClick={() => setIsImageViewerOpen(true)}
        role="button"
        aria-label={t('editor.view_image_fullscreen')}
        tabIndex={0}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setIsImageViewerOpen(true)}
      >
        <img src={imageUrl} alt="Generated thumbnail" className="w-full h-full object-contain" />
        {textOverlays.map(overlay => (
            <div
                key={overlay.id}
                onClick={(e) => {
                    e.stopPropagation(); // Prevent opening the viewer when clicking text
                    setSelectedTextId(overlay.id)}
                }
                className="absolute w-full text-center cursor-pointer select-none"
                style={{
                    top: `${overlay.y}%`,
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    fontSize: `${overlay.size * 0.7}px`, // Scale down for preview
                    color: overlay.color,
                    fontWeight: 900,
                    textShadow: '3px 3px 6px rgba(0,0,0,0.9)',
                    WebkitTextStroke: '2px black',
                }}
            >
                {overlay.text}
            </div>
        ))}
      </div>

      {isImageViewerOpen && (
        <ImageViewer image={currentImage} onClose={() => setIsImageViewerOpen(false)} />
      )}
      
      <canvas ref={canvasRef} style={{ display: 'none' }} />

      <ImageHistory
        history={imageHistory}
        currentIndex={currentHistoryIndex}
        onRestore={setCurrentHistoryIndex}
      />

      {error && <p className="text-red-500 my-2 text-center p-2 bg-red-900/20 rounded-md">{error}</p>}
      
      <div className="space-y-4 bg-gray-800/50 p-4 rounded-lg">
         <div className="relative">
            <textarea
                value={editPrompt}
                onChange={(e) => setEditPrompt(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={t('editor.ai_edit_placeholder')}
                className="w-full bg-gray-800 border-2 border-gray-700 rounded-lg p-3 pr-28 text-white focus:outline-none focus:ring-2 focus:ring-red-500 resize-none"
                rows={2}
                disabled={isLoading}
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center space-x-2">
                <button
                    onClick={handleSavePrompt}
                    disabled={isLoading || !editPrompt.trim() || savedPrompts.includes(editPrompt.trim())}
                    className="h-10 w-10 flex items-center justify-center bg-gray-700 rounded-lg hover:bg-gray-600 disabled:bg-gray-800 disabled:text-gray-500 disabled:cursor-not-allowed transition-colors"
                    title={t('editor.save_prompt_button_title')}
                >
                    <SaveIcon />
                </button>
                <button
                    onClick={handleSuggestPrompt}
                    disabled={isLoading}
                    className="h-10 w-10 flex items-center justify-center bg-gray-700 rounded-lg hover:bg-gray-600 disabled:bg-gray-800 transition-colors"
                    title={t('editor.suggest_button_title')}
                >
                    {isSuggesting ? <Spinner/> : <MagicIcon />}
                </button>
            </div>
        </div>
        
        <SavedPrompts
          prompts={savedPrompts}
          onSelect={(p) => setEditPrompt(p)}
          onDelete={(p) => setSavedPrompts(savedPrompts.filter(prompt => prompt !== p))}
          disabled={isLoading}
        />
        
        <button
            onClick={handleApplyEdit}
            disabled={isLoading || !editPrompt.trim()}
            className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-4 rounded-lg disabled:bg-gray-600 transition-colors flex justify-center items-center"
        >
            {isApplyingEdit ? (
              <>
                <Spinner/> 
                <span className="ml-2">
                  {editAttempt > 0 
                    ? t('editor.applying_edit_button_progress', { attempt: editAttempt, maxAttempts: MAX_EDIT_RETRIES })
                    : t('editor.applying_edit_button')
                  }
                </span>
              </>
            ) : t('editor.apply_edit_button')}
        </button>
      </div>
      
      <hr className="border-gray-700 my-6" />

      <div>
        <h3 className="text-xl font-semibold mb-2">{t('editor.text_overlays_title')}</h3>
        <button
            onClick={handleAddText}
            className="flex items-center space-x-2 bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded-lg mb-4 transition-colors"
        >
            <TextIcon />
            <span>{t('editor.add_text_button')}</span>
        </button>

        {selectedText && (
            <div className="bg-gray-800 p-4 rounded-lg space-y-4">
                <h4 className="font-bold">{t('editor.edit_selected_text_title')}</h4>
                <div>
                    <label className="block text-sm font-medium text-gray-400 mb-1">{t('editor.text_label')}</label>
                    <input
                        type="text"
                        value={selectedText.text}
                        onChange={(e) => updateSelectedText({ text: e.target.value })}
                        className="w-full bg-gray-700 border border-gray-600 rounded-md p-2 text-white"
                    />
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-400 mb-1">{t('editor.size_label')} ({selectedText.size}px)</label>
                        <input
                            type="range" min="12" max="150"
                            value={selectedText.size}
                            onChange={(e) => updateSelectedText({ size: Number(e.target.value) })}
                            className="w-full"
                        />
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-gray-400 mb-1">{t('editor.color_label')}</label>
                        <input
                            type="color"
                            value={selectedText.color}
                            onChange={(e) => updateSelectedText({ color: e.target.value })}
                            className="w-full h-10 p-1 bg-gray-700 border border-gray-600 rounded-md cursor-pointer"
                        />
                    </div>
                </div>
                 <div>
                    <label className="block text-sm font-medium text-gray-400 mb-1">{t('editor.position_label')} ({selectedText.y}%)</label>
                    <input
                        type="range" min="0" max="100"
                        value={selectedText.y}
                        onChange={(e) => updateSelectedText({ y: Number(e.target.value) })}
                        className="w-full"
                    />
                </div>
                <button
                  onClick={() => {
                    setTextOverlays(textOverlays.filter(t => t.id !== selectedTextId))
                    setSelectedTextId(null)
                  }}
                  className="text-red-500 hover:text-red-400 text-sm font-semibold transition-colors"
                >
                  {t('editor.delete_text_button')}
                </button>
            </div>
        )}
      </div>
    </div>
  );
};

export default EditorScreen;
