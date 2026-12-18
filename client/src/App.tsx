import { useEffect, useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import { useSocketStore } from './store/useSocketStore';
import { Home } from './features/gatekeeper/components/Home';
import { JoinInvite } from './features/gatekeeper/components/JoinInvite';
import { RoomPage } from './features/triptych/components/RoomPage';
import { MdLightMode, MdDarkMode } from 'react-icons/md';

function App() {
  const { connect, disconnect } = useSocketStore();
  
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
