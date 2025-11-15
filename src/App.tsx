import { useEffect, useState } from 'react';
import ConnectScreen from './components/ConnectScreen';
import GraphViewerScreen from './components/GraphViewerScreen';
import { clearAuth, getToken } from './utils/storage';
import './App.css';

function App() {
  const [token, setToken] = useState<string | null>(() => getToken());
  const [authMessage, setAuthMessage] = useState<string | null>(null);

  useEffect(() => {
    setToken(getToken());
  }, []);

  const handleConnected = (nextToken: string) => {
    setToken(nextToken);
    setAuthMessage(null);
  };

  const handleReset = (message?: string) => {
    clearAuth();
    setToken(null);
    if (message) {
      setAuthMessage(message);
    }
  };

  return token ? (
    <GraphViewerScreen
      token={token}
      onTokenInvalid={(message) => handleReset(message)}
      onSignOut={() => handleReset()}
    />
  ) : (
    <ConnectScreen onConnected={handleConnected} initialError={authMessage} />
  );
}

export default App;
