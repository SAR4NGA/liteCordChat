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

  const startRoomSession = async (
    trimmedName: string,
    trimmedRoomId: string,
    onReady: (avatar: string) => void
  ) => {
    setError(null);
    const avatar = generateGhostAvatar();
    const stream = await startStream();
    if (!stream) {
      setError(MIC_DENIED_MSG);
      return;
    }
    setLocalStream(stream);
    sessionStore.save({ roomId: trimmedRoomId, userName: trimmedName, avatar });
    onReady(avatar);
  };

  const handleCreateRoom = async () => {
    const trimmedName = userName.trim();
    const trimmedRoomId = createRoomId.trim();
    if (!trimmedName) return setError('Please enter your name first!');
    if (!trimmedRoomId) return setError('Please enter a Room Name to create!');
    await startRoomSession(trimmedName, trimmedRoomId, (avatar) => {
      createRoom(trimmedName, avatar, trimmedRoomId);
    });
  };

  const handleJoinRoom = async () => {
    const trimmedName = userName.trim();
    const trimmedRoomId = roomIdInput.trim();
    if (!trimmedName) return setError('Please enter your name at the top first!');
    if (!trimmedRoomId) return setError('Please enter a Room ID to join!');
    await startRoomSession(trimmedName, trimmedRoomId, (avatar) => {
      joinRoom(trimmedRoomId, trimmedName, avatar);
    });
  };

  const toggleMode = (mode: 'create' | 'join') => {
    setRoomMode(prev => (prev === mode ? null : mode));
    setError(null);
  };

  const sectionLabelStyle = {
    display: 'block',
    fontSize: '0.95rem',
    fontWeight: 'bold',
    color: 'var(--accent-gray)',
    textTransform: 'uppercase' as const,
    marginLeft: '10px',
    marginBottom: '10px',
    letterSpacing: '0.05em',
  };

  const getModeButtonStyle = (isActive: boolean) => ({
    flex: 1,
    padding: '13px 10px',
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    justifyContent: 'center',
    gap: '3px',
    lineHeight: 1.2,
    textAlign: 'center' as const,
    background: isActive ? 'var(--accent-primary)' : 'transparent',
    color: isActive ? 'var(--text-inverse)' : 'var(--text-secondary)',
    border: '1px solid var(--border-subtle)',
    borderRadius: 'var(--radius-md)',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  });

  const panelInputStyle = {
    fontSize: '1.1rem',
    padding: '12px 16px',
  };

  const panelButtonStyle = {
    width: '100%',
    padding: '14px',
    fontSize: '1rem',
  };

  return (
    <div className="mesh-bg" style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      padding: '24px'
    }}>
      <div className="glass-panel" style={{
        maxWidth: '500px',
        width: '100%',
        padding: '38px',
        borderRadius: 'var(--radius-lg)'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '36px' }}>
          <h1 style={{
            fontSize: '3.1rem',
            fontFamily: "'Comfortaa', sans-serif",
            letterSpacing: '-0.02em',
            marginBottom: '10px',
            fontWeight: 700
          }}>
            Lite<span style={{ fontWeight: 'bolder' }}>Cord</span><span style={{ fontSize: '0.5em', opacity: 0.7 }}>Chat</span>
          </h1>
          <p style={{ fontSize: '1.125rem' }}>Instant, temporary, P2P voice rooms.</p>
        </div>

        {error && (
          <div style={{
            background: 'var(--accent-red)',
            color: 'white',
            padding: '12px',
            borderRadius: 'var(--radius-md)',
            marginBottom: '24px',
            fontSize: '1.05rem',
            textAlign: 'center'
          }}>
            {error}
          </div>
        )}

        <div style={{ marginBottom: '30px' }}>
          <label htmlFor="display-name-input" style={sectionLabelStyle}>
            Name<span style={{ color: 'var(--accent-red)' }}> *</span>
          </label>
          <input
            id="display-name-input"
            className="hover-glow"
            placeholder="Your Display Name"
            value={userName}
            onChange={e => setUserName(e.target.value)}
            style={{ fontSize: '1.35rem', padding: '15px 20px' }}
          />
        </div>

        {/* Room Actions */}
        <div>
          <span style={sectionLabelStyle}>Room</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: roomMode ? '20px' : '0' }}>
            <button onClick={() => toggleMode('create')} style={getModeButtonStyle(roomMode === 'create')}>
              <span style={{ fontSize: '0.95rem', fontWeight: 'bold' }}>Create</span>
              <span style={{ fontSize: '0.82rem', fontWeight: 500, opacity: 0.75 }}>new room</span>
            </button>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.88rem', fontWeight: 'bold', letterSpacing: '0.05em', flexShrink: 0 }}>
              OR
            </span>
            <button onClick={() => toggleMode('join')} style={getModeButtonStyle(roomMode === 'join')}>
              <span style={{ fontSize: '0.95rem', fontWeight: 'bold' }}>Join</span>
              <span style={{ fontSize: '0.82rem', fontWeight: 500, opacity: 0.75 }}>existing room</span>
            </button>
          </div>

          {/* Expandable Panel */}
          {roomMode && (
            <div
              className="glass-card"
              style={{
                padding: '24px',
                display: 'flex',
                flexDirection: 'column',
                gap: '15px',
                animation: 'fadeIn 0.25s ease-out',
              }}
            >
              {roomMode === 'create' ? (
                <>
                  <input
                    className="hover-glow"
                    placeholder="Room Name"
                    value={createRoomId}
                    onChange={e => setCreateRoomId(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleCreateRoom()}
                    style={panelInputStyle}
                    required
                    autoFocus
                  />
                  <button className="primary" onClick={handleCreateRoom} style={panelButtonStyle}>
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
                    style={panelInputStyle}
                    autoFocus
                  />
                  <button className="primary" onClick={handleJoinRoom} style={panelButtonStyle}>
                    Join Room
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      <footer style={{ marginTop: '48px', color: 'var(--text-muted)', fontSize: '0.9rem', fontFamily: 'var(--font-mono)' }}>
        SECURE P2P · NO ACCOUNTS · ZERO LOGS
      </footer>
    </div>
  );
}

