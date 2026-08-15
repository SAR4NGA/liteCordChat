import { useEffect, useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import { useSocketStore } from './store/useSocketStore';
import { Home } from './features/gatekeeper/components/Home';
import { JoinInvite } from './features/gatekeeper/components/JoinInvite';
import { RoomPage } from './features/triptych/components/RoomPage';
import { SERVER_URL } from './config';
import { MdLightMode, MdDarkMode } from 'react-icons/md';

function App() {
  const { connect, disconnect } = useSocketStore();
  const [serverVersion, setServerVersion] = useState<string>('...');
  
  // Theme Toggle State
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    return (localStorage.getItem('theme') as 'dark' | 'light') || 'dark';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  useEffect(() => {
    connect();
    return () => disconnect();
  }, [connect, disconnect]);

  useEffect(() => {
    fetch(`${SERVER_URL}/health`)
      .then(res => res.json())
      .then(data => setServerVersion(data.version || '?'))
      .catch(() => setServerVersion('error'));
  }, []);

  return (
    <>
      <div style={{
        position: 'fixed',
        top: '15px',
        left: '20px',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        gap: '12px'
      }}>
        <img src="/lite.svg" alt="Logo" style={{ height: '28px', width: 'auto' }} />
        <button 
          onClick={toggleTheme}
          style={{ 
            background: 'transparent', 
            border: 'none', 
            color: 'var(--text-secondary)',
            padding: '4px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: 'none'
          }}
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
        >
          {theme === 'dark'
            ? <MdLightMode style={{ fontSize: '1.2rem' }} />
            : <MdDarkMode style={{ fontSize: '1.2rem' }} />
          }
        </button>
        <div style={{
          color: 'var(--accent-gray)',
          fontSize: '0.85rem',
          fontWeight: 'bold',
          fontFamily: 'var(--font-mono)',
          letterSpacing: '0.05em',
          opacity: 0.8
        }}>
          C: 2.05 | S: {serverVersion}
        </div>
      </div>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/join/:roomId" element={<JoinInvite />} />
        <Route path="/room/:roomId" element={<RoomPage />} />
      </Routes>
    </>
  );
}

export default App;
