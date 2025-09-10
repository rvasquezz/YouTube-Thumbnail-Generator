import React, { useState, useCallback, useEffect } from 'react';
import HomeScreen from './components/HomeScreen';
import EditorScreen from './components/EditorScreen';
import type { ImageState } from './types';
import { I18nProvider, useTranslation } from './hooks/useTranslation';
import LanguageSwitcher from './components/LanguageSwitcher';
import { useLocalStorage } from './hooks/useLocalStorage';
import LoginScreen from './components/LoginScreen';
import { CORRECT_PASSWORD_HASH } from './utils/cryptoUtils';

type Screen = 'home' | 'editor';

const AUTH_TOKEN_KEY = 'app_auth_token';

const AppContent: React.FC = () => {
  const [screen, setScreen] = useState<Screen>('home');
  const [image, setImage] = useState<ImageState | null>(null);
  const [savedPrompts, setSavedPrompts] = useLocalStorage<string[]>('savedPrompts', []);

  const handleImageReady = useCallback((newImage: ImageState) => {
    setImage(newImage);
    setScreen('editor');
  }, []);

  const handleGoHome = useCallback(() => {
    setImage(null);
    setScreen('home');
  }, []);

  return (
    <main className="min-h-screen bg-gray-900 text-gray-100 font-sans">
      <div className="w-full max-w-lg mx-auto p-4 pt-8">
        <div className="flex justify-end mb-4">
          <LanguageSwitcher />
        </div>
        {screen === 'home' && (
          <HomeScreen 
            onImageReady={handleImageReady} 
            savedPrompts={savedPrompts}
            setSavedPrompts={setSavedPrompts}
          />
        )}
        {screen === 'editor' && image && (
          <EditorScreen 
            initialImage={image} 
            onBack={handleGoHome} 
            savedPrompts={savedPrompts}
            setSavedPrompts={setSavedPrompts}
          />
        )}
      </div>
    </main>
  );
};

const AppContainer: React.FC = () => {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const { t } = useTranslation(); // useTranslation must be used within I18nProvider

    useEffect(() => {
        const storedToken = localStorage.getItem(AUTH_TOKEN_KEY);
        if (storedToken === CORRECT_PASSWORD_HASH) {
            setIsAuthenticated(true);
        }
    }, []);

    const handleUnlock = () => {
        localStorage.setItem(AUTH_TOKEN_KEY, CORRECT_PASSWORD_HASH);
        setIsAuthenticated(true);
    };

    if (!isAuthenticated) {
        return <LoginScreen onUnlock={handleUnlock} />;
    }

    return <AppContent />;
};


const App: React.FC = () => (
  <I18nProvider>
    <AppContainer />
  </I18nProvider>
);


export default App;