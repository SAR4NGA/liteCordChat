import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSocketStore } from '../../../store/useSocketStore';
import { useMediaStream } from '../../voice/hooks/useMediaStream';
import { generateGhostAvatar } from '../../../shared/avatars';
import { sessionStore } from '../../../shared/sessionStore';

export function Home() {
  const { createRoom, joinRoom, room, setLocalStream, lastError, clearError } = useSocketStore();
  const { startStream } = useMediaStream();
  const [userName, setUserName] = useState('');
  const [createRoomId, setCreateRoomId] = useState('');
  const [roomIdInput, setRoomIdInput] = useState('');
  const [roomMode, setRoomMode] = useState<'create' | 'join' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  // Show store-level errors (e.g. "room name already in use") in local error state.
  useEffect(() => {
    if (lastError) {
      setError(lastError);
      clearError();
    }
  }, [lastError, clearError]);

  useEffect(() => {
    if (room) {
      navigate(`/room/${room.id}`);
    }
  }, [room, navigate]);

  const MIC_DENIED_MSG = 'Microphone access is required for voice rooms. Please grant the permission in your browser and try again.';

  const handleCreateRoom = async () => {
    if (!userName.trim()) return setError('Please enter your name first!');
    setError(null);
    const avatar = generateGhostAvatar();
    const stream = await startStream();
    if (!stream) {
      setError(MIC_DENIED_MSG);
      return;
    }
    setLocalStream(stream);
    sessionStore.save({ roomId: createRoomId, userName, avatar });
    createRoom(userName, avatar, createRoomId || undefined);
  };

  const handleJoinRoom = async () => {
    if (!userName.trim()) return setError('Please enter your name at the top first!');
    if (!roomIdInput.trim()) return setError('Please enter a Room ID to join!');
    setError(null);
    const avatar = generateGhostAvatar();
    const stream = await startStream();
    if (!stream) {
      setError(MIC_DENIED_MSG);
      return;
    }
    setLocalStream(stream);
    sessionStore.save({ roomId: roomIdInput, userName, avatar });
    joinRoom(roomIdInput, userName, avatar);
  };

  const toggleMode = (mode: 'create' | 'join') => {
    setRoomMode(prev => (prev === mode ? null : mode));
    setError(null);
  };

  return (
    <div className="mesh-bg" style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      padding: '20px'
    }}>
      <div className="glass-panel" style={{
        maxWidth: '400px',
        width: '100%',
        padding: '30px',
        borderRadius: 'var(--radius-lg)'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <h1 style={{
            fontSize: '2.5rem',
            fontFamily: "'Comfortaa', sans-serif",
            letterSpacing: '-0.02em',
            marginBottom: '8px',
            fontWeight: 700
          }}>
            Lite<span style={{ fontWeight: 'bolder' }}>Cord</span><span style={{ fontSize: '0.5em', opacity: 0.7 }}>Chat</span>
          </h1>
          <p style={{ fontSize: '0.9rem' }}>Instant, temporary, P2P voice rooms.</p>
        </div>

        {error && (
          <div style={{
            background: 'var(--accent-red)',
            color: 'white',
            padding: '10px',
            borderRadius: 'var(--radius-md)',
            marginBottom: '20px',
            fontSize: '0.85rem',
            textAlign: 'center'
          }}>
            {error}
          </div>
        )}

        <div style={{ marginBottom: '24px' }}>
          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--accent-gray)', textTransform: 'uppercase', marginLeft: '8px', marginBottom: '8px', letterSpacing: '0.05em' }}>
            Name<label style={{ color: 'var(--accent-red)' }}> *</label>
          </label>
          <input
            className="hover-glow"
            placeholder="Your Display Name"
            value={userName}
            onChange={e => setUserName(e.target.value)}
            style={{ fontSize: '1.1rem', padding: '12px 16px' }}
          />
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: roomMode ? '16px' : '0' }}>
          <button
            onClick={() => toggleMode('create')}
            style={{
              flex: 1,
              padding: '12px',
              fontWeight: 'bold',
              fontSize: '0.9rem',
              background: roomMode === 'create' ? 'var(--accent-primary)' : 'transparent',
              color: roomMode === 'create' ? 'var(--text-inverse)' : 'var(--text-secondary)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
          >
            + Create
          </button>
          <button
            onClick={() => toggleMode('join')}
            style={{
              flex: 1,
              padding: '12px',
              fontWeight: 'bold',
              fontSize: '0.9rem',
              background: roomMode === 'join' ? 'var(--accent-primary)' : 'transparent',
              color: roomMode === 'join' ? 'var(--text-inverse)' : 'var(--text-secondary)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
          >
            → Join
          </button>
        </div>

        {/* Expandable Panel */}
        {roomMode && (
          <div
            className="glass-card"
            style={{
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              animation: 'fadeIn 0.25s ease-out',
            }}
          >
            {roomMode === 'create' ? (
              <>
                <input
                  className="hover-glow"
                  placeholder="Room Name (Optional)"
                  value={createRoomId}
                  onChange={e => setCreateRoomId(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleCreateRoom()}
                  autoFocus
                />
                <button className="primary" onClick={handleCreateRoom} style={{ width: '100%', padding: '12px' }}>
                  Create New Room
                </button>
              </>
            ) : (
              <>
                <input
                  className="hover-glow"
                  placeholder="Enter Room ID"
                  value={roomIdInput}
                  onChange={e => setRoomIdInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleJoinRoom()}
                  autoFocus
                />
                <button className="primary" onClick={handleJoinRoom} style={{ width: '100%', padding: '12px' }}>
                  Join Room
                </button>
              </>
            )}
          </div>
        )}
      </div>

      <footer style={{ marginTop: '40px', color: 'var(--text-muted)', fontSize: '0.75rem', fontFamily: 'var(--font-mono)' }}>
        SECURE P2P · NO ACCOUNTS · ZERO LOGS
      </footer>
    </div>
  );
}

