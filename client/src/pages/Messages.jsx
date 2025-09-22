import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Search, MoreVertical, Send, Paperclip, Mic, FileText, Image as ImageIcon, Play as PlayIcon, Pause as PauseIcon } from 'lucide-react';
import styles from '../styles/Messages.module.css';
import EmojiPicker from 'emoji-picker-react';


const API_URL = process.env.REACT_APP_API_URL;
console.log('API_URL:', API_URL);

function formatTime(seconds) {
  if (isNaN(seconds) || !isFinite(seconds)) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  if (m > 0) {
    return `${m}:${s.toString().padStart(2, '0')}`;
  }
  return `0:${s.toString().padStart(2, '0')}`;
}

function CustomAudioPlayer({ src, onDelete, isMyMessage }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const animationFrameRef = useRef();
  const progressRef = useRef(null);
  const [showContextMenu, setShowContextMenu] = useState(false);
  const [contextMenuPosition, setContextMenuPosition] = useState({ x: 0, y: 0 });

  // Handle click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showContextMenu) {
        setShowContextMenu(false);
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => {
      document.removeEventListener('click', handleClickOutside);
    };
  }, [showContextMenu]);

  const handleContextMenu = (e) => {
    if (!isMyMessage) return; // Only show context menu for my messages
    
    e.preventDefault();
    setContextMenuPosition({ x: e.clientX, y: e.clientY });
    setShowContextMenu(true);
  };

  // Load and set exact audio duration
  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      // Try to get duration immediately if already loaded
      if (audio.readyState >= 2 && audio.duration) {
        setDuration(audio.duration);
      }

      const handleLoadedMetadata = () => {
        console.log('Audio duration:', audio.duration); // Debug log
        setDuration(audio.duration);
        setProgress(0);
        updateCircleProgress(0);
      };

      const handleDurationChange = () => {
        console.log('Duration changed:', audio.duration); // Debug log
        setDuration(audio.duration);
      };

      audio.addEventListener('loadedmetadata', handleLoadedMetadata);
      audio.addEventListener('durationchange', handleDurationChange);

      return () => {
        audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
        audio.removeEventListener('durationchange', handleDurationChange);
      };
    }
  }, [src]);

  const updateCircleProgress = (currentProgress) => {
    if (!progressRef.current) return;
    const circle = progressRef.current;
    const radius = 12;
    const circumference = 2 * Math.PI * radius;
    
    if (duration > 0) {
      const progressPercent = currentProgress / duration;
      const offset = circumference * (1 - progressPercent);
      circle.style.strokeDashoffset = offset;
    }
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (playing) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
  };

  // Smooth animation with precise timing
  useEffect(() => {
    const updateProgress = () => {
      if (audioRef.current && playing) {
        const currentTime = audioRef.current.currentTime;
        setProgress(currentTime);
        updateCircleProgress(currentTime);

        if (currentTime >= duration) {
          setPlaying(false);
          setProgress(0);
          updateCircleProgress(0);
          return;
        }

        animationFrameRef.current = requestAnimationFrame(updateProgress);
      }
    };

    if (playing) {
      animationFrameRef.current = requestAnimationFrame(updateProgress);
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [playing, duration]);

  return (
    <div style={{ 
      display: 'flex', 
      alignItems: 'center', 
      gap: '8px',
      background: '#ffffff',
      padding: '8px 12px',
      borderRadius: '16px',
      width: '200px'
    }}>
      <div style={{ 
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        flex: 1
      }}>
        <div style={{ position: 'relative', width: '28px', height: '28px' }}>
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            style={{
              transform: 'rotate(-90deg)',
              position: 'absolute',
              top: 0,
              left: 0
            }}
          >
            <circle
              cx="14"
              cy="14"
              r="12"
              fill="none"
              stroke="#e5e7eb"
              strokeWidth="2"
            />
            <circle
              ref={progressRef}
              cx="14"
              cy="14"
              r="12"
              fill="none"
              stroke="#2563eb"
              strokeWidth="2"
              strokeDasharray={`${2 * Math.PI * 12}`}
              strokeDashoffset={`${2 * Math.PI * 12}`}
              style={{ transition: 'stroke-dashoffset 0.1s linear' }}
            />
          </svg>
          <button
            onClick={togglePlay}
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '28px',
              height: '28px',
              color: '#000'
            }}
          >
            {playing ? <PauseIcon size={16} /> : <PlayIcon size={16} />}
          </button>
        </div>

        <span style={{ 
          fontSize: '13px', 
          color: '#666',
          userSelect: 'none',
          minWidth: '35px'
        }}>
          {formatTime(progress)}
        </span>
      </div>
      
      <span style={{ 
        fontSize: '13px', 
        color: '#666',
        userSelect: 'none',
        minWidth: '35px',
        textAlign: 'right'
      }}>
        {duration ? formatTime(duration) : '0:00'}
      </span>
      
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onLoadedMetadata={(e) => {
          console.log('Loaded metadata, duration:', e.target.duration); // Debug log
          setDuration(e.target.duration);
        }}
        onDurationChange={(e) => {
          console.log('Duration changed:', e.target.duration); // Debug log
          setDuration(e.target.duration);
        }}
        onEnded={() => {
          setPlaying(false);
          setProgress(0);
          updateCircleProgress(0);
        }}
        style={{ display: "none" }}
      />
    </div>
  );
}

