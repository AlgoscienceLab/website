import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  FaVideo,
  FaVideoSlash,
  FaMicrophone,
  FaMicrophoneSlash,
  FaDesktop,
  FaPhoneSlash,
  FaComments,
  FaHandPaper,
  FaPoll,
  FaQuestionCircle,
  FaChalkboard,
  FaStar,
  FaStickyNote,
  FaRecordVinyl,
  FaPaperPlane,
  FaDownload,
  FaEraser,
  FaPen,
  FaTrash,
  FaCheck,
  FaUsers,
  FaExpand,
  FaCircle,
  FaHeadphones,
} from 'react-icons/fa';
import { useLMS } from '../context/LMSContext';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';

const CHANNEL_NAME = 'asl_live_classroom_sync_v1';
const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

const LiveClassroom = () => {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { data, currentUser, updateLiveRoom, notify } = useLMS();

  const liveClass = data.liveClasses.find((l) => l.id === roomId);
  const course = liveClass ? data.courses.find((c) => c.id === liveClass.courseId) : null;
  const moduleObj = liveClass && course
    ? (course.modules || []).find((m) => m.id === liveClass.moduleId)
    : null;

  const isHost = currentUser?.role === 'admin';
  const myName = currentUser?.name || 'Guest';
  const myId = currentUser?.id || 'guest';

  // Media Refs & States (separate audio & video streams so toggling cam never kills mic!)
  const camVideoRef = useRef(null);
  const screenVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const monitorAudioRef = useRef(null);

  const audioStreamRef = useRef(null);
  const camStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const peersRef = useRef({});
  const supaChannelRef = useRef(null);

  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);
  const channelRef = useRef(null);

  const [camOn, setCamOn] = useState(false);
  const [micOn, setMicOn] = useState(false);
  const [monitorOn, setMonitorOn] = useState(false);
  const [screenOn, setScreenOn] = useState(false);
  const [remoteHasVideo, setRemoteHasVideo] = useState(false);
  const [recording, setRecording] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [stageMode, setStageMode] = useState('video'); // video | whiteboard
  const [sideTab, setSideTab] = useState('chat'); // chat | participants | polls | qa | feedback | notes
  const [elapsed, setElapsed] = useState(0);

  // Interaction inputs
  const [chatInput, setChatInput] = useState('');
  const [qaInput, setQaInput] = useState('');
  const [pollQ, setPollQ] = useState('');
  const [pollOpts, setPollOpts] = useState(['', '', '']);
  const [fbRating, setFbRating] = useState(5);
  const [fbComment, setFbComment] = useState('');
  const [notesDraft, setNotesDraft] = useState(liveClass?.classNotes || '');

  // Whiteboard Canvas State
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const lastPosRef = useRef({ x: 0, y: 0 });
  const [wbTool, setWbTool] = useState('pen'); // pen | eraser
  const [wbColor, setWbColor] = useState('#ffca28');
  const [wbSize, setWbSize] = useState(3);

  // Session timer
  useEffect(() => {
    const t = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);

  // Cross-tab realtime sync via BroadcastChannel
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined' || !roomId) return;
    const ch = new BroadcastChannel(CHANNEL_NAME);
    channelRef.current = ch;
    ch.onmessage = (event) => {
      const msg = event.data;
      if (!msg || msg.roomId !== roomId) return;
      if (msg.type === 'CHAT') {
        updateLiveRoom(roomId, (room) => ({
          ...room,
          chatMessages: [...(room.chatMessages || []), msg.payload],
        }));
      } else if (msg.type === 'HAND') {
        updateLiveRoom(roomId, (room) => {
          const cur = room.raisedHands || [];
          const exists = cur.some((h) => h.userId === msg.payload.userId);
          return {
            ...room,
            raisedHands: exists
              ? cur.filter((h) => h.userId !== msg.payload.userId)
              : [...cur, msg.payload],
          };
        });
      }
    };
    return () => {
      ch.close();
      channelRef.current = null;
    };
  }, [roomId, updateLiveRoom]);

  // Keep notes draft in sync if liveClass loads
  useEffect(() => {
    if (liveClass?.classNotes !== undefined) {
      setNotesDraft(liveClass.classNotes);
    }
  }, [liveClass?.classNotes]);

  // Attach streams cleanly to video elements
  useEffect(() => {
    if (camVideoRef.current && camStreamRef.current) {
      camVideoRef.current.srcObject = camStreamRef.current;
    }
  }, [camOn, stageMode]);

  useEffect(() => {
    if (screenVideoRef.current && screenStreamRef.current) {
      screenVideoRef.current.srcObject = screenStreamRef.current;
    }
  }, [screenOn, stageMode]);

  // Helper: combine currently active tracks for WebRTC broadcast / recording
  const getBroadcastStream = useCallback(() => {
    const tracks = [];
    const activeVideo = screenStreamRef.current?.getVideoTracks()?.[0] || camStreamRef.current?.getVideoTracks()?.[0];
    const activeAudio = audioStreamRef.current?.getAudioTracks()?.[0];
    if (activeVideo) tracks.push(activeVideo);
    if (activeAudio) tracks.push(activeAudio);
    return new MediaStream(tracks);
  }, []);

  // Push updated tracks to all connected WebRTC peers
  const renegotiatePeers = useCallback(async () => {
    const stream = getBroadcastStream();
    for (const [peerId, pc] of Object.entries(peersRef.current)) {
      pc.getSenders().forEach((s) => pc.removeTrack(s));
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));
      try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        supaChannelRef.current?.send({
          type: 'broadcast',
          event: 'webrtc_signal',
          payload: { from: myId, to: peerId, type: 'offer', sdp: offer },
        });
      } catch {
        // ignore negotiation error
      }
    }
  }, [getBroadcastStream, myId]);

  // Supabase Realtime Channel: cross-device Chat, Polls, Q&A, Raise Hand & WebRTC signaling
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !roomId) return;
    const ch = supabase.channel(`live_room_${roomId}`, {
      config: { broadcast: { self: false } },
    });
    supaChannelRef.current = ch;

    ch.on('broadcast', { event: 'room_chat' }, ({ payload }) => {
      if (!payload) return;
      updateLiveRoom(roomId, (room) => ({
        ...room,
        chatMessages: [...(room.chatMessages || []).filter((m) => m.id !== payload.id), payload],
      }));
    });

    ch.on('broadcast', { event: 'room_hand' }, ({ payload }) => {
      if (!payload) return;
      updateLiveRoom(roomId, (room) => {
        const cur = room.raisedHands || [];
        const exists = cur.some((h) => h.userId === payload.userId);
        return {
          ...room,
          raisedHands: exists ? cur.filter((h) => h.userId !== payload.userId) : [...cur, payload],
        };
      });
    });

    ch.on('broadcast', { event: 'peer_join' }, async ({ payload }) => {
      if (!isHost || !payload?.peerId || payload.peerId === myId) return;
      const peerId = payload.peerId;
      const pc = new RTCPeerConnection(ICE_SERVERS);
      peersRef.current[peerId] = pc;
      const stream = getBroadcastStream();
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));
      pc.onicecandidate = (e) => {
        if (e.candidate) {
          ch.send({
            type: 'broadcast',
            event: 'webrtc_signal',
            payload: { from: myId, to: peerId, type: 'ice', candidate: e.candidate },
          });
        }
      };
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      ch.send({
        type: 'broadcast',
        event: 'webrtc_signal',
        payload: { from: myId, to: peerId, type: 'offer', sdp: offer },
      });
    });

    ch.on('broadcast', { event: 'webrtc_signal' }, async ({ payload }) => {
      if (!payload || payload.to !== myId) return;
      const fromId = payload.from;
      let pc = peersRef.current[fromId];

      if (payload.type === 'offer') {
        if (!pc) {
          pc = new RTCPeerConnection(ICE_SERVERS);
          peersRef.current[fromId] = pc;
          pc.onicecandidate = (e) => {
            if (e.candidate) {
              ch.send({
                type: 'broadcast',
                event: 'webrtc_signal',
                payload: { from: myId, to: fromId, type: 'ice', candidate: e.candidate },
              });
            }
          };
          pc.ontrack = (e) => {
            const incoming = e.streams[0] || new MediaStream([e.track]);
            remoteStreamRef.current = incoming;
            if (remoteAudioRef.current) {
              remoteAudioRef.current.srcObject = incoming;
              remoteAudioRef.current.play?.().catch(() => {});
            }
            if (remoteVideoRef.current && incoming.getVideoTracks().length > 0) {
              remoteVideoRef.current.srcObject = incoming;
              setRemoteHasVideo(true);
            }
          };
        }
        await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        ch.send({
          type: 'broadcast',
          event: 'webrtc_signal',
          payload: { from: myId, to: fromId, type: 'answer', sdp: answer },
        });
      } else if (payload.type === 'answer' && pc) {
        await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
      } else if (payload.type === 'ice' && pc && payload.candidate) {
        await pc.addIceCandidate(new RTCIceCandidate(payload.candidate)).catch(() => {});
      }
    });

    ch.subscribe((status) => {
      if (status === 'SUBSCRIBED' && !isHost) {
        ch.send({ type: 'broadcast', event: 'peer_join', payload: { peerId: myId } });
      }
    });

    return () => {
      Object.values(peersRef.current).forEach((pc) => pc.close());
      peersRef.current = {};
      supabase.removeChannel(ch);
      supaChannelRef.current = null;
    };
  }, [roomId, myId, isHost, getBroadcastStream, updateLiveRoom]);

  // Attach monitor audio element whenever monitor toggle or mic changes
  useEffect(() => {
    if (!monitorAudioRef.current) return;
    if (monitorOn && micOn && audioStreamRef.current) {
      monitorAudioRef.current.srcObject = audioStreamRef.current;
      monitorAudioRef.current.volume = 0.85;
      monitorAudioRef.current.play?.().catch(() => {});
    } else {
      monitorAudioRef.current.srcObject = null;
    }
  }, [monitorOn, micOn]);

  // Audio level meter when mic is on (reads dedicated audioStreamRef!)
  useEffect(() => {
    if (!micOn || !audioStreamRef.current) {
      setAudioLevel(0);
      return;
    }
    const audioTracks = audioStreamRef.current.getAudioTracks();
    if (!audioTracks.length) return;
    let rafId;
    let audioCtx;
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume?.();
      const src = audioCtx.createMediaStreamSource(audioStreamRef.current);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      src.connect(analyser);
      const buf = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(buf);
        const avg = buf.reduce((s, v) => s + v, 0) / buf.length;
        setAudioLevel(Math.min(100, Math.round((avg / 100) * 100)));
        rafId = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      // ignore AudioContext restriction
    }
    return () => {
      cancelAnimationFrame(rafId);
      audioCtx?.close?.();
    };
  }, [micOn]);

  // Cleanup all media tracks on unmount
  useEffect(() => {
    return () => {
      audioStreamRef.current?.getTracks().forEach((t) => t.stop());
      camStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const toggleCamera = async () => {
    if (camOn) {
      camStreamRef.current?.getTracks().forEach((t) => t.stop());
      camStreamRef.current = null;
      setCamOn(false);
      if (isHost) renegotiatePeers();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      camStreamRef.current = stream;
      if (camVideoRef.current) camVideoRef.current.srcObject = stream;
      setCamOn(true);
      if (isHost) renegotiatePeers();
    } catch {
      notify('Camera permission denied or no camera detected.', 'error');
    }
  };

  const toggleMic = async () => {
    if (micOn) {
      audioStreamRef.current?.getAudioTracks().forEach((t) => {
        t.enabled = false;
      });
      setMicOn(false);
      return;
    }
    try {
      if (audioStreamRef.current && audioStreamRef.current.getAudioTracks().length > 0) {
        audioStreamRef.current.getAudioTracks().forEach((t) => {
          t.enabled = true;
        });
        setMicOn(true);
      } else {
        const audioStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        audioStreamRef.current = audioStream;
        setMicOn(true);
      }
      if (isHost) renegotiatePeers();
      notify('Microphone active! Click "Test Mic" if you want to hear yourself.', 'success');
    } catch {
      notify('Microphone permission denied or no mic detected.', 'error');
    }
  };

  const toggleScreenShare = async () => {
    if (screenOn) {
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
      setScreenOn(false);
      if (isHost) renegotiatePeers();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      screenStreamRef.current = stream;
      if (screenVideoRef.current) screenVideoRef.current.srcObject = stream;
      stream.getVideoTracks()[0].onended = () => {
        setScreenOn(false);
        screenStreamRef.current = null;
        if (isHost) renegotiatePeers();
      };
      setScreenOn(true);
      setStageMode('video');
      if (isHost) renegotiatePeers();
      notify('Screen sharing started!');
    } catch {
      notify('Screen share cancelled.', 'info');
    }
  };

  const toggleRecording = () => {
    if (recording) {
      mediaRecorderRef.current?.stop();
      setRecording(false);
      return;
    }
    const targetStream = screenStreamRef.current || camStreamRef.current;
    if (!targetStream) {
      notify('Turn on Camera or Screen Share first to record.', 'error');
      return;
    }
    try {
      recordedChunksRef.current = [];
      const mr = new MediaRecorder(targetStream, { mimeType: 'video/webm' });
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${(liveClass?.title || 'live-class').replace(/\s+/g, '-')}.webm`;
        a.click();
        URL.revokeObjectURL(url);
        notify('Recording saved as WebM!');
      };
      mr.start();
      mediaRecorderRef.current = mr;
      setRecording(true);
      notify('Recording started...');
    } catch {
      notify('Recording is not supported in this browser.', 'error');
    }
  };

  // Whiteboard drawing handlers
  const getCanvasPoint = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const startDraw = (e) => {
    drawingRef.current = true;
    lastPosRef.current = getCanvasPoint(e);
  };

  const draw = (e) => {
    if (!drawingRef.current || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    const pt = getCanvasPoint(e);
    ctx.beginPath();
    ctx.moveTo(lastPosRef.current.x, lastPosRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.strokeStyle = wbTool === 'eraser' ? '#0d111a' : wbColor;
    ctx.lineWidth = wbTool === 'eraser' ? wbSize * 5 : wbSize;
    ctx.lineCap = 'round';
    ctx.stroke();
    lastPosRef.current = pt;
  };

  const stopDraw = () => {
    drawingRef.current = false;
  };

  const clearWhiteboard = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0d111a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  const downloadWhiteboard = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `whiteboard-${liveClass?.title || 'session'}.png`;
    a.click();
  };

  useEffect(() => {
    if (stageMode === 'whiteboard' && canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      ctx.fillStyle = '#0d111a';
      ctx.fillRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
  }, [stageMode]);

  // Actions
  const sendChat = (e) => {
    e.preventDefault();
    if (!chatInput.trim() || !liveClass) return;
    const msg = {
      id: `msg_${Date.now()}`,
      sender: myName,
      role: currentUser?.role || 'student',
      text: chatInput.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    updateLiveRoom(liveClass.id, (room) => ({
      ...room,
      chatMessages: [...(room.chatMessages || []), msg],
    }));
    channelRef.current?.postMessage({ roomId: liveClass.id, type: 'CHAT', payload: msg });
    supaChannelRef.current?.send({ type: 'broadcast', event: 'room_chat', payload: msg });
    setChatInput('');
  };

  const toggleHand = () => {
    if (!liveClass) return;
    const payload = { userId: myId, name: myName, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
    updateLiveRoom(liveClass.id, (room) => {
      const cur = room.raisedHands || [];
      const exists = cur.some((h) => h.userId === myId);
      return {
        ...room,
        raisedHands: exists ? cur.filter((h) => h.userId !== myId) : [...cur, payload],
      };
    });
    channelRef.current?.postMessage({ roomId: liveClass.id, type: 'HAND', payload });
    supaChannelRef.current?.send({ type: 'broadcast', event: 'room_hand', payload });
  };

  const createPoll = (e) => {
    e.preventDefault();
    const validOpts = pollOpts.map((o) => o.trim()).filter(Boolean);
    if (!pollQ.trim() || validOpts.length < 2) {
      notify('Enter a question and at least 2 options.', 'error');
      return;
    }
    const poll = {
      id: `poll_${Date.now()}`,
      question: pollQ.trim(),
      options: validOpts.map((text, idx) => ({ id: idx, text, votes: [] })),
      createdAt: new Date().toISOString(),
    };
    updateLiveRoom(liveClass.id, (room) => ({
      ...room,
      polls: [poll, ...(room.polls || [])],
    }));
    setPollQ('');
    setPollOpts(['', '', '']);
    notify('Live MCQ poll launched!');
  };

  const votePoll = (pollId, optionId) => {
    updateLiveRoom(liveClass.id, (room) => ({
      ...room,
      polls: (room.polls || []).map((p) => {
        if (p.id !== pollId) return p;
        return {
          ...p,
          options: p.options.map((opt) => {
            const withoutMe = opt.votes.filter((uid) => uid !== myId);
            return opt.id === optionId
              ? { ...opt, votes: [...withoutMe, myId] }
              : { ...opt, votes: withoutMe };
          }),
        };
      }),
    }));
  };

  const submitQuestion = (e) => {
    e.preventDefault();
    if (!qaInput.trim()) return;
    const item = {
      id: `qa_${Date.now()}`,
      author: myName,
      text: qaInput.trim(),
      answered: false,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    updateLiveRoom(liveClass.id, (room) => ({
      ...room,
      qaItems: [item, ...(room.qaItems || [])],
    }));
    setQaInput('');
  };

  const toggleQaAnswered = (qaId) => {
    updateLiveRoom(liveClass.id, (room) => ({
      ...room,
      qaItems: (room.qaItems || []).map((q) => (q.id === qaId ? { ...q, answered: !q.answered } : q)),
    }));
  };

  const submitFeedback = (e) => {
    e.preventDefault();
    const fb = {
      id: `fb_${Date.now()}`,
      student: myName,
      rating: fbRating,
      comment: fbComment.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    updateLiveRoom(liveClass.id, (room) => ({
      ...room,
      feedbacks: [fb, ...(room.feedbacks || [])],
    }));
    setFbComment('');
    notify('Thank you for your feedback!');
  };

  const saveNotes = () => {
    updateLiveRoom(liveClass.id, (room) => ({ ...room, classNotes: notesDraft }));
    notify('Session notes saved');
  };

  const leaveRoom = useCallback(() => {
    audioStreamRef.current?.getTracks().forEach((t) => t.stop());
    camStreamRef.current?.getTracks().forEach((t) => t.stop());
    screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    Object.values(peersRef.current).forEach((pc) => pc.close());
    navigate(isHost ? '/admin' : '/student');
  }, [isHost, navigate]);

  const formatDuration = (s) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${h > 0 ? `${h}:` : ''}${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };

  if (!liveClass) {
    return (
      <div className="lc-shell" style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 14 }}>
        <h2>Live Classroom Not Found</h2>
        <button className="lms-btn lms-btn-primary" onClick={() => navigate(isHost ? '/admin' : '/student')}>
          Back to Dashboard
        </button>
      </div>
    );
  }

  const raisedHands = liveClass.raisedHands || [];
  const handRaised = raisedHands.some((h) => h.userId === myId);
  const chatMessages = liveClass.chatMessages || [];
  const polls = liveClass.polls || [];
  const qaItems = liveClass.qaItems || [];
  const feedbacks = liveClass.feedbacks || [];

  return (
    <div className="lc-shell">
      {/* Top Room Header */}
      <header className="lc-header">
        <div className="lc-header-left">
          <span className={`lc-live-pill ${liveClass.status === 'live' ? 'active' : ''}`}>
            <FaCircle style={{ fontSize: '0.55rem' }} /> {liveClass.status === 'live' ? 'LIVE' : liveClass.status.toUpperCase()}
          </span>
          <div>
            <div className="lc-room-title">{liveClass.title}</div>
            <div className="lc-room-sub">
              {course?.title || 'VLSI Course'}
              {moduleObj ? ` · ${moduleObj.title}` : ''}
              {' · '}{formatDuration(elapsed)}
            </div>
          </div>
        </div>

        <div className="lc-header-right">
          <button
            className={`lms-btn lms-btn-sm ${stageMode === 'video' ? 'lms-btn-primary' : ''}`}
            onClick={() => setStageMode('video')}
          >
            <FaVideo /> Stage
          </button>
          <button
            className={`lms-btn lms-btn-sm ${stageMode === 'whiteboard' ? 'lms-btn-primary' : ''}`}
            onClick={() => setStageMode('whiteboard')}
          >
            <FaChalkboard /> Whiteboard
          </button>
          {isHost && (
            <button
              className={`lms-btn lms-btn-sm ${liveClass.status === 'live' ? 'lms-btn-danger' : 'lms-btn-success'}`}
              onClick={() => {
                const next = liveClass.status === 'live' ? 'completed' : 'live';
                updateLiveRoom(liveClass.id, (r) => ({ ...r, status: next }));
                notify(next === 'live' ? 'Class is now LIVE!' : 'Class marked completed');
              }}
            >
              {liveClass.status === 'live' ? 'End Class' : 'Go Live'}
            </button>
          )}
        </div>
      </header>

      {/* Main Classroom Grid */}
      <div className="lc-body">
        {/* Stage Area */}
        <div className="lc-stage-col">
          {stageMode === 'whiteboard' ? (
            <div className="lc-whiteboard-wrap">
              <div className="lc-wb-toolbar">
                <button className={`lms-btn lms-btn-sm ${wbTool === 'pen' ? 'lms-btn-primary' : ''}`} onClick={() => setWbTool('pen')}>
                  <FaPen /> Pen
                </button>
                <button className={`lms-btn lms-btn-sm ${wbTool === 'eraser' ? 'lms-btn-primary' : ''}`} onClick={() => setWbTool('eraser')}>
                  <FaEraser /> Eraser
                </button>
                <input type="color" value={wbColor} onChange={(e) => setWbColor(e.target.value)} title="Pen color" className="lc-color-picker" />
                <input type="range" min="1" max="12" value={wbSize} onChange={(e) => setWbSize(Number(e.target.value))} style={{ width: 90, accentColor: '#d4af37' }} />
                <button className="lms-btn lms-btn-sm" onClick={clearWhiteboard}><FaTrash /> Clear</button>
                <button className="lms-btn lms-btn-sm lms-btn-outline" onClick={downloadWhiteboard}><FaDownload /> Save PNG</button>
              </div>
              <canvas
                ref={canvasRef}
                width={1280}
                height={720}
                className="lc-wb-canvas"
                onMouseDown={startDraw}
                onMouseMove={draw}
                onMouseUp={stopDraw}
                onMouseLeave={stopDraw}
                onTouchStart={startDraw}
                onTouchMove={draw}
                onTouchEnd={stopDraw}
              />
            </div>
          ) : (
            <div className="lc-video-stage">
              {/* Hidden unmuted audio elements: remote host stream + optional local mic monitor */}
              <audio ref={remoteAudioRef} autoPlay playsInline />
              <audio ref={monitorAudioRef} autoPlay playsInline />

              {!isHost && remoteHasVideo ? (
                <div className="lc-screen-wrap">
                  <video ref={remoteVideoRef} autoPlay playsInline className="lc-screen-video" />
                  <div className="lc-screen-badge"><FaVideo /> Live Instructor Stream</div>
                </div>
              ) : screenOn ? (
                <div className="lc-screen-wrap">
                  <video ref={screenVideoRef} autoPlay playsInline className="lc-screen-video" />
                  <div className="lc-screen-badge"><FaDesktop /> Sharing Screen</div>
                  {camOn && (
                    <video ref={camVideoRef} autoPlay muted playsInline className="lc-pip-cam" />
                  )}
                </div>
              ) : camOn ? (
                <div className="lc-screen-wrap">
                  <video ref={camVideoRef} autoPlay muted playsInline className="lc-screen-video" />
                  <div className="lc-screen-badge">{myName} ({isHost ? 'Host' : 'Student'})</div>
                </div>
              ) : (
                <div className="lc-stage-placeholder">
                  <div className="lc-avatar-big">{myName.charAt(0).toUpperCase()}</div>
                  <h3>{myName}</h3>
                  <p>
                    {isHost
                      ? 'Turn on your Camera, Microphone, or Screen Share below to start teaching live.'
                      : 'Waiting for instructor video or screen share. Use Chat, Polls, Q&A & Raise Hand on the right.'}
                  </p>
                  {micOn && (
                    <div style={{ marginTop: 14 }}>
                      <div style={{ fontSize: '0.74rem', color: '#4ade80', marginBottom: 4 }}>
                        Microphone Level: {audioLevel}% {monitorOn ? '· Monitor ON' : ''}
                      </div>
                      <div className="lc-audio-meter" style={{ marginTop: 0 }}>
                        <div className="lc-audio-fill" style={{ width: `${audioLevel}%` }} />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Bottom Control Dock */}
          <div className="lc-dock">
            <button className={`lc-dock-btn ${micOn ? 'active' : ''}`} onClick={toggleMic}>
              {micOn ? <FaMicrophone /> : <FaMicrophoneSlash />}
              <span>{micOn ? `Mic (${audioLevel}%)` : 'Mic'}</span>
            </button>
            <button
              className={`lc-dock-btn ${monitorOn ? 'active' : ''}`}
              onClick={() => {
                if (!micOn) {
                  notify('Turn on Mic first to test audio.', 'info');
                  return;
                }
                setMonitorOn((v) => !v);
              }}
              title="Hear your own microphone (use headphones to avoid echo)"
            >
              <FaHeadphones />
              <span>{monitorOn ? 'Stop Test' : 'Test Mic'}</span>
            </button>
            <button className={`lc-dock-btn ${camOn ? 'active' : ''}`} onClick={toggleCamera}>
              {camOn ? <FaVideo /> : <FaVideoSlash />}
              <span>{camOn ? 'Stop Cam' : 'Camera'}</span>
            </button>
            <button className={`lc-dock-btn ${screenOn ? 'active' : ''}`} onClick={toggleScreenShare}>
              <FaDesktop />
              <span>{screenOn ? 'Stop Share' : 'Share Screen'}</span>
            </button>
            <button className={`lc-dock-btn ${handRaised ? 'hand-active' : ''}`} onClick={toggleHand}>
              <FaHandPaper />
              <span>{handRaised ? 'Lower Hand' : 'Raise Hand'}</span>
            </button>
            {isHost && (
              <button className={`lc-dock-btn ${recording ? 'rec-active' : ''}`} onClick={toggleRecording}>
                <FaRecordVinyl />
                <span>{recording ? 'Stop Rec' : 'Record'}</span>
              </button>
            )}
            <button className="lc-dock-btn" onClick={() => setStageMode(stageMode === 'whiteboard' ? 'video' : 'whiteboard')}>
              <FaChalkboard />
              <span>Board</span>
            </button>
            <button className="lc-dock-btn" onClick={() => document.documentElement.requestFullscreen?.()}>
              <FaExpand />
              <span>Full</span>
            </button>
            <button className="lc-dock-btn leave" onClick={leaveRoom}>
              <FaPhoneSlash />
              <span>Leave</span>
            </button>
          </div>
        </div>

        {/* Right Interactive Drawer */}
        <aside className="lc-side-col">
          <div className="lc-side-tabs">
            <button className={`lc-side-tab ${sideTab === 'chat' ? 'active' : ''}`} onClick={() => setSideTab('chat')} title="Chat">
              <FaComments /><span>{chatMessages.length || ''}</span>
            </button>
            <button className={`lc-side-tab ${sideTab === 'participants' ? 'active' : ''}`} onClick={() => setSideTab('participants')} title="Participants & Hands">
              <FaUsers /><span>{raisedHands.length || ''}</span>
            </button>
            <button className={`lc-side-tab ${sideTab === 'polls' ? 'active' : ''}`} onClick={() => setSideTab('polls')} title="Live MCQ Polls">
              <FaPoll /><span>{polls.length || ''}</span>
            </button>
            <button className={`lc-side-tab ${sideTab === 'qa' ? 'active' : ''}`} onClick={() => setSideTab('qa')} title="Q&A">
              <FaQuestionCircle /><span>{qaItems.length || ''}</span>
            </button>
            <button className={`lc-side-tab ${sideTab === 'feedback' ? 'active' : ''}`} onClick={() => setSideTab('feedback')} title="Feedback">
              <FaStar />
            </button>
            <button className={`lc-side-tab ${sideTab === 'notes' ? 'active' : ''}`} onClick={() => setSideTab('notes')} title="Notes">
              <FaStickyNote />
            </button>
          </div>

          <div className="lc-side-body">
            {/* CHAT */}
            {sideTab === 'chat' && (
              <div className="lc-chat-pane">
                <div className="lc-scroll-list">
                  {chatMessages.length === 0 ? (
                    <div className="lc-muted-msg">No messages yet. Say hello to the class!</div>
                  ) : (
                    chatMessages.map((m) => (
                      <div key={m.id} className={`lc-chat-bubble ${m.role === 'admin' ? 'host' : ''}`}>
                        <div className="lc-chat-meta">
                          <strong>{m.sender}</strong> {m.role === 'admin' && <span className="lms-badge gold">Host</span>}
                          <span>{m.time}</span>
                        </div>
                        <div>{m.text}</div>
                      </div>
                    ))
                  )}
                </div>
                <form onSubmit={sendChat} className="lc-inline-form">
                  <input className="lms-input" placeholder="Send message..." value={chatInput} onChange={(e) => setChatInput(e.target.value)} />
                  <button type="submit" className="lms-btn lms-btn-primary lms-btn-sm"><FaPaperPlane /></button>
                </form>
              </div>
            )}

            {/* PARTICIPANTS & RAISED HANDS */}
            {sideTab === 'participants' && (
              <div className="lc-scroll-list">
                <div className="lc-section-label">Active User</div>
                <div className="lc-list-card">
                  <strong>{myName}</strong>
                  <span className="lms-badge gold">{isHost ? 'Host' : 'Student'}</span>
                </div>
                <div className="lc-section-label" style={{ marginTop: 14 }}>
                  Raised Hands ({raisedHands.length})
                </div>
                {raisedHands.length === 0 ? (
                  <div className="lc-muted-msg">No hands raised right now.</div>
                ) : (
                  raisedHands.map((h) => (
                    <div key={h.userId} className="lc-list-card">
                      <span><FaHandPaper color="#ffca28" style={{ marginRight: 6 }} />{h.name}</span>
                      {isHost && (
                        <button
                          className="lms-btn lms-btn-sm"
                          onClick={() =>
                            updateLiveRoom(liveClass.id, (r) => ({
                              ...r,
                              raisedHands: (r.raisedHands || []).filter((item) => item.userId !== h.userId),
                            }))
                          }
                        >
                          Lower
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {/* LIVE MCQ POLLS */}
            {sideTab === 'polls' && (
              <div className="lc-scroll-list">
                {isHost && (
                  <form onSubmit={createPoll} className="lc-poll-form">
                    <div className="lc-section-label">Launch Live MCQ Poll</div>
                    <input className="lms-input" placeholder="Question..." value={pollQ} onChange={(e) => setPollQ(e.target.value)} />
                    {pollOpts.map((opt, idx) => (
                      <input
                        key={idx}
                        className="lms-input"
                        placeholder={`Option ${idx + 1}`}
                        value={opt}
                        onChange={(e) => {
                          const next = [...pollOpts];
                          next[idx] = e.target.value;
                          setPollOpts(next);
                        }}
                      />
                    ))}
                    <button type="submit" className="lms-btn lms-btn-primary lms-btn-sm">Launch Poll</button>
                  </form>
                )}

                {polls.length === 0 ? (
                  <div className="lc-muted-msg">No live polls launched yet.</div>
                ) : (
                  polls.map((p) => {
                    const totalVotes = p.options.reduce((s, o) => s + o.votes.length, 0);
                    return (
                      <div key={p.id} className="lc-poll-card">
                        <strong>{p.question}</strong>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
                          {p.options.map((opt) => {
                            const pct = totalVotes ? Math.round((opt.votes.length / totalVotes) * 100) : 0;
                            const voted = opt.votes.includes(myId);
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                className={`lc-poll-opt ${voted ? 'voted' : ''}`}
                                onClick={() => votePoll(p.id, opt.id)}
                              >
                                <div className="lc-poll-fill" style={{ width: `${pct}%` }} />
                                <span className="lc-poll-text">{opt.text}</span>
                                <span className="lc-poll-pct">{pct}% ({opt.votes.length})</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* Q&A */}
            {sideTab === 'qa' && (
              <div className="lc-chat-pane">
                <div className="lc-scroll-list">
                  {qaItems.length === 0 ? (
                    <div className="lc-muted-msg">No questions yet.</div>
                  ) : (
                    qaItems.map((q) => (
                      <div key={q.id} className="lc-chat-bubble">
                        <div className="lc-chat-meta">
                          <strong>{q.author}</strong>
                          <span>{q.time}</span>
                        </div>
                        <div>{q.text}</div>
                        <div style={{ marginTop: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span className={`lms-badge ${q.answered ? 'green' : 'amber'}`}>
                            {q.answered ? 'Answered' : 'Open'}
                          </span>
                          {isHost && (
                            <button className="lms-btn lms-btn-sm" onClick={() => toggleQaAnswered(q.id)}>
                              <FaCheck /> {q.answered ? 'Reopen' : 'Mark Answered'}
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <form onSubmit={submitQuestion} className="lc-inline-form">
                  <input className="lms-input" placeholder="Ask a question..." value={qaInput} onChange={(e) => setQaInput(e.target.value)} />
                  <button type="submit" className="lms-btn lms-btn-primary lms-btn-sm">Ask</button>
                </form>
              </div>
            )}

            {/* FEEDBACK */}
            {sideTab === 'feedback' && (
              <div className="lc-scroll-list">
                <form onSubmit={submitFeedback} className="lc-poll-form">
                  <div className="lc-section-label">Rate This Live Class</div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setFbRating(star)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.25rem', color: star <= fbRating ? '#ffca28' : 'rgba(255,255,255,0.2)' }}
                      >
                        <FaStar />
                      </button>
                    ))}
                  </div>
                  <textarea className="lms-textarea" style={{ minHeight: 70 }} placeholder="Share feedback..." value={fbComment} onChange={(e) => setFbComment(e.target.value)} />
                  <button type="submit" className="lms-btn lms-btn-primary lms-btn-sm">Submit Feedback</button>
                </form>
                <div className="lc-section-label" style={{ marginTop: 14 }}>
                  Session Feedback ({feedbacks.length})
                </div>
                {feedbacks.map((f) => (
                  <div key={f.id} className="lc-chat-bubble">
                    <div className="lc-chat-meta">
                      <strong>{f.student}</strong>
                      <span style={{ color: '#ffca28' }}>{'★'.repeat(f.rating)}</span>
                    </div>
                    <div>{f.comment || 'Rated session.'}</div>
                  </div>
                ))}
              </div>
            )}

            {/* NOTES */}
            {sideTab === 'notes' && (
              <div className="lc-chat-pane">
                <div className="lc-section-label">Shared Class Notes / Code</div>
                <textarea
                  className="lms-textarea"
                  style={{ flex: 1, fontFamily: 'var(--font-mono)', fontSize: '0.84rem' }}
                  placeholder="Write Verilog/Tcl snippets, commands, or summary notes..."
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                />
                <button className="lms-btn lms-btn-primary lms-btn-sm" onClick={saveNotes}>
                  Save Notes
                </button>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};

export default LiveClassroom;
