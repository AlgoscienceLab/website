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
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun3.l.google.com:19302' },
  ],
};

// Always mounts video/audio element & binds stream reliably via effect
const RemoteMediaTile = ({ peer, isSpotlight = false }) => {
  const videoRef = useRef(null);
  const audioRef = useRef(null);
  const stream = peer?.stream || null;
  const hasVideo = Boolean(stream && stream.getVideoTracks().some((t) => t.readyState === 'live' && t.enabled));
  const showVideo = hasVideo && (peer.camOn || peer.screenOn);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
      videoRef.current.play?.().catch(() => {});
    }
  }, [stream, showVideo]);

  useEffect(() => {
    if (audioRef.current && stream) {
      audioRef.current.srcObject = stream;
      audioRef.current.muted = false;
      audioRef.current.volume = 1;
      audioRef.current.play?.().catch(() => {});
    }
  }, [stream, peer.micOn]);

  return (
    <div className={`lc-tile ${isSpotlight ? 'spotlight' : ''} ${peer.role === 'admin' ? 'host-tile' : ''}`}>
      {/* Always-mounted unmuted audio playback for this participant */}
      <audio ref={audioRef} autoPlay playsInline />

      {showVideo ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="lc-tile-video"
          style={{ objectFit: peer.screenOn ? 'contain' : 'cover' }}
        />
      ) : (
        <div className="lc-tile-avatar-wrap">
          <div className="lc-tile-avatar">
            {(peer.name || 'U').charAt(0).toUpperCase()}
          </div>
          <div className="lc-tile-name-center">{peer.name || 'Participant'}</div>
        </div>
      )}

      <div className="lc-tile-label">
        <span>
          {peer.screenOn && <FaDesktop style={{ marginRight: 5, color: '#ffca28' }} />}
          {peer.micOn ? (
            <FaMicrophone style={{ marginRight: 5, color: '#4ade80' }} />
          ) : (
            <FaMicrophoneSlash style={{ marginRight: 5, color: '#f87171' }} />
          )}
          {peer.name}
          {peer.role === 'admin' ? ' (Host)' : ''}
        </span>
      </div>
    </div>
  );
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
  const myRole = currentUser?.role || 'student';
  // Unique per-tab session id so even testing with the same account in 2 tabs works!
  const tabKeyRef = useRef(`${currentUser?.id || 'guest'}_${Math.random().toString(36).slice(2, 7)}`);
  const myPeerId = tabKeyRef.current;
  const myUserId = currentUser?.id || myPeerId;

  // Local media refs (separate audio, camera, and screen streams)
  const localCamVideoRef = useRef(null);
  const localScreenVideoRef = useRef(null);
  const monitorAudioRef = useRef(null);

  const audioStreamRef = useRef(null);
  const camStreamRef = useRef(null);
  const screenStreamRef = useRef(null);

  // WebRTC & Realtime refs
  const peersRef = useRef({}); // peerId -> RTCPeerConnection
  const iceQueueRef = useRef({}); // peerId -> RTCIceCandidateInit[]
  const remoteStreamsRef = useRef({}); // peerId -> MediaStream
  const supaChannelRef = useRef(null);
  const localBcRef = useRef(null);

  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);

  const [camOn, setCamOn] = useState(false);
  const [micOn, setMicOn] = useState(false);
  const [monitorOn, setMonitorOn] = useState(false);
  const [screenOn, setScreenOn] = useState(false);
  const [recording, setRecording] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [stageMode, setStageMode] = useState('video'); // video | whiteboard
  const [sideTab, setSideTab] = useState('chat'); // chat | participants | polls | qa | feedback | notes
  const [elapsed, setElapsed] = useState(0);

  // Real-time Participants & Remote Streams state
  const [presenceList, setPresenceList] = useState([]); // [{ peerId, userId, name, role, micOn, camOn, screenOn }]
  const [streamVersion, setStreamVersion] = useState(0); // bump when any remote stream updates

  // Interaction inputs
  const [chatInput, setChatInput] = useState('');
  const [qaInput, setQaInput] = useState('');
  const [pollQ, setPollQ] = useState('');
  const [pollOpts, setPollOpts] = useState(['', '', '']);
  const [fbRating, setFbRating] = useState(5);
  const [fbComment, setFbComment] = useState('');
  const [notesDraft, setNotesDraft] = useState(liveClass?.classNotes || '');

  // Whiteboard state
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const lastPosRef = useRef({ x: 0, y: 0 });
  const [wbTool, setWbTool] = useState('pen');
  const [wbColor, setWbColor] = useState('#ffca28');
  const [wbSize, setWbSize] = useState(3);

  // Session timer
  useEffect(() => {
    const t = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (liveClass?.classNotes !== undefined) setNotesDraft(liveClass.classNotes);
  }, [liveClass?.classNotes]);

  // Attach local camera & screen previews whenever toggled
  useEffect(() => {
    if (localCamVideoRef.current && camStreamRef.current) {
      localCamVideoRef.current.srcObject = camStreamRef.current;
      localCamVideoRef.current.play?.().catch(() => {});
    }
  }, [camOn, stageMode, screenOn]);

  useEffect(() => {
    if (localScreenVideoRef.current && screenStreamRef.current) {
      localScreenVideoRef.current.srcObject = screenStreamRef.current;
      localScreenVideoRef.current.play?.().catch(() => {});
    }
  }, [screenOn, stageMode]);

  // Build combined local broadcast MediaStream (prefers screen video if sharing, else camera)
  const getOutboundStream = useCallback(() => {
    const tracks = [];
    const videoTrack =
      screenStreamRef.current?.getVideoTracks()?.[0] ||
      camStreamRef.current?.getVideoTracks()?.[0];
    const audioTrack = audioStreamRef.current?.getAudioTracks()?.[0];
    if (videoTrack) tracks.push(videoTrack);
    if (audioTrack) tracks.push(audioTrack);
    return new MediaStream(tracks);
  }, []);

  // Push our live media state to Supabase Presence
  const trackMyPresence = useCallback(
    async (overrides = {}) => {
      if (!supaChannelRef.current) return;
      try {
        await supaChannelRef.current.track({
          peerId: myPeerId,
          userId: myUserId,
          name: myName,
          role: myRole,
          micOn: overrides.micOn ?? micOn,
          camOn: overrides.camOn ?? camOn,
          screenOn: overrides.screenOn ?? screenOn,
          joinedAt: Date.now(),
        });
      } catch {
        // ignore track errors before subscribed
      }
    },
    [myPeerId, myUserId, myName, myRole, micOn, camOn, screenOn]
  );

  // Create or reuse a bidirectional RTCPeerConnection for a remote peer
  const ensurePeerConnection = useCallback(
    (remotePeerId) => {
      if (peersRef.current[remotePeerId]) return peersRef.current[remotePeerId];

      const pc = new RTCPeerConnection(ICE_SERVERS);
      peersRef.current[remotePeerId] = pc;
      iceQueueRef.current[remotePeerId] = iceQueueRef.current[remotePeerId] || [];

      // Attach any existing local tracks
      const outbound = getOutboundStream();
      outbound.getTracks().forEach((t) => pc.addTrack(t, outbound));

      pc.onicecandidate = (e) => {
        if (e.candidate && supaChannelRef.current) {
          supaChannelRef.current.send({
            type: 'broadcast',
            event: 'webrtc_signal',
            payload: { from: myPeerId, to: remotePeerId, type: 'ice', candidate: e.candidate },
          });
        }
      };

      pc.ontrack = (e) => {
        let remoteStream = remoteStreamsRef.current[remotePeerId];
        if (!remoteStream) {
          remoteStream = new MediaStream();
          remoteStreamsRef.current[remotePeerId] = remoteStream;
        }
        // Avoid duplicate tracks
        const exists = remoteStream.getTracks().some((t) => t.id === e.track.id);
        if (!exists) {
          remoteStream.addTrack(e.track);
        }
        setStreamVersion((v) => v + 1);
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
          delete peersRef.current[remotePeerId];
        }
      };

      return pc;
    },
    [getOutboundStream, myPeerId]
  );

  // Send offer to a specific remote peer (with current outbound tracks)
  const sendOfferToPeer = useCallback(
    async (remotePeerId) => {
      try {
        const pc = ensurePeerConnection(remotePeerId);
        // Replace senders cleanly to match latest outbound tracks
        const outbound = getOutboundStream();
        const senders = pc.getSenders();

        for (const kind of ['video', 'audio']) {
          const desiredTrack = outbound.getTracks().find((t) => t.kind === kind) || null;
          const existingSender = senders.find((s) => s.track?.kind === kind);
          if (existingSender) {
            await existingSender.replaceTrack(desiredTrack);
          } else if (desiredTrack) {
            pc.addTrack(desiredTrack, outbound);
          }
        }

        const offer = await pc.createOffer({
          offerToReceiveAudio: true,
          offerToReceiveVideo: true,
        });
        await pc.setLocalDescription(offer);
        supaChannelRef.current?.send({
          type: 'broadcast',
          event: 'webrtc_signal',
          payload: { from: myPeerId, to: remotePeerId, type: 'offer', sdp: offer },
        });
      } catch (err) {
        console.warn('WebRTC offer error:', err);
      }
    },
    [ensurePeerConnection, getOutboundStream, myPeerId]
  );

  // Renegotiate with ALL currently connected peers after toggling Mic/Cam/Screen
  const broadcastMediaUpdate = useCallback(
    async (overrides = {}) => {
      await trackMyPresence(overrides);
      const otherPeerIds = Object.keys(peersRef.current);
      // Also include any presence peers not yet connected
      presenceList.forEach((p) => {
        if (p.peerId !== myPeerId && !otherPeerIds.includes(p.peerId)) {
          otherPeerIds.push(p.peerId);
        }
      });
      await Promise.all(otherPeerIds.map((pid) => sendOfferToPeer(pid)));
    },
    [trackMyPresence, presenceList, myPeerId, sendOfferToPeer]
  );

  // Supabase Realtime Channel: Presence + Bidirectional WebRTC + Chat/Hands/Polls sync
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !roomId) return;

    const ch = supabase.channel(`live_room_${roomId}`, {
      config: {
        presence: { key: myPeerId },
        broadcast: { self: false },
      },
    });
    supaChannelRef.current = ch;

    const syncPresence = () => {
      const state = ch.presenceState();
      const flat = [];
      Object.values(state).forEach((entries) => {
        if (Array.isArray(entries) && entries.length > 0) {
          flat.push(entries[entries.length - 1]);
        }
      });
      // Deduplicate by peerId
      const uniqueMap = new Map();
      flat.forEach((p) => {
        if (p?.peerId) uniqueMap.set(p.peerId, p);
      });
      const list = Array.from(uniqueMap.values());
      setPresenceList(list);

      // Clean up disconnected peers
      const activeIds = new Set(list.map((p) => p.peerId));
      Object.keys(peersRef.current).forEach((pid) => {
        if (!activeIds.has(pid)) {
          peersRef.current[pid].close();
          delete peersRef.current[pid];
          delete remoteStreamsRef.current[pid];
          delete iceQueueRef.current[pid];
        }
      });
    };

    ch.on('presence', { event: 'sync' }, syncPresence);
    ch.on('presence', { event: 'join' }, ({ newPresences }) => {
      syncPresence();
      // Deterministic initiator avoids glare: initiate offer toward newcomers
      (newPresences || []).forEach((p) => {
        if (p?.peerId && p.peerId !== myPeerId) {
          sendOfferToPeer(p.peerId);
        }
      });
    });
    ch.on('presence', { event: 'leave' }, syncPresence);

    // Chat sync
    ch.on('broadcast', { event: 'room_chat' }, ({ payload }) => {
      if (!payload) return;
      updateLiveRoom(roomId, (room) => ({
        ...room,
        chatMessages: [...(room.chatMessages || []).filter((m) => m.id !== payload.id), payload],
      }));
    });

    // Raise hand sync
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

    // WebRTC Signaling (Bidirectional with ICE queue!)
    ch.on('broadcast', { event: 'webrtc_signal' }, async ({ payload }) => {
      if (!payload || payload.to !== myPeerId) return;
      const fromId = payload.from;

      try {
        const pc = ensurePeerConnection(fromId);

        if (payload.type === 'offer') {
          await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
          // Drain queued ICE candidates
          const queue = iceQueueRef.current[fromId] || [];
          while (queue.length > 0) {
            const c = queue.shift();
            await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
          }
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          ch.send({
            type: 'broadcast',
            event: 'webrtc_signal',
            payload: { from: myPeerId, to: fromId, type: 'answer', sdp: answer },
          });
        } else if (payload.type === 'answer') {
          if (pc.signalingState === 'have-local-offer') {
            await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
            const queue = iceQueueRef.current[fromId] || [];
            while (queue.length > 0) {
              const c = queue.shift();
              await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
            }
          }
        } else if (payload.type === 'ice' && payload.candidate) {
          if (pc.remoteDescription && pc.remoteDescription.type) {
            await pc.addIceCandidate(new RTCIceCandidate(payload.candidate)).catch(() => {});
          } else {
            iceQueueRef.current[fromId] = iceQueueRef.current[fromId] || [];
            iceQueueRef.current[fromId].push(payload.candidate);
          }
        }
      } catch (err) {
        console.warn('WebRTC signaling error:', err);
      }
    });

    ch.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await ch.track({
          peerId: myPeerId,
          userId: myUserId,
          name: myName,
          role: myRole,
          micOn: false,
          camOn: false,
          screenOn: false,
          joinedAt: Date.now(),
        });
      }
    });

    return () => {
      Object.values(peersRef.current).forEach((pc) => pc.close());
      peersRef.current = {};
      remoteStreamsRef.current = {};
      iceQueueRef.current = {};
      supabase.removeChannel(ch);
      supaChannelRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, myPeerId]);

  // Same-browser cross-tab BroadcastChannel fallback for chat/hands
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined' || !roomId) return;
    const bc = new BroadcastChannel(CHANNEL_NAME);
    localBcRef.current = bc;
    bc.onmessage = (event) => {
      const msg = event.data;
      if (!msg || msg.roomId !== roomId) return;
      if (msg.type === 'CHAT') {
        updateLiveRoom(roomId, (room) => ({
          ...room,
          chatMessages: [...(room.chatMessages || []).filter((m) => m.id !== msg.payload.id), msg.payload],
        }));
      }
    };
    return () => {
      bc.close();
      localBcRef.current = null;
    };
  }, [roomId, updateLiveRoom]);

  // Local mic monitor toggle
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

  // Live audio level meter
  useEffect(() => {
    if (!micOn || !audioStreamRef.current) {
      setAudioLevel(0);
      return;
    }
    const tracks = audioStreamRef.current.getAudioTracks();
    if (!tracks.length) return;
    let rafId;
    let ctx;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume?.();
      const src = ctx.createMediaStreamSource(audioStreamRef.current);
      const analyser = ctx.createAnalyser();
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
      // ignore
    }
    return () => {
      cancelAnimationFrame(rafId);
      ctx?.close?.();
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
      await broadcastMediaUpdate({ camOn: false });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      camStreamRef.current = stream;
      if (localCamVideoRef.current) localCamVideoRef.current.srcObject = stream;
      setCamOn(true);
      await broadcastMediaUpdate({ camOn: true });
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
      await broadcastMediaUpdate({ micOn: false });
      return;
    }
    try {
      if (audioStreamRef.current && audioStreamRef.current.getAudioTracks().length > 0) {
        audioStreamRef.current.getAudioTracks().forEach((t) => {
          t.enabled = true;
        });
      } else {
        const audioStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        audioStreamRef.current = audioStream;
      }
      setMicOn(true);
      await broadcastMediaUpdate({ micOn: true });
      notify('Microphone is LIVE!', 'success');
    } catch {
      notify('Microphone permission denied or no mic detected.', 'error');
    }
  };

  const toggleScreenShare = async () => {
    if (screenOn) {
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
      setScreenOn(false);
      await broadcastMediaUpdate({ screenOn: false });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      screenStreamRef.current = stream;
      if (localScreenVideoRef.current) localScreenVideoRef.current.srcObject = stream;
      stream.getVideoTracks()[0].onended = async () => {
        setScreenOn(false);
        screenStreamRef.current = null;
        await broadcastMediaUpdate({ screenOn: false });
      };
      setScreenOn(true);
      setStageMode('video');
      await broadcastMediaUpdate({ screenOn: true });
      notify('Screen sharing started for all participants!');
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
    const target = screenStreamRef.current || camStreamRef.current;
    if (!target) {
      notify('Turn on Camera or Screen Share first to record.', 'error');
      return;
    }
    try {
      recordedChunksRef.current = [];
      const mr = new MediaRecorder(target, { mimeType: 'video/webm' });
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
    } catch {
      notify('Recording is not supported in this browser.', 'error');
    }
  };

  // Whiteboard helpers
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
  const startDraw = (e) => { drawingRef.current = true; lastPosRef.current = getCanvasPoint(e); };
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
  const stopDraw = () => { drawingRef.current = false; };
  const clearWhiteboard = () => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0d111a';
    ctx.fillRect(0, 0, c.width, c.height);
  };
  const downloadWhiteboard = () => {
    if (!canvasRef.current) return;
    const a = document.createElement('a');
    a.href = canvasRef.current.toDataURL('image/png');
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
      role: myRole,
      text: chatInput.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    updateLiveRoom(liveClass.id, (room) => ({
      ...room,
      chatMessages: [...(room.chatMessages || []), msg],
    }));
    localBcRef.current?.postMessage({ roomId: liveClass.id, type: 'CHAT', payload: msg });
    supaChannelRef.current?.send({ type: 'broadcast', event: 'room_chat', payload: msg });
    setChatInput('');
  };

  const toggleHand = () => {
    if (!liveClass) return;
    const payload = { userId: myUserId, name: myName, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
    updateLiveRoom(liveClass.id, (room) => {
      const cur = room.raisedHands || [];
      const exists = cur.some((h) => h.userId === myUserId);
      return {
        ...room,
        raisedHands: exists ? cur.filter((h) => h.userId !== myUserId) : [...cur, payload],
      };
    });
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
    updateLiveRoom(liveClass.id, (room) => ({ ...room, polls: [poll, ...(room.polls || [])] }));
    setPollQ('');
    setPollOpts(['', '', '']);
    notify('Live MCQ poll launched!');
  };

  const votePoll = (pollId, optionId) => {
    updateLiveRoom(liveClass.id, (room) => ({
      ...room,
      polls: (room.polls || []).map((p) =>
        p.id !== pollId
          ? p
          : {
              ...p,
              options: p.options.map((opt) => {
                const withoutMe = opt.votes.filter((uid) => uid !== myUserId);
                return opt.id === optionId
                  ? { ...opt, votes: [...withoutMe, myUserId] }
                  : { ...opt, votes: withoutMe };
              }),
            }
      ),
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
    updateLiveRoom(liveClass.id, (room) => ({ ...room, qaItems: [item, ...(room.qaItems || [])] }));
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
    updateLiveRoom(liveClass.id, (room) => ({ ...room, feedbacks: [fb, ...(room.feedbacks || [])] }));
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

  // Merge self + all remote presence participants
  const remotePeers = presenceList
    .filter((p) => p.peerId !== myPeerId)
    .map((p) => ({ ...p, stream: remoteStreamsRef.current[p.peerId] || null }));

  const allParticipants = [
    { peerId: myPeerId, userId: myUserId, name: myName, role: myRole, micOn, camOn, screenOn, isSelf: true },
    ...remotePeers,
  ];

  // Spotlight any participant who is sharing their screen (or Host if no screen share)
  const screenSharerRemote = remotePeers.find((p) => p.screenOn);
  const raisedHands = liveClass.raisedHands || [];
  const handRaised = raisedHands.some((h) => h.userId === myUserId);
  const chatMessages = liveClass.chatMessages || [];
  const polls = liveClass.polls || [];
  const qaItems = liveClass.qaItems || [];
  const feedbacks = liveClass.feedbacks || [];

  // Force reference so React re-renders when streamVersion updates
  void streamVersion;

  return (
    <div className="lc-shell">
      <audio ref={monitorAudioRef} autoPlay playsInline />

      {/* Top Header */}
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
              {' · '}{allParticipants.length} in room · {formatDuration(elapsed)}
            </div>
          </div>
        </div>

        <div className="lc-header-right">
          <button className={`lms-btn lms-btn-sm ${stageMode === 'video' ? 'lms-btn-primary' : ''}`} onClick={() => setStageMode('video')}>
            <FaVideo /> Stage
          </button>
          <button className={`lms-btn lms-btn-sm ${stageMode === 'whiteboard' ? 'lms-btn-primary' : ''}`} onClick={() => setStageMode('whiteboard')}>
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

      {/* Main Grid */}
      <div className="lc-body">
        <div className="lc-stage-col">
          {stageMode === 'whiteboard' ? (
            <div className="lc-whiteboard-wrap">
              <div className="lc-wb-toolbar">
                <button className={`lms-btn lms-btn-sm ${wbTool === 'pen' ? 'lms-btn-primary' : ''}`} onClick={() => setWbTool('pen')}><FaPen /> Pen</button>
                <button className={`lms-btn lms-btn-sm ${wbTool === 'eraser' ? 'lms-btn-primary' : ''}`} onClick={() => setWbTool('eraser')}><FaEraser /> Eraser</button>
                <input type="color" value={wbColor} onChange={(e) => setWbColor(e.target.value)} className="lc-color-picker" />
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
            <div className="lc-stage-grid-container">
              {/* Spotlight shared screen (either local or remote!) */}
              {screenOn && (
                <div className="lc-tile spotlight local-screen">
                  <video ref={localScreenVideoRef} autoPlay muted playsInline className="lc-tile-video" style={{ objectFit: 'contain' }} />
                  <div className="lc-tile-label"><FaDesktop style={{ marginRight: 5, color: '#ffca28' }} /> You are sharing your screen</div>
                </div>
              )}
              {!screenOn && screenSharerRemote && (
                <RemoteMediaTile peer={screenSharerRemote} isSpotlight />
              )}

              {/* Responsive Zoom-style Participant Video Grid */}
              <div className={`lc-grid count-${Math.min(allParticipants.length, 4)}`}>
                {/* Self Tile */}
                <div className={`lc-tile ${isHost ? 'host-tile' : ''}`}>
                  {camOn ? (
                    <video ref={localCamVideoRef} autoPlay muted playsInline className="lc-tile-video" style={{ objectFit: 'cover', transform: 'scaleX(-1)' }} />
                  ) : (
                    <div className="lc-tile-avatar-wrap">
                      <div className="lc-tile-avatar">{myName.charAt(0).toUpperCase()}</div>
                      <div className="lc-tile-name-center">{myName} (You)</div>
                      {micOn && (
                        <div className="lc-audio-meter" style={{ width: 110, marginTop: 8 }}>
                          <div className="lc-audio-fill" style={{ width: `${audioLevel}%` }} />
                        </div>
                      )}
                    </div>
                  )}
                  <div className="lc-tile-label">
                    <span>
                      {micOn ? <FaMicrophone style={{ marginRight: 5, color: '#4ade80' }} /> : <FaMicrophoneSlash style={{ marginRight: 5, color: '#f87171' }} />}
                      {myName} (You){isHost ? ' · Host' : ''}
                    </span>
                  </div>
                </div>

                {/* Every Remote Participant Tile (live video/audio!) */}
                {remotePeers.map((peer) => (
                  <RemoteMediaTile key={peer.peerId} peer={peer} />
                ))}
              </div>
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
            <button className={`lc-side-tab ${sideTab === 'participants' ? 'active' : ''}`} onClick={() => setSideTab('participants')} title="Participants">
              <FaUsers /><span>{allParticipants.length}</span>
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

            {sideTab === 'participants' && (
              <div className="lc-scroll-list">
                <div className="lc-section-label">In This Room ({allParticipants.length})</div>
                {allParticipants.map((p) => (
                  <div key={p.peerId} className="lc-list-card">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <strong>{p.name}{p.isSelf ? ' (You)' : ''}</strong>
                      <div style={{ display: 'flex', gap: 8, fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        <span>{p.micOn ? 'Mic ON' : 'Muted'}</span>
                        <span>{p.camOn ? 'Cam ON' : 'Cam OFF'}</span>
                        {p.screenOn && <span style={{ color: '#ffca28' }}>Sharing Screen</span>}
                      </div>
                    </div>
                    <span className={`lms-badge ${p.role === 'admin' ? 'gold' : 'blue'}`}>
                      {p.role === 'admin' ? 'Host' : 'Student'}
                    </span>
                  </div>
                ))}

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
                            const voted = opt.votes.includes(myUserId);
                            return (
                              <button key={opt.id} type="button" className={`lc-poll-opt ${voted ? 'voted' : ''}`} onClick={() => votePoll(p.id, opt.id)}>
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

            {sideTab === 'qa' && (
              <div className="lc-chat-pane">
                <div className="lc-scroll-list">
                  {qaItems.length === 0 ? (
                    <div className="lc-muted-msg">No questions yet.</div>
                  ) : (
                    qaItems.map((q) => (
                      <div key={q.id} className="lc-chat-bubble">
                        <div className="lc-chat-meta"><strong>{q.author}</strong><span>{q.time}</span></div>
                        <div>{q.text}</div>
                        <div style={{ marginTop: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span className={`lms-badge ${q.answered ? 'green' : 'amber'}`}>{q.answered ? 'Answered' : 'Open'}</span>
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
                <div className="lc-section-label" style={{ marginTop: 14 }}>Session Feedback ({feedbacks.length})</div>
                {feedbacks.map((f) => (
                  <div key={f.id} className="lc-chat-bubble">
                    <div className="lc-chat-meta"><strong>{f.student}</strong><span style={{ color: '#ffca28' }}>{'★'.repeat(f.rating)}</span></div>
                    <div>{f.comment || 'Rated session.'}</div>
                  </div>
                ))}
              </div>
            )}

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
                <button className="lms-btn lms-btn-primary lms-btn-sm" onClick={saveNotes}>Save Notes</button>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};

export default LiveClassroom;
