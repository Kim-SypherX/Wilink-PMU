import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Client } from '@stomp/stompjs';
import { chatAPI, groupeAPI } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { FiSend, FiArrowLeft, FiUsers, FiX, FiCornerUpLeft, FiMic, FiStopCircle, FiTrash2, FiPlay, FiPause } from 'react-icons/fi';

// Simple audio player for voice messages
function AudioMessage({ src }) {
    return (
        <audio
            controls
            src={src}
            preload="metadata"
            style={{ width: '100%', height: 36, borderRadius: 18 }}
        />
    );
}

export default function GroupeChat() {
    const { id } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [groupe, setGroupe] = useState(null);
    const [connected, setConnected] = useState(false);
    const [loading, setLoading] = useState(true);
    const [replyTo, setReplyTo] = useState(null);
    const [contextMenu, setContextMenu] = useState(null);

    // Voice Recording State
    const [isRecording, setIsRecording] = useState(false);
    const [recordingDuration, setRecordingDuration] = useState(0);
    const [audioBlob, setAudioBlob] = useState(null);
    const mediaRecorderRef = useRef(null);
    const timerRef = useRef(null);
    const audioChunksRef = useRef([]);

    const messagesEndRef = useRef(null);
    const stompClient = useRef(null);
    const inputRef = useRef(null);

    const scrollToBottom = useCallback(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, []);

    // Close context menu on click outside
    useEffect(() => {
        const handleClick = () => setContextMenu(null);
        window.addEventListener('click', handleClick);
        return () => window.removeEventListener('click', handleClick);
    }, []);

    const handleCopy = (text) => {
        navigator.clipboard.writeText(text);
        setContextMenu(null);
    };

    const handleReaction = (msg, emoji) => {
        if (!stompClient.current?.active) return;

        const payload = JSON.stringify({
            messageId: msg.id,
            emoji: emoji
        });

        stompClient.current.publish({
            destination: `/app/chat/${id}/react`,
            body: payload,
        });
        setContextMenu(null);
    };

    useEffect(() => {
        const loadData = async () => {
            try {
                const [gRes, mRes] = await Promise.all([
                    groupeAPI.getById(id),
                    chatAPI.getMessages(id),
                ]);
                setGroupe(gRes.data.data);
                setMessages(mRes.data.data || []);
            } catch (err) {
                console.error('Failed to load chat data', err);
            }
            setLoading(false);
        };
        loadData();
    }, [id]);

    useEffect(() => { scrollToBottom(); }, [messages, scrollToBottom]);

    // WebSocket connection
    useEffect(() => {
        const token = localStorage.getItem('accessToken');
        const client = new Client({
            brokerURL: `ws://localhost:8080/ws`,
            connectHeaders: { Authorization: `Bearer ${token}` },
            reconnectDelay: 5000,
            onConnect: () => {
                setConnected(true);
                client.subscribe(`/topic/groupe/${id}`, (message) => {
                    const msg = JSON.parse(message.body);
                    setMessages((prev) => [...prev, msg]);
                });
                client.subscribe(`/topic/groupe/${id}/reactions`, (message) => {
                    const updatedMsg = JSON.parse(message.body);
                    setMessages((prev) => prev.map(m => m.id === updatedMsg.id ? updatedMsg : m));
                });
            },
            onDisconnect: () => setConnected(false),
            onStompError: (frame) => console.error('STOMP error', frame),
        });

        client.activate();
        stompClient.current = client;

        return () => {
            if (client.active) client.deactivate();
        };
    }, [id]);

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorderRef.current = new MediaRecorder(stream);
            audioChunksRef.current = [];

            mediaRecorderRef.current.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    audioChunksRef.current.push(event.data);
                }
            };

            mediaRecorderRef.current.onstop = () => {
                const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                setAudioBlob(blob);
            };

            mediaRecorderRef.current.start();
            setIsRecording(true);
            setRecordingDuration(0);

            timerRef.current = setInterval(() => {
                setRecordingDuration(prev => prev + 1);
            }, 1000);

        } catch (error) {
            console.error('Error accessing microphone:', error);
            alert('Impossible d\'accéder au microphone');
        }
    };

    // Returns a Promise that resolves with the audio Blob
    const stopRecordingAsync = () => {
        return new Promise((resolve) => {
            if (!mediaRecorderRef.current || !isRecording) {
                resolve(null);
                return;
            }
            mediaRecorderRef.current.addEventListener('stop', () => {
                const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                resolve(blob);
            }, { once: true });
            mediaRecorderRef.current.stop();
            mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
            setIsRecording(false);
            clearInterval(timerRef.current);
        });
    };

    const cancelRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
        }
        setIsRecording(false);
        setAudioBlob(null);
        setRecordingDuration(0);
        clearInterval(timerRef.current);
    };

    const sendAudioMessage = async () => {
        if (!stompClient.current?.active) return;

        try {
            // 1. Stop recording and get the blob directly (no race condition)
            const blob = await stopRecordingAsync();
            if (!blob) return;

            // 2. Upload file
            const formData = new FormData();
            formData.append('file', blob, `voice_${Date.now()}.webm`);

            const response = await chatAPI.uploadFile(formData);
            const fileUrl = response.data.data;

            // 3. Send STOMP message
            const payload = JSON.stringify({
                contenu: fileUrl,
                replyToId: replyTo?.id || null,
                type: 'AUDIO'
            });

            stompClient.current.publish({
                destination: `/app/chat/${id}`,
                body: payload,
            });

            // 4. Reset state
            setAudioBlob(null);
            setRecordingDuration(0);
            setReplyTo(null);

        } catch (error) {
            console.error('Error sending voice message:', error);
            alert('Échec de l\'envoi du message vocal');
        }
    };

    const sendMessage = (e) => {
        e.preventDefault();
        if (!input.trim() || !stompClient.current?.active) return;

        const payload = JSON.stringify({
            contenu: input.trim(),
            replyToId: replyTo?.id || null,
            type: 'TEXT'
        });

        stompClient.current.publish({
            destination: `/app/chat/${id}`,
            body: payload,
        });
        setInput('');
        setReplyTo(null);
    };

    const handleReply = (msg) => {
        setReplyTo(msg);
        inputRef.current?.focus();
    };

    const cancelReply = () => setReplyTo(null);

    const scrollToMessage = (msgId) => {
        const el = document.getElementById(`msg-${msgId}`);
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            el.style.transition = 'background 0.3s';
            el.style.background = 'rgba(255,255,255,0.08)';
            setTimeout(() => el.style.background = 'transparent', 1500);
        }
    };

    const formatTime = (d) => new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    const formatDate = (d) => new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });

    const colors = ['#25D366', '#34B7F1', '#9B59B6', '#E67E22', '#E74C3C', '#1ABC9C'];
    const getAuthorColor = (authorId) => colors[(authorId || 0) % colors.length];

    // Group messages by date
    const groupedMessages = messages.reduce((acc, msg) => {
        const date = formatDate(msg.createdAt);
        if (!acc[date]) acc[date] = [];
        acc[date].push(msg);
        return acc;
    }, {});

    if (loading) return <div className="loading-page"><div className="spinner" /></div>;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - var(--header-height, 64px))', marginTop: 'calc(-1 * var(--space-8, 32px))', marginLeft: 'calc(-1 * var(--space-8, 32px))', marginRight: 'calc(-1 * var(--space-8, 32px))', marginBottom: 'calc(-1 * var(--space-8, 32px))' }}>
            <style>
                {`
                    .message-options-btn { opacity: 0; visibility: hidden; transition: opacity 0.2s, visibility 0.2s; }
                    .message-row:hover .message-options-btn { opacity: 1; visibility: visible; }
                `}
            </style>
            {/* ─── Header ─── */}
            <div style={{
                display: 'flex', alignItems: 'center', gap: '14px',
                padding: '12px 16px',
                background: 'linear-gradient(135deg, #075e54, #128c7e)',
                borderRadius: '16px 16px 0 0',
                boxShadow: '0 2px 10px rgba(0,0,0,0.3)',
            }}>
                <button onClick={() => navigate('/groupes')} style={{
                    background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: '50%',
                    width: 38, height: 38, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: 'pointer', color: '#fff', transition: 'background 0.2s',
                }}>
                    <FiArrowLeft size={18} />
                </button>
                <div style={{
                    width: 42, height: 42, borderRadius: '50%',
                    background: 'rgba(255,255,255,0.2)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '20px',
                }}>👥</div>
                <div style={{ flex: 1 }}>
                    <h2 style={{ fontSize: '16px', fontWeight: 700, color: '#fff', margin: 0 }}>
                        {groupe?.nom || 'Chat'}
                    </h2>
                    <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.75)', margin: 0 }}>
                        {groupe?.membres?.length || 0} membres
                        <span style={{ marginLeft: 8 }}>
                            {connected ? '🟢 En ligne' : '🔴 Déconnecté'}
                        </span>
                    </p>
                </div>
            </div>

            {/* ─── Messages area ─── */}
            <div style={{
                flex: 1, overflowY: 'auto', padding: '16px 12px',
                background: `linear-gradient(180deg, #0b1a1e 0%, #0d2129 50%, #0b1a1e 100%)`,
                backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.02'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
                display: 'flex', flexDirection: 'column', gap: '4px',
            }}>
                {messages.length === 0 ? (
                    <div style={{
                        textAlign: 'center', padding: '40px 20px',
                        background: 'rgba(0,0,0,0.25)', borderRadius: 12,
                        margin: 'auto', maxWidth: 300,
                    }}>
                        <div style={{ fontSize: 48, marginBottom: 12 }}>💬</div>
                        <p style={{ color: 'rgba(255,255,255,0.6)', margin: 0, fontSize: 14 }}>
                            Début de la conversation !<br />Dites bonjour à votre groupe.
                        </p>
                    </div>
                ) : (
                    Object.entries(groupedMessages).map(([date, msgs]) => (
                        <div key={date}>
                            {/* Date pill */}
                            <div style={{ textAlign: 'center', margin: '12px 0' }}>
                                <span style={{
                                    display: 'inline-block', padding: '4px 14px',
                                    background: 'rgba(255,255,255,0.08)', borderRadius: 20,
                                    fontSize: 11, color: 'rgba(255,255,255,0.55)',
                                    fontWeight: 500, letterSpacing: 0.3,
                                }}>
                                    {date}
                                </span>
                            </div>
                            {msgs.map((msg, i) => {
                                const isMe = msg.auteurId === user?.id;
                                const prevMsg = i > 0 ? msgs[i - 1] : null;
                                const sameSender = prevMsg && prevMsg.auteurId === msg.auteurId;
                                const authorColor = getAuthorColor(msg.auteurId);
                                const replyAuthorColor = msg.replyToId ? getAuthorColor(msg.replyToAuteurPrenom ? (messages.find(m => m.id === msg.replyToId)?.auteurId || 0) : 0) : null;

                                return (
                                    <div key={msg.id} id={`msg-${msg.id}`} style={{
                                        display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start',
                                        alignItems: 'center', gap: 4,
                                        marginBottom: sameSender ? 8 : 16,
                                        paddingLeft: isMe ? '15%' : 0,
                                        paddingRight: isMe ? 0 : '15%',
                                        position: 'relative',
                                    }}
                                        className="message-row"
                                    >
                                        <div style={{
                                            maxWidth: '100%',
                                            padding: '7px 10px 6px',
                                            borderRadius: isMe
                                                ? (sameSender ? '10px 10px 4px 10px' : '10px 10px 4px 10px')
                                                : (sameSender ? '10px 10px 10px 4px' : '10px 10px 10px 4px'),
                                            background: isMe
                                                ? 'linear-gradient(135deg, #005c4b, #008c6e)'
                                                : '#1f2c33',
                                            boxShadow: '0 1px 2px rgba(0,0,0,0.2)',
                                            position: 'relative',
                                        }}>
                                            {/* Context Menu Button (visible on hover) */}
                                            <div className="message-options-btn" style={{
                                                position: 'absolute', top: 0, right: 0,
                                                background: 'linear-gradient(90deg, transparent, rgba(0,0,0,0.2) 30%)',
                                                padding: '4px 8px 0 15px', borderRadius: '0 10px 0 0',
                                                cursor: 'pointer', zIndex: 10,
                                            }} onClick={(e) => {
                                                e.stopPropagation();
                                                setContextMenu({ x: e.clientX, y: e.clientY, msg });
                                            }}>
                                                <div style={{
                                                    width: 0, height: 0, borderLeft: '6px solid transparent',
                                                    borderRight: '6px solid transparent', borderTop: '6px solid rgba(255,255,255,0.6)',
                                                }} />
                                            </div>

                                            {/* Author name */}
                                            {!isMe && !sameSender && (
                                                <p style={{
                                                    fontSize: 12, fontWeight: 600,
                                                    color: authorColor, margin: '0 0 2px',
                                                }}>
                                                    {msg.auteurPrenom} {msg.auteurNom}
                                                </p>
                                            )}

                                            {/* ─── Quoted reply bubble ─── */}
                                            {msg.replyToId && (
                                                <div
                                                    onClick={() => scrollToMessage(msg.replyToId)}
                                                    style={{
                                                        background: isMe ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.06)',
                                                        borderLeft: `3px solid ${replyAuthorColor || '#25D366'}`,
                                                        borderRadius: '4px 8px 8px 4px',
                                                        padding: '6px 10px',
                                                        marginBottom: 5,
                                                        cursor: 'pointer',
                                                        transition: 'background 0.15s',
                                                    }}
                                                >
                                                    <p style={{
                                                        fontSize: 11.5, fontWeight: 600,
                                                        color: replyAuthorColor || '#25D366',
                                                        margin: '0 0 1px',
                                                    }}>
                                                        {msg.replyToAuteurPrenom} {msg.replyToAuteurNom}
                                                    </p>
                                                    <p style={{
                                                        fontSize: 12, color: 'rgba(255,255,255,0.5)',
                                                        margin: 0, overflow: 'hidden',
                                                        textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                                                        maxWidth: 280,
                                                    }}>
                                                        {msg.replyToContenu}
                                                    </p>
                                                </div>
                                            )}

                                            {/* Message + time inline */}
                                            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
                                                {msg.type === 'AUDIO' ? (
                                                    <div style={{ width: 240, marginTop: 4 }}>
                                                        <AudioMessage src={msg.contenu} />
                                                    </div>
                                                ) : (
                                                    <p style={{
                                                        margin: 0, fontSize: 14.5, lineHeight: 1.4,
                                                        wordBreak: 'break-word', color: '#e9edef', flex: 1,
                                                    }}>
                                                        {msg.contenu}
                                                    </p>
                                                )}
                                                <span style={{
                                                    fontSize: 10.5, color: 'rgba(255,255,255,0.45)',
                                                    whiteSpace: 'nowrap', flexShrink: 0, lineHeight: '18px',
                                                }}>
                                                    {formatTime(msg.createdAt)}
                                                    {isMe && <span style={{ marginLeft: 3 }}>✓✓</span>}
                                                </span>
                                            </div>
                                            {/* Reactions Row (simple display for now) */}
                                            {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                                                <div style={{
                                                    position: 'absolute', bottom: -14, right: isMe ? 4 : null, left: isMe ? null : 4,
                                                    background: '#2a3942', padding: '3px 8px', borderRadius: 12,
                                                    border: '1px solid rgba(255,255,255,0.12)', display: 'flex', gap: 4, alignItems: 'center',
                                                    boxShadow: '0 2px 6px rgba(0,0,0,0.4)',
                                                    zIndex: 1,
                                                }}>
                                                    {Object.entries(msg.reactions).map(([emoji, count]) => (
                                                        <span key={emoji} style={{ fontSize: 14, lineHeight: 1 }}>
                                                            {emoji}{count > 1 && <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.7)', marginLeft: 2 }}>{count}</span>}
                                                        </span>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ))
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* ─── Reply preview + Input bar ─── */}
            <div style={{
                background: '#1f2c33',
                borderRadius: '0 0 16px 16px',
            }}>
                {/* Reply preview banner */}
                {replyTo && (
                    <div style={{
                        display: 'flex', alignItems: 'center', gap: 10,
                        padding: '8px 14px',
                        borderTop: '1px solid rgba(255,255,255,0.06)',
                        borderBottom: '1px solid rgba(255,255,255,0.06)',
                    }}>
                        <div style={{
                            flex: 1,
                            borderLeft: `3px solid ${getAuthorColor(replyTo.auteurId)}`,
                            paddingLeft: 10,
                            overflow: 'hidden',
                        }}>
                            <p style={{
                                fontSize: 12, fontWeight: 600, margin: 0,
                                color: getAuthorColor(replyTo.auteurId),
                            }}>
                                {replyTo.auteurId === user?.id ? 'Vous' : `${replyTo.auteurPrenom} ${replyTo.auteurNom}`}
                            </p>
                            <p style={{
                                fontSize: 12.5, color: 'rgba(255,255,255,0.5)', margin: 0,
                                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                            }}>
                                {replyTo.contenu}
                            </p>
                        </div>
                        <button onClick={cancelReply} style={{
                            background: 'none', border: 'none', cursor: 'pointer',
                            color: 'rgba(255,255,255,0.5)', padding: 4,
                        }}>
                            <FiX size={18} />
                        </button>
                    </div>
                )}

                {/* Input row */}
                {isRecording ? (
                    <div style={{
                        display: 'flex', alignItems: 'center', gap: 10,
                        padding: '8px 10px', background: '#2a3942', borderRadius: 24, margin: '8px 10px'
                    }}>
                        <div style={{
                            flex: 1, display: 'flex', alignItems: 'center', gap: 12, className: 'recording-ui'
                        }}>
                            <div style={{
                                width: 10, height: 10, borderRadius: '50%', background: '#ff3b30',
                                animation: 'pulse 1s infinite'
                            }} />
                            <span style={{ color: '#e9edef', fontSize: 16, fontFamily: 'monospace' }}>
                                {Math.floor(recordingDuration / 60)}:{(recordingDuration % 60).toString().padStart(2, '0')}
                            </span>
                        </div>
                        <button onClick={cancelRecording} style={{
                            background: 'none', border: 'none', color: '#ef5350', cursor: 'pointer', padding: 8
                        }}>
                            <FiTrash2 size={22} />
                        </button>
                        <button onClick={sendAudioMessage} style={{
                            background: '#00a884', border: 'none', borderRadius: '50%',
                            width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center',
                            cursor: 'pointer', transition: 'background 0.2s'
                        }}>
                            <FiSend size={18} color="#fff" />
                        </button>
                    </div>
                ) : (
                    <form onSubmit={sendMessage} style={{
                        display: 'flex', alignItems: 'center', gap: 8,
                        padding: '8px 10px',
                    }}>
                        <div style={{
                            flex: 1, display: 'flex', alignItems: 'center',
                            background: '#2a3942', borderRadius: 24,
                            padding: '6px 16px',
                        }}>
                            <input
                                ref={inputRef}
                                placeholder="Message..."
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                autoFocus
                                style={{
                                    flex: 1, border: 'none', outline: 'none',
                                    background: 'transparent', color: '#e9edef',
                                    fontSize: 15, padding: '6px 0',
                                }}
                            />
                        </div>
                        {input.trim() ? (
                            <button
                                type="submit"
                                disabled={!connected}
                                style={{
                                    width: 44, height: 44, borderRadius: '50%',
                                    background: '#00a884',
                                    border: 'none', cursor: 'pointer',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    transition: 'background 0.2s', flexShrink: 0,
                                }}
                            >
                                <FiSend size={18} color="#fff" />
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={startRecording}
                                style={{
                                    width: 44, height: 44, borderRadius: '50%',
                                    background: '#00a884',
                                    border: 'none', cursor: 'pointer',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    transition: 'background 0.2s', flexShrink: 0,
                                }}
                            >
                                <FiMic size={20} color="#fff" />
                            </button>
                        )}
                    </form>
                )}
            </div>

            {/* Context Menu Overlay */}
            {
                contextMenu && (
                    <div style={{
                        position: 'fixed',
                        top: Math.min(contextMenu.y, window.innerHeight - 150),
                        left: Math.min(contextMenu.x - 100, window.innerWidth - 160),
                        background: '#233138',
                        border: '1px solid #1f2c33',
                        borderRadius: 6,
                        boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
                        zIndex: 2000,
                        minWidth: 160,
                        padding: '4px 0',
                        animation: 'fadeIn 0.1s ease-out'
                    }} onClick={e => e.stopPropagation()}>
                        <style>
                            {`
                          .ctx-item:hover { background-color: #111b21; }
                          @keyframes fadeIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
                        `}
                        </style>
                        <div className="ctx-item" onClick={() => { handleReply(contextMenu.msg); setContextMenu(null); }}
                            style={{ padding: '10px 16px', color: '#d1d7db', cursor: 'pointer', fontSize: 14.5, display: 'flex', alignItems: 'center', gap: 10 }}>
                            <FiCornerUpLeft /> Répondre
                        </div>
                        <div className="ctx-item" onClick={() => { handleCopy(contextMenu.msg.contenu); setContextMenu(null); }}
                            style={{ padding: '10px 16px', color: '#d1d7db', cursor: 'pointer', fontSize: 14.5, display: 'flex', alignItems: 'center', gap: 10 }}>
                            <span style={{ fontSize: 16 }}>📋</span> Copier
                        </div>
                        <div style={{ padding: '8px 12px', borderTop: '1px solid #374045', marginTop: 4 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                {['👍', '❤️', '😂', '😮', '😢', '🙏'].map(e => (
                                    <span key={e} style={{ cursor: 'pointer', fontSize: 20, transition: 'transform 0.1s' }}
                                        onClick={() => handleReaction(contextMenu.msg, e)}
                                        onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.2)'}
                                        onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
                                    >{e}</span>
                                ))}
                            </div>
                        </div>
                    </div>
                )
            }
        </div >
    );
}