const Messages = () => {
  const { user, loading } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [fileInputRef] = useState(() => React.createRef());
  const [recording, setRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const audioChunksRef = useRef([]);
  const [contextMenu, setContextMenu] = useState({ visible: false, x: 0, y: 0, msgId: null });
  const [modalOpen, setModalOpen] = useState(false);
  const [modalImage, setModalImage] = useState(null);
  const [recordingProgress, setRecordingProgress] = useState(0);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const recordingAnimationRef = useRef(null);
  const recordingStartTimeRef = useRef(null);

  useEffect(() => {
    if (user) {
      axios.get(`${API_URL}/messages/conversations`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      }).then(res => setConversations(res.data));
    }
  }, [user]);

  useEffect(() => {
    if (selectedUser && user) {
      axios.get(`${API_URL}/messages/${selectedUser._id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      }).then(res => setMessages(res.data));
    }
  }, [selectedUser, user]);

  const handleSearch = async (e) => {
    setSearch(e.target.value);
    if (e.target.value.trim()) {
      const res = await axios.get(`${API_URL}/users/search?q=${e.target.value}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setSearchResults(res.data);
    } else {
      setSearchResults([]);
    }
  };

  const handleSend = async () => {
    if (!newMessage.trim() || !selectedUser) return;
    const res = await axios.post(`${API_URL}/messages`, {
      receiver: selectedUser._id,
      content: newMessage
    }, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    setMessages([...messages, res.data]);
    setNewMessage('');
  };

  const handleFileUpload = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await axios.post(`${API_URL}/messages/upload`, formData, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`,
        'Content-Type': 'multipart/form-data',
      },
    });
    // Send as a message
    await axios.post(`${API_URL}/messages`, {
      receiver: selectedUser._id,
      content: res.data.url,
      type: file.type.startsWith('audio') ? 'audio' : 'file',
      filename: file.name,
    }, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    // Refresh messages
    const msgRes = await axios.get(`${API_URL}/messages/${selectedUser._id}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    setMessages(msgRes.data);
  };

  const handleStartRecording = async () => {
    if (!navigator.mediaDevices) {
      alert('Audio recording not supported');
      return;
    }
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new window.MediaRecorder(stream);
      
      audioChunksRef.current = [];
      recordingStartTimeRef.current = Date.now();
      setRecordingProgress(0);
      setRecordingDuration(0);
      
      const updateRecordingProgress = () => {
        if (recordingStartTimeRef.current) {
          const currentProgress = (Date.now() - recordingStartTimeRef.current) / 1000;
          setRecordingProgress(currentProgress);
          setRecordingDuration(currentProgress);
          recordingAnimationRef.current = requestAnimationFrame(updateRecordingProgress);
        }
      };
      
      recorder.ondataavailable = e => {
        if (e.data && e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };
      
      recorder.onstop = async () => {
        if (recordingAnimationRef.current) {
          cancelAnimationFrame(recordingAnimationRef.current);
        }
        
        if (!Array.isArray(audioChunksRef.current)) {
          audioChunksRef.current = [];
        }
        
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const file = new File([audioBlob], 'voice-message.webm', { type: 'audio/webm' });
        await handleFileUpload(file);
        
        audioChunksRef.current = [];
        setRecordingProgress(0);
        setRecordingDuration(0);
        recordingStartTimeRef.current = null;
      };
      
      recorder.start();
      setMediaRecorder(recorder);
      setRecording(true);
      recordingAnimationRef.current = requestAnimationFrame(updateRecordingProgress);
      
    } catch (error) {
      console.error('Error starting recording:', error);
      alert('Failed to start recording');
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorder) {
      mediaRecorder.stop();
      setRecording(false);
      if (recordingAnimationRef.current) {
        cancelAnimationFrame(recordingAnimationRef.current);
      }
      recordingStartTimeRef.current = null;
    }
  };

  const handleDeleteMessage = async (msgId) => {
    await axios.delete(`${API_URL}/messages/${msgId}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    setMessages(messages => messages.filter(m => m._id !== msgId));
    setContextMenu({ visible: false, x: 0, y: 0, msgId: null });
  };

  const getFileUrl = (url) => {
    if (url.startsWith('http')) return url;
    // Ensure absolute URL for /uploads
    return `${API_URL.replace('/api','')}${url}`;
  };

  if (loading || !user) {
    return <div style={{textAlign: 'center', marginTop: 80, color: '#888'}}>Loading...</div>;
  }

  return (
    <div style={{ display: 'flex', height: '80vh', maxWidth: 1200, margin: '32px auto', background: '#fff', borderRadius: 12, boxShadow: '0 2px 8px #0001' }}>
      {/* Sidebar */}
      <div style={{ width: 320, borderRight: '1px solid #eee', padding: 24, display: 'flex', flexDirection: 'column' }}>
        <input
          type="text"
          placeholder="Search users to message..."
          value={search}
          onChange={handleSearch}
          style={{ padding: 10, borderRadius: 8, border: '1px solid #ddd', marginBottom: 16 }}
        />
        {search && searchResults.length > 0 ? (
          <div>
            <div style={{ fontWeight: 600, marginBottom: 8 }}>Search Results</div>
            {searchResults.map(u => (
              <div
                key={u._id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: 10,
                  cursor: 'pointer',
                  borderRadius: 8,
                  background: selectedUser && selectedUser._id === u._id ? '#e0e7ff' : 'transparent',
                  fontWeight: selectedUser && selectedUser._id === u._id ? 600 : 400,
                  color: selectedUser && selectedUser._id === u._id ? '#2563eb' : '#222',
                  marginBottom: 4,
                  transition: 'background 0.2s',
                }}
                onClick={() => setSelectedUser(u)}
                onMouseOver={e => (e.currentTarget.style.background = '#f3f4f6')}
                onMouseOut={e => (e.currentTarget.style.background = selectedUser && selectedUser._id === u._id ? '#e0e7ff' : 'transparent')}
              >
                <div style={{
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  background: '#2563eb',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: 18,
                }}>{(u.organizationDetails && u.organizationDetails.name ? u.organizationDetails.name : u.name ? u.name : u.email).charAt(0).toUpperCase()}</div>
                <span>{u.organizationDetails && u.organizationDetails.name ? u.organizationDetails.name : u.name ? u.name : u.email}</span>
              </div>
            ))}
          </div>
        ) : (
          <>
            <div style={{ fontWeight: 600, marginBottom: 8 }}>Chats</div>
            {conversations.map(u => (
              <div
                key={u._id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: 10,
                  cursor: 'pointer',
                  borderRadius: 8,
                  background: selectedUser && selectedUser._id === u._id ? '#e0e7ff' : 'transparent',
                  fontWeight: selectedUser && selectedUser._id === u._id ? 600 : 400,
                  color: selectedUser && selectedUser._id === u._id ? '#2563eb' : '#222',
                  marginBottom: 4,
                  transition: 'background 0.2s',
                }}
                onClick={() => setSelectedUser(u)}
                onMouseOver={e => (e.currentTarget.style.background = '#f3f4f6')}
                onMouseOut={e => (e.currentTarget.style.background = selectedUser && selectedUser._id === u._id ? '#e0e7ff' : 'transparent')}
              >
                <div style={{
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  background: '#2563eb',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: 18,
                }}>{(u.organizationDetails && u.organizationDetails.name ? u.organizationDetails.name : u.name ? u.name : u.email).charAt(0).toUpperCase()}</div>
                <span>{u.organizationDetails && u.organizationDetails.name ? u.organizationDetails.name : u.name ? u.name : u.email}</span>
              </div>
            ))}
          </>
        )}
      </div>
      {/* Chat Window */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: 24 }}>
        {selectedUser && user ? (
          <>
            <div style={{ fontWeight: 600, fontSize: 18, marginBottom: 16, borderBottom: '1px solid #eee', paddingBottom: 8 }}>{selectedUser && selectedUser.organizationDetails && selectedUser.organizationDetails.name ? selectedUser.organizationDetails.name : selectedUser && selectedUser.name ? selectedUser.name : selectedUser && selectedUser.email}</div>
            <div style={{ flex: 1, overflowY: 'auto', marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {messages.map((msg, idx) => {
                const isMe = msg.sender === user._id;
                const bubbleStyle = {
                  alignSelf: isMe ? 'flex-end' : 'flex-start',
                  background: isMe ? '#2563eb' : '#f3f4f6',
                  color: isMe ? '#fff' : '#222',
                  borderRadius: isMe
                    ? '16px 16px 4px 16px'
                    : '16px 16px 16px 4px',
                  padding: '10px 18px',
                  maxWidth: '70%',
                  margin: '4px 0',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.07)',
                };
                const timestampStyle = { fontSize: 11, color: isMe ? '#e0e7ff' : '#888', marginTop: 2, textAlign: 'right' };
                // File or audio message rendering
                if (msg.type === 'audio') {
                  return (
                    <div key={msg._id || idx} style={bubbleStyle}>
                      <CustomAudioPlayer src={getFileUrl(msg.content)} />
                      <div style={timestampStyle}>{new Date(msg.timestamp).toLocaleTimeString()}</div>
                    </div>
                  );
                }
                if (msg.type === 'file') {
                  const isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(msg.filename || msg.content);
                  const isAudio = /\.(mp3|wav|ogg|webm|m4a)$/i.test(msg.filename || msg.content);

                  if (isImage) {
                    return (
                      <div key={msg._id || idx} style={bubbleStyle}
                        onContextMenu={isMe ? (e) => { e.preventDefault(); setContextMenu({ visible: true, x: e.clientX, y: e.clientY, msgId: msg._id }); } : undefined}>
                        <img
                          src={getFileUrl(msg.content)}
                          alt={msg.filename || 'Image'}
                          style={{
                            maxWidth: 220,
                            maxHeight: 220,
                            borderRadius: 12,
                            display: 'block',
                            marginBottom: 6,
                            cursor: 'pointer'
                          }}
                          onClick={() => {
                            setModalImage(getFileUrl(msg.content));
                            setModalOpen(true);
                          }}
                        />
                        <div style={timestampStyle}>{new Date(msg.timestamp).toLocaleTimeString()}</div>
                      </div>
                    );
                  }
                  if (isAudio) {
                    return (
                      <div
                        key={msg._id || idx}
                        style={bubbleStyle}
                        onContextMenu={isMe ? (e) => {
                          e.preventDefault();
                          setContextMenu({ visible: true, x: e.clientX, y: e.clientY, msgId: msg._id });
                        } : undefined}
                      >
                        <CustomAudioPlayer src={getFileUrl(msg.content)} />
                        <div style={timestampStyle}>{new Date(msg.timestamp).toLocaleTimeString()}</div>
                      </div>
                    );
                  }
                  // Not an image or audio: show as file card
                  return (
                    <div key={msg._id || idx} style={{ ...bubbleStyle, background: isMe ? '#2563eb' : '#f3f4f6', padding: 0, overflow: 'hidden', minWidth: 220, maxWidth: 320 }}
                      onContextMenu={isMe ? (e) => { e.preventDefault(); setContextMenu({ visible: true, x: e.clientX, y: e.clientY, msgId: msg._id }); } : undefined}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: isMe ? '#1e40af' : '#e5e7eb', padding: '16px 16px 8px 16px' }}>
                        <FileText size={32} style={{ color: isMe ? '#fff' : '#2563eb' }} />
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 600, color: isMe ? '#fff' : '#222', fontSize: 16 }}>{msg.filename || 'File'}</div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 8, background: isMe ? '#2563eb' : '#f3f4f6', padding: '8px 16px 12px 16px', borderBottomLeftRadius: 12, borderBottomRightRadius: 12 }}>
                        <a href={getFileUrl(msg.content)} target="_blank" rel="noopener noreferrer" style={{ background: '#fff', color: '#2563eb', border: 'none', borderRadius: 6, padding: '6px 18px', fontWeight: 500, textDecoration: 'none', fontSize: 15 }}>Open</a>
                        <a href={getFileUrl(msg.content)} download style={{ background: '#fff', color: '#2563eb', border: 'none', borderRadius: 6, padding: '6px 18px', fontWeight: 500, textDecoration: 'none', fontSize: 15 }}>Save as...</a>
                      </div>
                      <div style={{ ...timestampStyle, padding: '0 16px 8px 16px' }}>{new Date(msg.timestamp).toLocaleTimeString()}</div>
                    </div>
                  );
                }
                // Text message rendering (default)
                return (
                  <div key={msg._id || idx} style={bubbleStyle}
                    onContextMenu={isMe ? (e) => { e.preventDefault(); setContextMenu({ visible: true, x: e.clientX, y: e.clientY, msgId: msg._id }); } : undefined}>
                    {msg.content}
                    <div style={timestampStyle}>{new Date(msg.timestamp).toLocaleTimeString()}</div>
                  </div>
                );
              })}
            </div>
            <div style={{ display: 'flex', gap: 8, position: 'relative', alignItems: 'center', background: '#f3f4f6', borderRadius: 24, padding: '6px 12px', marginTop: 8 }}>
              {/* Emoji Button */}
              <button
                type="button"
                onClick={() => setShowEmojiPicker(val => !val)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: 22,
                  cursor: 'pointer',
                  marginRight: 4
                }}
                tabIndex={0}
              >😊</button>
              {/* File Button */}
              <button
                type="button"
                onClick={() => fileInputRef.current && fileInputRef.current.click()}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: 22,
                  cursor: 'pointer',
                  marginRight: 4
                }}
                tabIndex={0}
              ><Paperclip size={20} /></button>
              <input
                type="file"
                ref={fileInputRef}
                style={{ display: 'none' }}
                onChange={async e => {
                  const file = e.target.files[0];
                  if (file) {
                    await handleFileUpload(file);
                  }
                }}
              />
              {/* Emoji Picker */}
              {showEmojiPicker && (
                <>
                  <div
                    style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', zIndex: 9 }}
                    onClick={() => setShowEmojiPicker(false)}
                  />
                  <div style={{ position: 'absolute', bottom: 60, left: 20, zIndex: 10 }}>
                    <EmojiPicker
                      onEmojiClick={emoji => {
                        setNewMessage(newMessage + emoji.emoji);
                        setShowEmojiPicker(false);
                      }}
                      height={350}
                      width={300}
                    />
                  </div>
                </>
              )}
              {/* Message Input */}
              <input
                type="text"
                placeholder="Type a message..."
                value={newMessage}
                onChange={e => setNewMessage(e.target.value)}
                style={{ flex: 1, padding: 10, borderRadius: 18, border: 'none', background: 'transparent', outline: 'none' }}
                onKeyDown={e => { if (e.key === 'Enter') handleSend(); }}
              />
              {/* Voice Button */}
              <button
                type="button"
                style={{
                  background: recording ? '#e11d48' : '#2563eb',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '50%',
                  width: 40,
                  height: 40,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 22,
                  marginLeft: 4,
                  cursor: 'pointer',
                  position: 'relative'
                }}
                tabIndex={0}
                title={recording ? `Recording: ${formatTime(recordingProgress)}` : 'Voice message'}
                onClick={recording ? handleStopRecording : handleStartRecording}
              >
                <Mic size={20} style={{ position: 'relative', zIndex: 1 }} />
              </button>
              {/* Send Button */}
              <button onClick={handleSend} style={{ background: '#2563eb', color: '#fff', border: 'none', borderRadius: 8, padding: '0 24px', fontWeight: 500, marginLeft: 4 }}>Send</button>
            </div>
            {contextMenu.visible && (
              <div style={{ position: 'fixed', top: contextMenu.y, left: contextMenu.x, zIndex: 1000, background: '#fff', border: '1px solid #ddd', borderRadius: 8, boxShadow: '0 2px 8px #0002', padding: '8px 0', minWidth: 120 }}
                onClick={() => setContextMenu({ ...contextMenu, visible: false })}>
                <div style={{ padding: '8px 16px', cursor: 'pointer', color: '#e11d48', fontWeight: 500 }}
                  onClick={() => handleDeleteMessage(contextMenu.msgId)}>
                  Delete
                </div>
              </div>
            )}
          </>
        ) : (
          <div style={{ color: '#888', textAlign: 'center', marginTop: 80 }}>Select a chat or search for a user to start messaging.</div>
        )}
      </div>
      {/* Modal for enlarged image */}
      {modalOpen && (
        <div
          style={{
            position: 'fixed',
            top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
          }}
          onClick={() => setModalOpen(false)}
        >
          <div
            style={{
              position: 'relative',
              background: '#fff',
              padding: '1rem',
              borderRadius: '8px',
              maxWidth: '90vw',
              maxHeight: '90vh',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            onClick={e => e.stopPropagation()}
          >
            <img
              src={modalImage}
              alt="Enlarged"
              style={{
                maxWidth: '80vw',
                maxHeight: '80vh',
                borderRadius: '8px',
                display: 'block',
                objectFit: 'contain'
              }}
            />
            <button
              onClick={() => setModalOpen(false)}
              style={{
                position: 'absolute',
                top: 8,
                right: 12,
                background: 'none',
                border: 'none',
                fontSize: '2rem',
                cursor: 'pointer',
                color: '#333'
              }}
              aria-label="Close"
            >
              ×
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Messages; 