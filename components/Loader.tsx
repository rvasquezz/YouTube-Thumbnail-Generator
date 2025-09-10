import React from 'react';
import { useTranslation } from '../hooks/useTranslation';

const Loader: React.FC = () => {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center justify-center space-y-4 my-8">
      <div className="w-16 h-16 border-4 border-t-4 border-gray-600 border-t-red-500 rounded-full animate-spin"></div>
      <p className="text-gray-400 text-lg">{t('loader.processing')}</p>
    </div>
  );
};

export default Loader;