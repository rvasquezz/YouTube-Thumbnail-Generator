import React, { useState, useCallback, useRef } from 'react';
import type { ImageState } from '../types';
import { generateImageFromPrompt } from '../services/geminiService';
import { fileToImageState } from '../utils/fileUtils';
import Loader from './Loader';
import { GenerateIcon } from './icons/GenerateIcon';
import { UploadIcon } from './icons/UploadIcon';
import SavedPrompts from './SavedPrompts';
import Spinner from './Spinner';
import { useTranslation } from '../hooks/useTranslation';

interface HomeScreenProps {
  onImageReady: (image: ImageState) => void;
  savedPrompts: string[];
  setSavedPrompts: (prompts: string[]) => void;
}

const HomeScreen: React.FC<HomeScreenProps> = ({ onImageReady, savedPrompts, setSavedPrompts }) => {
  const { t } = useTranslation();
  const [prompt, setPrompt] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const handleGenerate = useCallback(async () => {
    if (!prompt.trim()) {
      setError(t('home.error_prompt_empty'));
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const newImage = await generateImageFromPrompt(prompt);
      onImageReady(newImage);
      // Save prompt on success if it's not already saved
      if (!savedPrompts.includes(prompt)) {
        setSavedPrompts([prompt, ...savedPrompts]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('home.error_unknown'));
    } finally {
      setIsLoading(false);
    }
  }, [prompt, onImageReady, savedPrompts, setSavedPrompts, t]);

  const handleFileChange = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setIsUploading(true);
      setError(null);
      try {
        const imageState = await fileToImageState(file);
        onImageReady(imageState);
      } catch (err) {
        setError(t('home.error_file_process'));
      } finally {
        setIsUploading(false);
      }
    }
  }, [onImageReady, t]);

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleSelectPrompt = (selectedPrompt: string) => {
    setPrompt(selectedPrompt);
  }

  const handleDeletePrompt = (promptToDelete: string) => {
    setSavedPrompts(savedPrompts.filter(p => p !== promptToDelete));
  }

  return (
    <div className="text-center">
      <h1 className="text-4xl font-bold mb-2 text-red-500">{t('home.title')}</h1>
      <p className="text-gray-400 mb-8">{t('home.subtitle')}</p>

      {isUploading && <Loader />}

      <div className="space-y-4">
        <div className="relative">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={t('home.prompt_placeholder')}
            className="w-full bg-gray-800 border-2 border-gray-700 rounded-xl p-4 pr-20 text-white focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent resize-none"
            rows={4}
            disabled={isLoading || isUploading}
          />
          <button
            onClick={handleGenerate}
            disabled={isLoading || isUploading || !prompt.trim()}
            className="absolute right-3 top-3 flex items-center justify-center h-12 w-12 bg-red-600 rounded-lg text-white hover:bg-red-700 disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors"
            aria-label="Generate Image"
          >
            {isLoading ? <Spinner /> : <GenerateIcon />}
          </button>
        </div>

        <SavedPrompts
          prompts={savedPrompts}
          onSelect={handleSelectPrompt}
          onDelete={handleDeletePrompt}
          disabled={isLoading || isUploading}
        />

        <div className="flex items-center space-x-4">
          <hr className="flex-grow border-gray-700" />
          <span className="text-gray-500">{t('home.or_divider')}</span>
          <hr className="flex-grow border-gray-700" />
        </div>

        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="image/*"
          className="hidden"
          disabled={isLoading || isUploading}
        />
        <button
          onClick={handleUploadClick}
          disabled={isLoading || isUploading}
          className="w-full flex items-center justify-center space-x-2 bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-4 rounded-lg transition-colors disabled:bg-gray-800 disabled:cursor-not-allowed"
        >
          <UploadIcon />
          <span>{t('home.upload_button')}</span>
        </button>
      </div>
      
      {error && <p className="text-red-500 mt-4">{error}</p>}
    </div>
  );
};

export default HomeScreen;
