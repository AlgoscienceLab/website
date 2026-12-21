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
  FaUserShield,
  FaLock,
  FaUnlock,
  FaVolumeUp,
  FaBan,
  FaThLarge,
  FaTh,
  FaThumbtack,
} from 'react-icons/fa';
import { useLMS } from '../context/LMSContext';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';

const CHANNEL_NAME = 'asl_live_classroom_sync_v2';
const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun3.l.google.com:19302' },
    {
      urls: 'stun:stun.relay.metered.ca:80',
    },
    {
      urls: 'turn:global.relay.metered.ca:80',
      username: 'e8dd65c92f5d1a5e1d8e8f9a',
      credential: 'n2j8e3f4g5h6',
    },
    {
      urls: 'turn:global.relay.metered.ca:443?transport=tcp',
      username: 'e8dd65c92f5d1a5e1d8e8f9a',
      credential: 'n2j8e3f4g5h6',
    },
  ],
  iceCandidatePoolSize: 4,
};

// Always mounts video & unmuted audio element and binds MediaStream reliably
// Pass suppressVideo=true for a duplicate compact tile when the same peer is already spotlighted!
const RemoteMediaTile = ({
  peer,
  isSpotlight = false,
  compact = false,
  suppressVideo = false,
  pinned = false,
  onClick,
  onAudioBlocked,
}) => {
  const videoRef = useRef(null);
  const audioRef = useRef(null);
  const stream = peer?.stream || null;
  const hasVideoTrack = Boolean(
    stream && stream.getVideoTracks().some((t) => t.readyState === 'live')
  );
  const showVideo = !suppressVideo && hasVideoTrack && (peer.camOn || peer.screenOn);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !stream || !showVideo) return;
    if (el.srcObject !== stream) {
      el.srcObject = stream;
    }
    el.muted = true;
    el.playsInline = true;
    const playNow = () => el.play?.().catch(() => {});
    playNow();
    el.onloadedmetadata = playNow;
  }, [stream, showVideo, peer.screenOn, peer.camOn]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el || !stream || suppressVideo) return;
    if (el.srcObject !== stream) {
      el.srcObject = stream;
    }
    el.muted = false;
    el.volume = 1;
    const p = el.play?.();
    if (p && typeof p.catch === 'function') {
      p.catch(() => onAudioBlocked?.());
    }
  }, [stream, peer.micOn, suppressVideo, onAudioBlocked]);

  return (
    <div
      onClick={onClick}
      title={onClick ? (pinned ? 'Click to unpin' : 'Click to view larger') : undefined}
      className={`lc-tile ${isSpotlight ? 'spotlight' : ''} ${compact ? 'compact' : ''} ${
        pinned ? 'pinned' : ''
      } ${onClick ? 'clickable' : ''} ${
        peer.role === 'admin' || peer.effectiveRole === 'cohost' ? 'host-tile' : ''
      }`}
    >
      {/* Mount unmuted audio only once per peer (never duplicated across spotlight & strip) */}
      {!suppressVideo && <audio ref={audioRef} autoPlay playsInline />}

      {showVideo ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          webkit-playsinline="true"
          muted
          className="lc-tile-video"
          style={{ objectFit: peer.screenOn || isSpotlight ? 'contain' : 'cover' }}
        />
      ) : (
        <div className="lc-tile-avatar-wrap">
          <div className={`lc-tile-avatar ${compact ? 'sm' : ''}`}>
            {(peer.name || 'U').charAt(0).toUpperCase()}
          </div>
          {!compact && (
            <div className="lc-tile-name-center">{peer.name || 'Participant'}</div>
          )}
          {suppressVideo && peer.screenOn && (
            <div style={{ fontSize: '0.68rem', color: '#ffca28', marginTop: 4 }}>
              Presenting
            </div>
          )}
        </div>
      )}

      <div className="lc-tile-label">
        <span>
          {pinned && <FaThumbtack style={{ marginRight: 5, color: '#ffca28' }} />}
          {peer.screenOn && <FaDesktop style={{ marginRight: 5, color: '#ffca28' }} />}
          {peer.micOn ? (
            <FaMicrophone style={{ marginRight: 5, color: '#4ade80' }} />
          ) : (
            <FaMicrophoneSlash style={{ marginRight: 5, color: '#f87171' }} />
          )}
          {peer.name}
          {peer.role === 'admin'
            ? ' (Host)'
            : peer.effectiveRole === 'cohost'
            ? ' (Co-Host)'
            : ''}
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
  const moduleObj =
    liveClass && course
      ? (course.modules || []).find((m) => m.id === liveClass.moduleId)
      : null;

  const isHost = currentUser?.role === 'admin';
  const myName = currentUser?.name || 'Guest';
  const myRole = currentUser?.role || 'student';
  const tabKeyRef = useRef(`${currentUser?.id || 'guest'}_${Math.random().toString(36).slice(2, 7)}`);
  const myPeerId = tabKeyRef.current;
  const myUserId = currentUser?.id || myPeerId;

  // Local media refs (pure native system audio — NO forced mono / distortion!)
  const localCamVideoRef = useRef(null);
  const localScreenVideoRef = useRef(null);
  const monitorAudioRef = useRef(null);
  const audioStreamRef = useRef(null);
  const camStreamRef = useRef(null);
  const screenStreamRef = useRef(null);

  // WebRTC & Realtime WebSocket refs
  const peersRef = useRef({});
  const iceQueueRef = useRef({});
  const remoteStreamsRef = useRef({});
  const supaChannelRef = useRef(null);
  const localBcRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);

  const [camOn, setCamOn] = useState(false);
  const [micOn, setMicOn] = useState(false);
  const [monitorOn, setMonitorOn] = useState(false);
  const [screenOn, setScreenOn] = useState(false);
  const [recording, setRecording] = useState(false);
  const [stageMode, setStageMode] = useState('video'); // video | whiteboard
  const [gridLayout, setGridLayout] = useState('auto'); // auto | 2 | 3
  const [pinnedPeerId, setPinnedPeerId] = useState(null); // click any user tile to focus large
  const [sideTab, setSideTab] = useState('participants');
  const [elapsed, setElapsed] = useState(() => Number(liveClass?.pausedAtElapsed) || 0);
  const [wsConnected, setWsConnected] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [nowTick, setNowTick] = useState(Date.now());
  const [showResumePrompt, setShowResumePrompt] = useState(() =>
    Boolean(isHost && liveClass?.pausedAtElapsed && liveClass.pausedAtElapsed > 0)
  );
  const [hostPaused, setHostPaused] = useState(false);

  // Permissions controlled by Host (stored in live room state & synced live!)
  const coHosts = liveClass?.coHosts || [];
  const screenAllowedIds = liveClass?.screenAllowedIds || [];
  const bannedUserIds = liveClass?.bannedUserIds || [];
  const isBanned = !isHost && bannedUserIds.includes(myUserId);
  const isCoHost = coHosts.includes(myUserId);
  const canShareScreen = isHost || isCoHost || screenAllowedIds.includes(myUserId);

  // Live Participants & Remote Streams
  const [presenceList, setPresenceList] = useState([]);
  const [streamVersion, setStreamVersion] = useState(0);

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

  // Timer (pauses automatically when Host leaves or resume prompt is open)
  useEffect(() => {
    const t = setInterval(() => {
      setNowTick(Date.now());
      if (!hostPaused && !showResumePrompt) {
        setElapsed((s) => s + 1);
      }
    }, 1000);
    return () => clearInterval(t);
  }, [hostPaused, showResumePrompt]);

  useEffect(() => {
    if (liveClass?.classNotes !== undefined) setNotesDraft(liveClass.classNotes);
  }, [liveClass?.classNotes]);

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

  const getOutboundStream = useCallback(() => {
    const tracks = [];
    const videoTrack =
      screenStreamRef.current?.getVideoTracks()?.[0] ||
      camStreamRef.current?.getVideoTracks()?.[0];
    // Pure native system input audio (Android, iPhone, Mac, Windows)
    const audioTrack = audioStreamRef.current?.getAudioTracks()?.[0];
    if (videoTrack) tracks.push(videoTrack);
    if (audioTrack) tracks.push(audioTrack);
    return new MediaStream(tracks);
  }, []);

  const trackMyPresence = useCallback(
    async (overrides = {}) => {
      if (!supaChannelRef.current) return;
      try {
        await supaChannelRef.current.track({
          peerId: myPeerId,
          userId: myUserId,
          name: myName,
          role: myRole,
          effectiveRole: isHost ? 'admin' : isCoHost ? 'cohost' : 'student',
          micOn: overrides.micOn ?? micOn,
          camOn: overrides.camOn ?? camOn,
          screenOn: overrides.screenOn ?? screenOn,
          joinedAt: Date.now(),
        });
      } catch {
        // ignore before subscribe
      }
    },
    [myPeerId, myUserId, myName, myRole, isHost, isCoHost, micOn, camOn, screenOn]
  );

  // Re-track presence whenever role promotion changes
  useEffect(() => {
    if (wsConnected) trackMyPresence();
  }, [isCoHost, wsConnected, trackMyPresence]);

  const ensurePeerConnection = useCallback(
    (remotePeerId) => {
      if (peersRef.current[remotePeerId]) return peersRef.current[remotePeerId];

      const pc = new RTCPeerConnection(ICE_SERVERS);
      peersRef.current[remotePeerId] = pc;
      iceQueueRef.current[remotePeerId] = iceQueueRef.current[remotePeerId] || [];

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

  const sendOfferToPeer = useCallback(
    async (remotePeerId) => {
      try {
        const pc = ensurePeerConnection(remotePeerId);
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

  const broadcastMediaUpdate = useCallback(
    async (overrides = {}) => {
      await trackMyPresence(overrides);
      const targets = new Set(Object.keys(peersRef.current));
      presenceList.forEach((p) => {
        if (p.peerId && p.peerId !== myPeerId) targets.add(p.peerId);
      });
      await Promise.all(Array.from(targets).map((pid) => sendOfferToPeer(pid)));
    },
    [trackMyPresence, presenceList, myPeerId, sendOfferToPeer]
  );

  // Force-mute helper (called when Host clicks Mute on a student)
  const applyForceMute = useCallback(() => {
    audioStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = false;
    });
    setMicOn(false);
    trackMyPresence({ micOn: false });
    notify('You were muted by the Host.', 'info');
  }, [trackMyPresence, notify]);

  // Supabase Realtime WebSocket Channel: Presence + WebRTC + Host Moderation Commands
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
      const map = new Map();
      Object.values(state).forEach((entries) => {
        if (Array.isArray(entries) && entries.length > 0) {
          const latest = entries[entries.length - 1];
          if (latest?.peerId) map.set(latest.peerId, latest);
        }
      });
      const list = Array.from(map.values()).sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
      setPresenceList(list);

      // Connect with any peer using deterministic ordering (avoids WebRTC glare!)
      list.forEach((p) => {
        if (p.peerId !== myPeerId && !peersRef.current[p.peerId] && myPeerId < p.peerId) {
          sendOfferToPeer(p.peerId);
        }
      });

      // Remove disconnected peers
      const activeIds = new Set(list.map((p) => p.peerId));
      Object.keys(peersRef.current).forEach((pid) => {
        if (!activeIds.has(pid)) {
          peersRef.current[pid].close();
          delete peersRef.current[pid];
          delete remoteStreamsRef.current[pid];
          delete iceQueueRef.current[pid];
        }
      });

      // Track whether a Host is currently inside the room (for Google Meet pause/resume)
      if (!isHost) {
        const hostOnline = list.some((p) => p.role === 'admin');
        setHostPaused(!hostOnline);
      }
    };

    ch.on('presence', { event: 'sync' }, syncPresence);
    ch.on('presence', { event: 'join' }, syncPresence);
    ch.on('presence', { event: 'leave' }, syncPresence);

    // Host moderation commands (Mute, Co-Host, Screen Permission, Pause/Resume, Ban)
    ch.on('broadcast', { event: 'host_command' }, ({ payload }) => {
      if (!payload) return;
      if (payload.command === 'ban_update') {
        updateLiveRoom(roomId, (room) => ({ ...room, bannedUserIds: payload.bannedUserIds || [] }));
        if (payload.targetUserId === myUserId) {
          audioStreamRef.current?.getTracks().forEach((t) => t.stop());
          camStreamRef.current?.getTracks().forEach((t) => t.stop());
          screenStreamRef.current?.getTracks().forEach((t) => t.stop());
          notify('You have been removed/banned from this live class by the Host.', 'error');
        }
      } else if (payload.command === 'host_left') {
        if (!isHost) {
          setHostPaused(true);
          notify('Instructor paused the class. Waiting for Host to rejoin...', 'info');
        }
      } else if (payload.command === 'host_resumed') {
        if (!isHost) {
          setHostPaused(false);
          if (typeof payload.elapsed === 'number') setElapsed(payload.elapsed);
          notify('Instructor is back! Class resumed.', 'success');
        }
      } else if (payload.command === 'mute' && payload.targetUserId === myUserId) {
        applyForceMute();
      } else if (payload.command === 'cohost_update') {
        updateLiveRoom(roomId, (room) => ({ ...room, coHosts: payload.coHosts || [] }));
      } else if (payload.command === 'screen_perm_update') {
        updateLiveRoom(roomId, (room) => ({ ...room, screenAllowedIds: payload.screenAllowedIds || [] }));
        if (payload.targetUserId === myUserId) {
          notify(
            payload.granted
              ? 'Host granted you Screen Share permission!'
              : 'Host revoked your Screen Share permission.',
            payload.granted ? 'success' : 'info'
          );
          if (!payload.granted && screenOn) {
            screenStreamRef.current?.getTracks().forEach((t) => t.stop());
            screenStreamRef.current = null;
            setScreenOn(false);
          }
        }
      }
    });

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

    ch.on('broadcast', { event: 'webrtc_signal' }, async ({ payload }) => {
      if (!payload || payload.to !== myPeerId) return;
      const fromId = payload.from;
      try {
        const pc = ensurePeerConnection(fromId);
        if (payload.type === 'offer') {
          await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
          const q = iceQueueRef.current[fromId] || [];
          while (q.length > 0) {
            await pc.addIceCandidate(new RTCIceCandidate(q.shift())).catch(() => {});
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
            const q = iceQueueRef.current[fromId] || [];
            while (q.length > 0) {
              await pc.addIceCandidate(new RTCIceCandidate(q.shift())).catch(() => {});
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
        console.warn('WebRTC signal error:', err);
      }
    });

    ch.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        setWsConnected(true);
        await ch.track({
          peerId: myPeerId,
          userId: myUserId,
          name: myName,
          role: myRole,
          effectiveRole: isHost ? 'admin' : 'student',
          micOn: false,
          camOn: false,
          screenOn: false,
          joinedAt: Date.now(),
        });
      } else {
        setWsConnected(false);
      }
    });

    return () => {
      setWsConnected(false);
      Object.values(peersRef.current).forEach((pc) => pc.close());
      peersRef.current = {};
      remoteStreamsRef.current = {};
      iceQueueRef.current = {};
      supabase.removeChannel(ch);
      supaChannelRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, myPeerId]);

  // Same-browser cross-tab fallback for chat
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

  // Local mic monitor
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

  useEffect(() => {
    return () => {
      audioStreamRef.current?.getTracks().forEach((t) => t.stop());
      camStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // Host Moderation Actions
  const hostMuteParticipant = (target) => {
    supaChannelRef.current?.send({
      type: 'broadcast',
      event: 'host_command',
      payload: { command: 'mute', targetUserId: target.userId },
    });
    notify(`Mute request sent to ${target.name}.`);
  };

  const hostToggleCoHost = (target) => {
    const next = coHosts.includes(target.userId)
      ? coHosts.filter((id) => id !== target.userId)
      : [...coHosts, target.userId];
    updateLiveRoom(liveClass.id, (r) => ({ ...r, coHosts: next }));
    supaChannelRef.current?.send({
      type: 'broadcast',
      event: 'host_command',
      payload: { command: 'cohost_update', coHosts: next },
    });
    notify(
      next.includes(target.userId)
        ? `${target.name} promoted to Co-Host!`
        : `${target.name} removed from Co-Host.`
    );
  };

  const hostToggleScreenPerm = (target) => {
    const granted = !screenAllowedIds.includes(target.userId);
    const next = granted
      ? [...screenAllowedIds, target.userId]
      : screenAllowedIds.filter((id) => id !== target.userId);
    updateLiveRoom(liveClass.id, (r) => ({ ...r, screenAllowedIds: next }));
    supaChannelRef.current?.send({
      type: 'broadcast',
      event: 'host_command',
      payload: {
        command: 'screen_perm_update',
        targetUserId: target.userId,
        granted,
        screenAllowedIds: next,
      },
    });
    notify(
      granted
        ? `Allowed ${target.name} to share screen.`
        : `Revoked screen share from ${target.name}.`
    );
  };

  const hostBanParticipant = (target) => {
    const next = Array.from(new Set([...bannedUserIds, target.userId]));
    updateLiveRoom(liveClass.id, (r) => ({ ...r, bannedUserIds: next }));
    supaChannelRef.current?.send({
      type: 'broadcast',
      event: 'host_command',
      payload: {
        command: 'ban_update',
        targetUserId: target.userId,
        bannedUserIds: next,
      },
    });
    // Close their peer connection immediately
    if (peersRef.current[target.peerId]) {
      peersRef.current[target.peerId].close();
      delete peersRef.current[target.peerId];
      delete remoteStreamsRef.current[target.peerId];
    }
    notify(`${target.name} has been banned from this live class.`, 'info');
  };

  const hostUnbanParticipant = (userId) => {
    const stuName =
      data.students.find((s) => s.id === userId)?.name || userId;
    const next = bannedUserIds.filter((id) => id !== userId);
    updateLiveRoom(liveClass.id, (r) => ({ ...r, bannedUserIds: next }));
    supaChannelRef.current?.send({
      type: 'broadcast',
      event: 'host_command',
      payload: {
        command: 'ban_update',
        targetUserId: userId,
        bannedUserIds: next,
      },
    });
    notify(`${stuName} has been unbanned and can rejoin now.`, 'success');
  };

  const unlockAllAudio = () => {
    document.querySelectorAll('audio, video').forEach((el) => {
      if (el.tagName === 'AUDIO') el.muted = false;
      el.play?.().catch(() => {});
    });
    setAudioBlocked(false);
    notify('Live audio & video unlocked!');
  };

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
      audioStreamRef.current?.getAudioTracks().forEach((t) => { t.enabled = false; });
      setMicOn(false);
      await broadcastMediaUpdate({ micOn: false });
      return;
    }
    try {
      if (audioStreamRef.current && audioStreamRef.current.getAudioTracks().length > 0) {
        audioStreamRef.current.getAudioTracks().forEach((t) => { t.enabled = true; });
      } else {
        // Pure native system input audio (Android, iPhone, Mac, Windows)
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
      notify('Microphone ON', 'success');
    } catch {
      notify('Microphone permission denied or no mic detected.', 'error');
    }
  };

  const toggleScreenShare = async () => {
    if (!canShareScreen) {
      notify('Only Host, Co-Host, or users with Screen Share permission can share.', 'error');
      return;
    }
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
    const target = screenStreamRef.current || camStreamRef.current;
    if (!target) {
      notify('Turn on Camera or Screen Share first to record.', 'error');
      return;
    }
    try {
      recordedChunksRef.current = [];
      const mr = new MediaRecorder(target, { mimeType: 'video/webm' });
      mr.ondataavailable = (e) => { if (e.data.size > 0) recordedChunksRef.current.push(e.data); };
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
    updateLiveRoom(liveClass.id, (room) => ({ ...room, chatMessages: [...(room.chatMessages || []), msg] }));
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
      return { ...room, raisedHands: exists ? cur.filter((h) => h.userId !== myUserId) : [...cur, payload] };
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
                return opt.id === optionId ? { ...opt, votes: [...withoutMe, myUserId] } : { ...opt, votes: withoutMe };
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
    if (isHost && liveClass) {
      // Save exact elapsed time & notify all students that Host paused the class!
      updateLiveRoom(liveClass.id, (r) => ({ ...r, pausedAtElapsed: elapsed }));
      supaChannelRef.current?.send({
        type: 'broadcast',
        event: 'host_command',
        payload: { command: 'host_left', elapsed },
      });
    }
    audioStreamRef.current?.getTracks().forEach((t) => t.stop());
    camStreamRef.current?.getTracks().forEach((t) => t.stop());
    screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    Object.values(peersRef.current).forEach((pc) => pc.close());
    navigate(isHost ? '/admin' : '/student');
  }, [isHost, liveClass, elapsed, updateLiveRoom, navigate]);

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

  // Block banned students immediately
  if (isBanned) {
    return (
      <div className="lc-shell" style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 14, padding: 24, textAlign: 'center' }}>
        <span className="lms-badge red" style={{ fontSize: '0.9rem', padding: '6px 16px' }}>
          BANNED FROM CLASS
        </span>
        <h2>{liveClass.title}</h2>
        <p style={{ color: 'var(--text-secondary)', maxWidth: 440 }}>
          You have been removed/banned from this live session by the instructor. Contact the admin if you believe this was a mistake.
        </p>
        <button className="lms-btn lms-btn-primary" onClick={() => navigate('/student')}>
          Back to Student Panel
        </button>
      </div>
    );
  }

  // Block students from entering Completed / Cancelled / Future Scheduled rooms directly via URL
  if (!isHost && (liveClass.status === 'completed' || liveClass.status === 'cancelled')) {
    return (
      <div className="lc-shell" style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 14, padding: 24, textAlign: 'center' }}>
        <span className={`lms-badge ${liveClass.status === 'completed' ? 'green' : 'red'}`} style={{ fontSize: '0.9rem', padding: '6px 16px' }}>
          {liveClass.status === 'completed' ? 'CLASS COMPLETED' : 'CLASS CANCELLED'}
        </span>
        <h2>{liveClass.title}</h2>
        <p style={{ color: 'var(--text-secondary)', maxWidth: 460 }}>
          {liveClass.status === 'completed'
            ? 'This live class has already ended. You can no longer join the live room.'
            : 'This live class has been cancelled by the instructor.'}
        </p>
        {liveClass.status === 'completed' && liveClass.recordingUrl && (
          <a
            href={liveClass.recordingUrl}
            target="_blank"
            rel="noreferrer"
            className="lms-btn lms-btn-outline"
          >
            Watch Class Recording
          </a>
        )}
        <button className="lms-btn lms-btn-primary" onClick={() => navigate('/student')}>
          Back to Student Panel
        </button>
      </div>
    );
  }

  if (!isHost && liveClass.status === 'scheduled' && liveClass.date) {
    const startTs = new Date(`${liveClass.date}T${liveClass.time || '00:00'}`).getTime();
    const diffMs = startTs - nowTick;
    if (!isNaN(startTs) && diffMs > 0) {
      const totalSec = Math.floor(diffMs / 1000);
      const days = Math.floor(totalSec / 86400);
      const hrs = Math.floor((totalSec % 86400) / 3600);
      const mins = Math.floor((totalSec % 3600) / 60);
      const secs = totalSec % 60;
      return (
        <div className="lc-shell" style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 18, padding: 24, textAlign: 'center' }}>
          <span className="lms-badge gold" style={{ fontSize: '0.88rem', padding: '6px 16px' }}>
            SCHEDULED · STARTS SOON
          </span>
          <h2>{liveClass.title}</h2>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
            {[
              { label: 'DAYS', val: String(days).padStart(2, '0') },
              { label: 'HOURS', val: String(hrs).padStart(2, '0') },
              { label: 'MIN', val: String(mins).padStart(2, '0') },
              { label: 'SEC', val: String(secs).padStart(2, '0') },
            ].map((b) => (
              <div key={b.label} style={{ minWidth: 74, padding: '14px 16px', borderRadius: 12, background: 'rgba(212,175,55,0.12)', border: '1px solid rgba(212,175,55,0.4)' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.65rem', fontWeight: 700, color: '#ffe082' }}>{b.val}</div>
                <div style={{ fontSize: '0.66rem', letterSpacing: '0.12em', color: 'var(--text-muted)' }}>{b.label}</div>
              </div>
            ))}
          </div>
          <p style={{ color: 'var(--text-secondary)' }}>
            Scheduled for <strong>{liveClass.date}</strong> at <strong>{liveClass.time || 'TBA'}</strong>. This room unlocks automatically at zero.
          </p>
          <button className="lms-btn lms-btn-primary" onClick={() => navigate('/student')}>
            Back to Student Panel
          </button>
        </div>
      );
    }
  }

  const remotePeers = presenceList
    .filter((p) => p.peerId !== myPeerId)
    .map((p) => ({
      ...p,
      effectiveRole: p.role === 'admin' ? 'admin' : coHosts.includes(p.userId) ? 'cohost' : 'student',
      stream: remoteStreamsRef.current[p.peerId] || null,
    }));

  const allParticipants = [
    {
      peerId: myPeerId,
      userId: myUserId,
      name: myName,
      role: myRole,
      effectiveRole: isHost ? 'admin' : isCoHost ? 'cohost' : 'student',
      micOn,
      camOn,
      screenOn,
      isSelf: true,
    },
    ...remotePeers,
  ];

  const screenSharerRemote = remotePeers.find((p) => p.screenOn);
  const pinnedRemote = pinnedPeerId ? remotePeers.find((p) => p.peerId === pinnedPeerId) : null;
  const activeSpotlightPeer = screenSharerRemote || pinnedRemote || null;
  const hasSpotlight = Boolean(screenOn || activeSpotlightPeer);
  const spotlightIsSelf = !screenOn && pinnedPeerId === myPeerId;
  const effectiveGridClass =
    gridLayout === '3'
      ? 'lc-grid cols-3'
      : gridLayout === '2'
      ? 'lc-grid cols-2'
      : `lc-grid count-${Math.min(allParticipants.length, 4)}`;

  const raisedHands = liveClass.raisedHands || [];
  const handRaised = raisedHands.some((h) => h.userId === myUserId);
  const chatMessages = liveClass.chatMessages || [];
  const polls = liveClass.polls || [];
  const qaItems = liveClass.qaItems || [];
  const feedbacks = liveClass.feedbacks || [];

  void streamVersion;

  return (
    <div className="lc-shell">
      <audio ref={monitorAudioRef} autoPlay playsInline />

      {/* Host Resume / Restart Prompt (when Host rejoins a paused class) */}
      {isHost && showResumePrompt && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 2500, background: 'rgba(5,7,9,0.88)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div className="lms-panel" style={{ maxWidth: 460, textAlign: 'center', borderColor: 'rgba(212,175,55,0.45)' }}>
            <h3 style={{ marginBottom: 8 }}>Resume Previous Live Session?</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 18 }}>
              This class was paused at <strong style={{ color: '#ffe082', fontFamily: 'var(--font-mono)' }}>{formatDuration(elapsed)}</strong>. Would you like to continue from where you left off or restart from 00:00?
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                className="lms-btn lms-btn-primary"
                onClick={() => {
                  setShowResumePrompt(false);
                  supaChannelRef.current?.send({
                    type: 'broadcast',
                    event: 'host_command',
                    payload: { command: 'host_resumed', elapsed },
                  });
                }}
              >
                Resume from {formatDuration(elapsed)}
              </button>
              <button
                className="lms-btn lms-btn-outline"
                onClick={() => {
                  setElapsed(0);
                  updateLiveRoom(liveClass.id, (r) => ({ ...r, pausedAtElapsed: 0 }));
                  setShowResumePrompt(false);
                  supaChannelRef.current?.send({
                    type: 'broadcast',
                    event: 'host_command',
                    payload: { command: 'host_resumed', elapsed: 0 },
                  });
                }}
              >
                Restart from 00:00
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Student Waiting Overlay when Host temporarily leaves */}
      {!isHost && hostPaused && (
        <div style={{ position: 'fixed', inset: 58, zIndex: 1400, background: 'rgba(7,9,14,0.92)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 14, padding: 24, textAlign: 'center' }}>
          <span className="lms-badge amber" style={{ fontSize: '0.86rem', padding: '6px 14px' }}>CLASS PAUSED</span>
          <h2>Waiting for Instructor to Rejoin</h2>
          <p style={{ color: 'var(--text-secondary)', maxWidth: 420 }}>
            The host temporarily left the classroom. The session will automatically resume right where it left off once the instructor returns.
          </p>
          <button className="lms-btn lms-btn-outline" onClick={leaveRoom}>Leave Room</button>
        </div>
      )}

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
              {' · '}
              <span style={{ color: wsConnected ? '#4ade80' : '#fbbf24' }}>
                {wsConnected ? '● Connected' : '○ Connecting...'}
              </span>
              {' · '}{allParticipants.length} participant(s) · {formatDuration(elapsed)}
            </div>
          </div>
        </div>

        <div className="lc-header-right">
          {audioBlocked && (
            <button className="lms-btn lms-btn-sm lms-btn-success" onClick={unlockAllAudio}>
              <FaVolumeUp /> Enable Audio
            </button>
          )}
          <button className={`lms-btn lms-btn-sm ${stageMode === 'video' ? 'lms-btn-primary' : ''}`} onClick={() => setStageMode('video')}>
            <FaVideo /> <span className="hide-xs">Stage</span>
          </button>
          <button
            className={`lms-btn lms-btn-sm ${gridLayout === '2' ? 'lms-btn-primary' : ''}`}
            onClick={() => { setStageMode('video'); setGridLayout(gridLayout === '2' ? 'auto' : '2'); }}
            title="2-Column Grid"
          >
            <FaThLarge />
          </button>
          <button
            className={`lms-btn lms-btn-sm ${gridLayout === '3' ? 'lms-btn-primary' : ''}`}
            onClick={() => { setStageMode('video'); setGridLayout(gridLayout === '3' ? 'auto' : '3'); }}
            title="3-Column Grid"
          >
            <FaTh />
          </button>
          <button className={`lms-btn lms-btn-sm ${stageMode === 'whiteboard' ? 'lms-btn-primary' : ''}`} onClick={() => setStageMode('whiteboard')}>
            <FaChalkboard /> <span className="hide-xs">Board</span>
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

      {/* Main Google Meet-Style Grid */}
      <div className={`lc-body ${mobileDrawerOpen ? 'drawer-open' : ''}`}>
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
            <div className={`lc-stage-grid-container ${hasSpotlight ? 'has-spotlight' : ''}`}>
              {/* Spotlight shared screen OR pinned participant — ALWAYS single exclusive video element! */}
              {screenOn && (
                <div className="lc-tile spotlight local-screen">
                  <video ref={localScreenVideoRef} autoPlay muted playsInline className="lc-tile-video" style={{ objectFit: 'contain' }} />
                  <div className="lc-tile-label"><FaDesktop style={{ marginRight: 5, color: '#ffca28' }} /> You are sharing your screen</div>
                </div>
              )}
              {!screenOn && activeSpotlightPeer && (
                <RemoteMediaTile
                  peer={activeSpotlightPeer}
                  isSpotlight
                  pinned={pinnedPeerId === activeSpotlightPeer.peerId}
                  onClick={pinnedPeerId === activeSpotlightPeer.peerId ? () => setPinnedPeerId(null) : undefined}
                  onAudioBlocked={() => setAudioBlocked(true)}
                />
              )}

              {/* Filmstrip when screen sharing / pinned OR responsive 2/3-column grid otherwise */}
              <div className={hasSpotlight ? 'lc-filmstrip' : effectiveGridClass}>
                {/* Self Tile (clickable to pin!) */}
                <div
                  onClick={() => setPinnedPeerId(pinnedPeerId === myPeerId ? null : myPeerId)}
                  className={`lc-tile ${hasSpotlight ? 'compact' : ''} ${spotlightIsSelf ? 'pinned' : ''} clickable ${isHost || isCoHost ? 'host-tile' : ''}`}
                >
                  {camOn && !spotlightIsSelf ? (
                    <video ref={localCamVideoRef} autoPlay muted playsInline webkit-playsinline="true" className="lc-tile-video" style={{ objectFit: 'cover', transform: 'scaleX(-1)' }} />
                  ) : (
                    <div className="lc-tile-avatar-wrap">
                      <div className={`lc-tile-avatar ${hasSpotlight ? 'sm' : ''}`}>{myName.charAt(0).toUpperCase()}</div>
                      {!hasSpotlight && (
                        <div className="lc-tile-name-center">{myName} (You)</div>
                      )}
                    </div>
                  )}
                  <div className="lc-tile-label">
                    <span>
                      {micOn ? <FaMicrophone style={{ marginRight: 5, color: '#4ade80' }} /> : <FaMicrophoneSlash style={{ marginRight: 5, color: '#f87171' }} />}
                      {myName} (You){isHost ? ' · Host' : isCoHost ? ' · Co-Host' : ''}
                    </span>
                  </div>
                </div>

                {/* All Remote Participant Tiles — suppressVideo if already shown in spotlight so Mobile never gets black duplicate video! */}
                {remotePeers.map((peer) => {
                  const isInSpotlight = !screenOn && activeSpotlightPeer?.peerId === peer.peerId;
                  return (
                    <RemoteMediaTile
                      key={peer.peerId}
                      peer={peer}
                      compact={hasSpotlight}
                      suppressVideo={isInSpotlight}
                      pinned={pinnedPeerId === peer.peerId}
                      onClick={() => setPinnedPeerId(pinnedPeerId === peer.peerId ? null : peer.peerId)}
                      onAudioBlocked={() => setAudioBlocked(true)}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {/* Bottom Google Meet Control Dock */}
          <div className="lc-dock">
            <button className={`lc-dock-btn ${micOn ? 'active' : ''}`} onClick={toggleMic}>
              {micOn ? <FaMicrophone /> : <FaMicrophoneSlash />}
              <span>{micOn ? 'Mic ON' : 'Mic'}</span>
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
            <button
              className={`lc-dock-btn ${screenOn ? 'active' : ''} ${!canShareScreen ? 'locked' : ''}`}
              onClick={toggleScreenShare}
              title={canShareScreen ? 'Share your screen' : 'Locked — Ask Host for Screen Share permission'}
            >
              {canShareScreen ? <FaDesktop /> : <FaLock />}
              <span>{screenOn ? 'Stop Share' : canShareScreen ? 'Share Screen' : 'Locked'}</span>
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
            <button
              className={`lc-dock-btn lc-mobile-drawer-btn ${mobileDrawerOpen ? 'active' : ''}`}
              onClick={() => setMobileDrawerOpen((v) => !v)}
            >
              <FaUsers />
              <span>{mobileDrawerOpen ? 'Hide' : `Panel (${allParticipants.length})`}</span>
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

        {/* Right Interactive Drawer (collapsible slide-up on mobile) */}
        <aside className={`lc-side-col ${mobileDrawerOpen ? 'mobile-open' : ''}`}>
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

            {/* Numbered Participants List (1, 2, 3, 4...) with Host Controls */}
            {sideTab === 'participants' && (
              <div className="lc-scroll-list">
                <div className="lc-section-label">Participants ({allParticipants.length})</div>
                {allParticipants.map((p, index) => {
                  const hasScreenPerm =
                    p.role === 'admin' ||
                    coHosts.includes(p.userId) ||
                    screenAllowedIds.includes(p.userId);
                  return (
                    <div key={p.peerId} className="lc-list-card" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span className="lc-serial-num">{index + 1}</span>
                          <div>
                            <strong style={{ fontSize: '0.88rem' }}>{p.name}{p.isSelf ? ' (You)' : ''}</strong>
                            <div style={{ display: 'flex', gap: 8, fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                              <span style={{ color: p.micOn ? '#4ade80' : '#f87171' }}>{p.micOn ? 'Mic ON' : 'Muted'}</span>
                              <span>{p.camOn ? 'Cam ON' : 'Cam OFF'}</span>
                              {p.screenOn && <span style={{ color: '#ffca28' }}>Sharing</span>}
                            </div>
                          </div>
                        </div>
                        <span className={`lms-badge ${p.role === 'admin' ? 'gold' : p.effectiveRole === 'cohost' ? 'green' : 'blue'}`}>
                          {p.role === 'admin' ? 'Host' : p.effectiveRole === 'cohost' ? 'Co-Host' : 'Student'}
                        </span>
                      </div>

                      {/* Host Moderation Controls */}
                      {isHost && !p.isSelf && p.role !== 'admin' && (
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', paddingTop: 6, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                          <button
                            className="lms-btn lms-btn-sm"
                            onClick={() => hostMuteParticipant(p)}
                            title="Mute this participant"
                          >
                            <FaMicrophoneSlash /> Mute
                          </button>
                          <button
                            className={`lms-btn lms-btn-sm ${coHosts.includes(p.userId) ? 'lms-btn-success' : ''}`}
                            onClick={() => hostToggleCoHost(p)}
                            title="Promote or remove Co-Host"
                          >
                            <FaUserShield /> {coHosts.includes(p.userId) ? 'Co-Host ✓' : 'Make Co-Host'}
                          </button>
                          <button
                            className={`lms-btn lms-btn-sm ${hasScreenPerm ? 'lms-btn-outline' : ''}`}
                            onClick={() => hostToggleScreenPerm(p)}
                            title="Allow or revoke Screen Share permission"
                          >
                            {hasScreenPerm ? <><FaUnlock /> Screen OK</> : <><FaLock /> Allow Screen</>}
                          </button>
                          <button
                            className="lms-btn lms-btn-sm lms-btn-danger"
                            onClick={() => hostBanParticipant(p)}
                            title="Ban this user from the live class"
                          >
                            <FaBan /> Ban
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}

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

                {isHost && bannedUserIds.length > 0 && (
                  <>
                    <div className="lc-section-label" style={{ marginTop: 14, color: '#f87171' }}>
                      Banned Users ({bannedUserIds.length})
                    </div>
                    {bannedUserIds.map((uid) => {
                      const stu = data.students.find((s) => s.id === uid);
                      return (
                        <div key={uid} className="lc-list-card" style={{ borderColor: 'rgba(239,68,68,0.3)' }}>
                          <span style={{ fontSize: '0.86rem' }}>
                            <FaBan color="#f87171" style={{ marginRight: 6 }} />
                            {stu?.name || uid}
                          </span>
                          <button
                            className="lms-btn lms-btn-sm lms-btn-success"
                            onClick={() => hostUnbanParticipant(uid)}
                            title="Allow this user to rejoin the live class"
                          >
                            <FaCheck /> Unban
                          </button>
                        </div>
                      );
                    })}
                  </>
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
