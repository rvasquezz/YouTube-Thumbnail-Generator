import React, { useState } from 'react';
import { useTranslation } from '../hooks/useTranslation';
import { verifyPassword } from '../utils/cryptoUtils';
import Spinner from './Spinner';
import { LockIcon } from './icons/LockIcon';

interface LoginScreenProps {
  onUnlock: () => void;
}

const LoginScreen: React.FC<LoginScreenProps> = ({ onUnlock }) => {
  const { t } = useTranslation();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    setIsLoading(true);
    setError(null);

    // Simulate a small delay to prevent brute-force attacks and improve UX
    await new Promise(resolve => setTimeout(resolve, 300));

    const isCorrect = await verifyPassword(password);

    if (isCorrect) {
      onUnlock();
    } else {
      setError(t('login.error_incorrect'));
      setIsLoading(false);
      setPassword('');
    }
  };

  return (
    <main className="min-h-screen bg-gray-900 text-gray-100 font-sans flex items-center justify-center p-4 animate-fade-in">
      <div className="w-full max-w-sm mx-auto">
        <div className="text-center mb-8">
          <div className="inline-block bg-gray-800 p-4 rounded-full mb-4">
            <LockIcon />
          </div>
          <h1 className="text-3xl font-bold text-red-500">{t('login.title')}</h1>
          <p className="text-gray-400 mt-2">{t('login.subtitle')}</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="password-input" className="sr-only">
              {t('login.password_placeholder')}
            </label>
            <input
              id="password-input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('login.password_placeholder')}
              className="w-full bg-gray-800 border-2 border-gray-700 rounded-lg p-4 text-white text-center focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
              disabled={isLoading}
              autoFocus
            />
          </div>
          {error && <p className="text-red-500 text-sm text-center">{error}</p>}
          <div>
            <button
              type="submit"
              disabled={isLoading || !password}
              className="w-full flex items-center justify-center bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-4 rounded-lg disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors"
            >
              {isLoading ? (
                <>
                  <Spinner />
                  <span className="ml-2">{t('login.unlocking_button')}</span>
                </>
              ) : (
                t('login.unlock_button')
              )}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
};

export default LoginScreen;