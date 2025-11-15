import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { validateToken } from '../utils/notionApi';
import { clearAuth, saveToken } from '../utils/storage';

interface ConnectScreenProps {
  onConnected: (token: string) => void;
  initialError?: string | null;
}

const ConnectScreen = ({ onConnected, initialError }: ConnectScreenProps) => {
  const [showForm, setShowForm] = useState(false);
  const [tokenInput, setTokenInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(initialError ?? null);

  useEffect(() => {
    if (initialError) {
      setError(initialError);
      setShowForm(true);
    }
  }, [initialError]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const cleanedToken = tokenInput.trim();
    if (!cleanedToken) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await validateToken(cleanedToken);
      saveToken(cleanedToken);
      onConnected(cleanedToken);
    } catch (err: any) {
      const message =
        err?.message === 'unauthorized'
          ? 'Invalid token. Please check and try again.'
          : 'Unable to reach Notion. Check your network connection and browser console for details.';
      clearAuth();
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="connect-screen">
      <div className="connect-card">
        <p className="eyebrow">Notion Database Visualizer</p>
        <h1>Connect your notion here.</h1>
        <p className="description">
          Paste your Notion integration token to explore how pages connect. Your token never leaves
          this browser.
        </p>
        {!showForm && (
          <button className="primary" onClick={() => setShowForm(true)}>
            Connect with Notion
          </button>
        )}
        {showForm && (
          <form className="connect-form" onSubmit={handleSubmit}>
            <label htmlFor="token">Paste your Notion integration token</label>
            <input
              id="token"
              type="password"
              value={tokenInput}
              onChange={(event) => setTokenInput(event.target.value)}
              placeholder="secret_xxx"
              autoComplete="off"
            />
            <p className="help-text">
              ⚠️ Token is stored locally in your browser. This is a demo – not suitable for
              production use.
            </p>
            {error && <p className="error-text">{error}</p>}
            <button className="primary" type="submit" disabled={!tokenInput || isSubmitting}>
              {isSubmitting ? 'Connecting...' : 'Continue'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default ConnectScreen;
