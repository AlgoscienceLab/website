import React, { useEffect, useRef, useState } from 'react';
import {
  FaPlay,
  FaPause,
  FaVolumeUp,
  FaVolumeMute,
  FaExpand,
  FaCompress,
  FaCog,
  FaUndo,
  FaRedo,
  FaExternalLinkAlt,
} from 'react-icons/fa';

// Extract YouTube video ID from any URL format (watch, youtu.be, embed, shorts, live)
export const extractYouTubeId = (url = '') => {
  if (!url) return null;
  const trimmed = url.trim();
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/|youtube\.com\/live\/)([a-zA-Z0-9_-]{11})/,
    /^([a-zA-Z0-9_-]{11})$/,
  ];
  for (const re of patterns) {
    const match = trimmed.match(re);
    if (match && match[1]) return match[1];
  }
  return null;
};

const QUALITY_LABELS = {
  highres: '4K / Max',
  hd2160: '2160p (4K)',
  hd1440: '1440p (2K)',
  hd1080: '1080p HD',
  hd720: '720p HD',
  large: '480p',
  medium: '360p',
  small: '240p',
  tiny: '144p',
  default: 'Auto',
};

const formatTime = (sec = 0) => {
  const s = Math.max(0, Math.floor(sec));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (hrs > 0) return `${hrs}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  return `${mins}:${String(rem).padStart(2, '0')}`;
};

// Load YouTube IFrame API once globally
let ytApiPromise = null;
const loadYouTubeAPI = () => {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;
  ytApiPromise = new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prev === 'function') prev();
      resolve(window.YT);
    };
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.async = true;
    document.body.appendChild(tag);
  });
  return ytApiPromise;
};

const SecureVideoPlayer = ({ url, title = 'Course Video' }) => {
  const ytId = extractYouTubeId(url);
  const isDirectVideo = /\.(mp4|webm|ogg)(\?|$)/i.test(url || '');
  const isVimeo = (url || '').includes('vimeo.com');

  const containerRef = useRef(null);
  const mountRef = useRef(null);
  const playerRef = useRef(null);
  const timerRef = useRef(null);

  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(85);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [quality, setQuality] = useState('default');
  const [qualities, setQualities] = useState(['default']);
  const [showSettings, setShowSettings] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const hideTimerRef = useRef(null);

  // Initialize YouTube IFrame API Player
  useEffect(() => {
    if (!ytId) return;
    let destroyed = false;
    setReady(false);
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setShowSettings(false);

    loadYouTubeAPI().then((YT) => {
      if (destroyed || !mountRef.current) return;

      // Clear previous mount
      mountRef.current.innerHTML = '';
      const targetEl = document.createElement('div');
      mountRef.current.appendChild(targetEl);

      playerRef.current = new YT.Player(targetEl, {
        videoId: ytId,
        width: '100%',
        height: '100%',
        playerVars: {
          controls: 0,
          modestbranding: 1,
          rel: 0,
          iv_load_policy: 3,
          disablekb: 1,
          fs: 0,
          playsinline: 1,
          cc_load_policy: 0,
          origin: window.location.origin,
        },
        events: {
          onReady: (e) => {
            if (destroyed) return;
            setReady(true);
            setDuration(e.target.getDuration() || 0);
            e.target.setVolume(volume);
            const avail = e.target.getAvailableQualityLevels?.() || [];
            setQualities(avail.length ? ['default', ...avail] : ['default']);
          },
          onStateChange: (e) => {
            if (destroyed) return;
            if (e.data === YT.PlayerState.PLAYING) {
              setPlaying(true);
              setDuration(e.target.getDuration() || 0);
              const avail = e.target.getAvailableQualityLevels?.() || [];
              if (avail.length) setQualities(['default', ...avail]);
            } else if (e.data === YT.PlayerState.PAUSED || e.data === YT.PlayerState.ENDED) {
              setPlaying(false);
              setControlsVisible(true);
            }
          },
        },
      });
    });

    return () => {
      destroyed = true;
      clearInterval(timerRef.current);
      if (playerRef.current?.destroy) {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore cleanup errors
        }
      }
      playerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ytId]);

  // Progress polling
  useEffect(() => {
    clearInterval(timerRef.current);
    if (!playing || !playerRef.current) return;
    timerRef.current = setInterval(() => {
      try {
        const cur = playerRef.current.getCurrentTime?.() || 0;
        const dur = playerRef.current.getDuration?.() || 0;
        setCurrentTime(cur);
        if (dur) setDuration(dur);
      } catch {
        // ignore
      }
    }, 300);
    return () => clearInterval(timerRef.current);
  }, [playing]);

  // Fullscreen listener
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const revealControls = () => {
    setControlsVisible(true);
    clearTimeout(hideTimerRef.current);
    if (playing && !showSettings) {
      hideTimerRef.current = setTimeout(() => setControlsVisible(false), 2600);
    }
  };

  const togglePlay = () => {
    if (!playerRef.current || !ready) return;
    if (playing) {
      playerRef.current.pauseVideo();
    } else {
      playerRef.current.playVideo();
    }
    revealControls();
  };

  const seekBy = (delta) => {
    if (!playerRef.current || !ready) return;
    const next = Math.min(Math.max(0, currentTime + delta), duration || 0);
    playerRef.current.seekTo(next, true);
    setCurrentTime(next);
    revealControls();
  };

  const handleSeek = (e) => {
    if (!playerRef.current || !ready) return;
    const val = Number(e.target.value);
    playerRef.current.seekTo(val, true);
    setCurrentTime(val);
  };

  const toggleMute = () => {
    if (!playerRef.current || !ready) return;
    if (muted) {
      playerRef.current.unMute();
      playerRef.current.setVolume(volume || 80);
      setMuted(false);
    } else {
      playerRef.current.mute();
      setMuted(true);
    }
  };

  const handleVolume = (e) => {
    const val = Number(e.target.value);
    setVolume(val);
    if (!playerRef.current || !ready) return;
    playerRef.current.setVolume(val);
    if (val === 0) {
      playerRef.current.mute();
      setMuted(true);
    } else if (muted) {
      playerRef.current.unMute();
      setMuted(false);
    }
  };

  const changeSpeed = (rate) => {
    setSpeed(rate);
    if (playerRef.current?.setPlaybackRate) {
      playerRef.current.setPlaybackRate(rate);
    }
  };

  const changeQuality = (q) => {
    setQuality(q);
    if (playerRef.current?.setPlaybackQuality) {
      playerRef.current.setPlaybackQuality(q);
    }
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  };

  if (!url) {
    return (
      <div className="svp-empty">
        No video URL attached to this lesson.
      </div>
    );
  }

  // Direct MP4/WebM fallback
  if (isDirectVideo) {
    return (
      <div className="svp-container" onContextMenu={(e) => e.preventDefault()}>
        <video
          src={url}
          controls
          controlsList="nodownload"
          style={{ width: '100%', height: '100%', background: '#000' }}
        />
      </div>
    );
  }

  // Vimeo fallback
  if (isVimeo) {
    return (
      <div className="svp-container" onContextMenu={(e) => e.preventDefault()}>
        <iframe
          src={url}
          title={title}
          allow="autoplay; fullscreen; picture-in-picture"
          allowFullScreen
          style={{ width: '100%', height: '100%', border: 'none' }}
        />
      </div>
    );
  }

  // Non-YouTube external link
  if (!ytId) {
    return (
      <div className="svp-empty" style={{ flexDirection: 'column', gap: 12 }}>
        <p style={{ color: 'var(--text-secondary)' }}>{title}</p>
        <a href={url} target="_blank" rel="noreferrer" className="lms-btn lms-btn-primary lms-btn-sm">
          <FaExternalLinkAlt /> Open Lesson Material
        </a>
      </div>
    );
  }

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      ref={containerRef}
      className={`svp-container ${isFullscreen ? 'is-fullscreen' : ''}`}
      onContextMenu={(e) => e.preventDefault()}
      onMouseMove={revealControls}
      onMouseLeave={() => {
        if (playing && !showSettings) setControlsVisible(false);
      }}
    >
      {/* Scaled/cropped YouTube iframe mount — hides native top header & bottom logo */}
      <div className="svp-iframe-crop">
        <div ref={mountRef} className="svp-yt-mount" />
      </div>

      {/* Top opaque mask blocking any YouTube header / title / channel click */}
      <div className="svp-top-shield" />

      {/* Full transparent shield blocking clicks through to YouTube; click = Play/Pause */}
      <div
        className="svp-click-shield"
        onClick={togglePlay}
        onDoubleClick={toggleFullscreen}
      >
        {!playing && (
          <div className="svp-center-play">
            <FaPlay />
          </div>
        )}
      </div>

      {/* Subtle corner badge inside our player (bottom-right masks any YouTube watermark) */}
      <div className="svp-watermark-mask" />

      {/* Custom Controls Bar */}
      <div
        className={`svp-controls ${controlsVisible || !playing ? 'visible' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Seek bar */}
        <div className="svp-seek-row">
          <input
            type="range"
            min="0"
            max={duration || 1}
            step="0.5"
            value={currentTime}
            onChange={handleSeek}
            className="svp-seek-slider"
            style={{
              background: `linear-gradient(to right, #d4af37 ${progressPct}%, rgba(255,255,255,0.2) ${progressPct}%)`,
            }}
          />
        </div>

        <div className="svp-btn-row">
          <div className="svp-left-controls">
            <button type="button" className="svp-ctrl-btn" onClick={togglePlay} title={playing ? 'Pause' : 'Play'}>
              {playing ? <FaPause /> : <FaPlay />}
            </button>
            <button type="button" className="svp-ctrl-btn" onClick={() => seekBy(-10)} title="Back 10s">
              <FaUndo />
            </button>
            <button type="button" className="svp-ctrl-btn" onClick={() => seekBy(10)} title="Forward 10s">
              <FaRedo />
            </button>

            <button type="button" className="svp-ctrl-btn" onClick={toggleMute} title={muted ? 'Unmute' : 'Mute'}>
              {muted || volume === 0 ? <FaVolumeMute /> : <FaVolumeUp />}
            </button>
            <input
              type="range"
              min="0"
              max="100"
              value={muted ? 0 : volume}
              onChange={handleVolume}
              className="svp-vol-slider"
            />
            <span className="svp-time">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>

          <div className="svp-right-controls">
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className={`svp-ctrl-btn ${showSettings ? 'active' : ''}`}
                onClick={() => setShowSettings((v) => !v)}
                title="Playback Settings & Resolution"
              >
                <FaCog />
              </button>

              {showSettings && (
                <div className="svp-settings-menu">
                  <div className="svp-settings-section">
                    <div className="svp-settings-label">Playback Speed</div>
                    <div className="svp-settings-grid">
                      {[0.5, 0.75, 1, 1.25, 1.5, 2].map((rate) => (
                        <button
                          type="button"
                          key={rate}
                          className={`svp-opt-btn ${speed === rate ? 'active' : ''}`}
                          onClick={() => changeSpeed(rate)}
                        >
                          {rate}x
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="svp-settings-section">
                    <div className="svp-settings-label">Resolution / Quality</div>
                    <div className="svp-settings-list">
                      {qualities.map((q) => (
                        <button
                          type="button"
                          key={q}
                          className={`svp-opt-btn ${quality === q ? 'active' : ''}`}
                          onClick={() => changeQuality(q)}
                        >
                          {QUALITY_LABELS[q] || q}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              className="svp-ctrl-btn"
              onClick={toggleFullscreen}
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            >
              {isFullscreen ? <FaCompress /> : <FaExpand />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SecureVideoPlayer;
