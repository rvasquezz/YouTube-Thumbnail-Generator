import React, { createContext, useState, useContext, useCallback, useEffect } from 'react';

type Language = 'es' | 'en';

interface I18nContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, replacements?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

// A simple loader component for the initial load
const InitialLoader: React.FC = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="w-16 h-16 border-4 border-t-4 border-gray-600 border-t-red-500 rounded-full animate-spin"></div>
  </div>
);

// A component to display when translations fail to load
const LoadError: React.FC = () => (
    <div className="flex flex-col items-center justify-center min-h-screen text-center p-4">
        <h1 className="text-2xl font-bold text-red-500 mb-2">Application Error</h1>
        <p className="text-gray-400">Could not load essential resources. Please check your network connection and refresh the page.</p>
    </div>
);


export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<Language>('es');
  const [translations, setTranslations] = useState<Record<string, any> | null>(null);
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');

  useEffect(() => {
    const loadTranslations = async () => {
      try {
        const [esResponse, enResponse] = await Promise.all([
          fetch('/locales/es.json'),
          fetch('/locales/en.json'),
        ]);

        if (!esResponse.ok || !enResponse.ok) {
          throw new Error(`Failed to fetch translation files. Status: ES=${esResponse.status}, EN=${enResponse.status}`);
        }

        const es = await esResponse.json();
        const en = await enResponse.json();
        setTranslations({ es, en });
        setStatus('success');
      } catch (error) {
        console.error('Failed to load translation files:', error);
        setStatus('error');
      }
    };

    loadTranslations();
  }, []); // Empty dependency array ensures this runs only once on mount

  const t = useCallback((key: string, replacements?: Record<string, string | number>): string => {
    if (status !== 'success' || !translations) {
      return key;
    }

    const resolveTranslation = (lang: Language, translationKey: string): string | undefined => {
      const langTranslations = translations[lang];
      if (!langTranslations) return undefined;
      
      const result = langTranslations[translationKey];
      return typeof result === 'string' ? result : undefined;
    };

    let translatedString = resolveTranslation(language, key) ?? resolveTranslation('en', key) ?? key;

    if (replacements) {
      Object.keys(replacements).forEach(placeholder => {
        const regex = new RegExp(`{${placeholder}}`, 'g');
        translatedString = translatedString.replace(regex, String(replacements[placeholder]));
      });
    }

    return translatedString;

  }, [language, translations, status]);

  if (status === 'loading') {
    return <InitialLoader />;
  }

  if (status === 'error') {
    return <LoadError />;
  }

  return (
    <I18nContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </I18nContext.Provider>
  );
};

export const useTranslation = () => {
  const context = useContext(I18nContext);
  if (context === undefined) {
    throw new Error('useTranslation must be used within an I18nProvider');
  }
  return context;
};