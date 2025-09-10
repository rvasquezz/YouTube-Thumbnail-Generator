import React from 'react';
import { useTranslation } from '../hooks/useTranslation';

interface SavedPromptsProps {
  prompts: string[];
  onSelect: (prompt: string) => void;
  onDelete: (prompt: string) => void;
  disabled: boolean;
}

const SavedPrompts: React.FC<SavedPromptsProps> = ({ prompts, onSelect, onDelete, disabled }) => {
  const { t } = useTranslation();

  if (prompts.length === 0) {
    return null;
  }

  return (
    <div className="text-left my-6">
      <h3 className="text-lg font-semibold text-gray-300 mb-2">{t('home.saved_prompts_title')}</h3>
      <div className="flex flex-wrap gap-2">
        {prompts.map((prompt) => (
          <div key={prompt} className="flex items-center bg-gray-700 rounded-full">
            <button
              onClick={() => onSelect(prompt)}
              disabled={disabled}
              className="px-4 py-1 text-sm text-white hover:bg-gray-600 rounded-l-full disabled:cursor-not-allowed transition-colors"
            >
              {prompt}
            </button>
            <button
              onClick={() => onDelete(prompt)}
              disabled={disabled}
              className="px-2 py-1 text-red-400 hover:text-red-300 hover:bg-gray-600 rounded-r-full disabled:cursor-not-allowed transition-colors"
              aria-label={`Delete prompt: ${prompt}`}
            >
              &#x2715;
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SavedPrompts;