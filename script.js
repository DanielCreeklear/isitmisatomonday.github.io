// script.js — Controls page text and audio playback without using document.write
document.addEventListener('DOMContentLoaded', () => {
  const audio = document.getElementById('misato-audio');
  const playBtn = document.getElementById('play-btn');
  const dayEl = document.getElementById('day-name');
  const titleEl = document.getElementById('page-title');
  const msgEl = document.getElementById('status-message');

  // Use Intl for locale-aware weekday naming; site is in English
  const dayName = new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(new Date());
  const isMonday = dayName === 'Monday';

  dayEl.textContent = dayName.toUpperCase();
  titleEl.textContent = isMonday ? 'TODAY IS MISATO MONDAY' : 'IS TODAY MISATO MONDAY?';
  msgEl.textContent = isMonday ? "It's Misato monday!" : "It's not Misato monday!";

  // Handle play/pause with proper promise handling. We'll attempt unmuted autoplay first,
  // then fall back to muted autoplay (widely allowed), and finally show the Play button.
  // If muted autoplay succeeds we listen for the first user gesture to unmute.
  async function tryAutoPlay() {
    if (!audio) return;
    // First attempt: normal autoplay (may be blocked by policy)
    try {
      await audio.play();
      playBtn.textContent = 'Pause';
      setStatus('Playing');
      return;
    } catch (err) {
      // Normal autoplay failed. Try muted autoplay (more likely to be allowed).
      try {
        audio.muted = true;
        await audio.play();
        playBtn.textContent = 'Pause';
        setStatus('Playing (muted)');

        // After muted autoplay succeeds, unmute on first user gesture.
        const onFirstGesture = async () => {
          // user gesture — safe to unmute
          audio.muted = false;
          try {
            await audio.play();
            setStatus('Playing');
          } catch (e) {
            // If unmuting+play fails, keep playing muted and prompt user
            setStatus('Playing (muted) — tap to unmute');
          }
          document.removeEventListener('pointerdown', onFirstGesture);
        };
        document.addEventListener('pointerdown', onFirstGesture, { once: true });
        return;
      } catch (err2) {
        // Muted autoplay also failed. Show play button for manual start.
        playBtn.textContent = 'Play';
        setStatus('Autoplay blocked — click Play to start.');
      }
    }
  }

  // Try to autoplay once after DOM is ready (per user request to attempt autoplay)
  const statusEl = document.getElementById('audio-status');
  function setStatus(text){ if (statusEl) statusEl.textContent = text; }
  tryAutoPlay();

  // Button toggles playback state
  playBtn.addEventListener('click', async () => {
    if (!audio) return;
    try {
      if (audio.paused) {
        await audio.play();
        playBtn.textContent = '⏸';
        setStatus('Playing');
      } else {
        audio.pause();
        playBtn.textContent = '▶';
        setStatus('Paused');
      }
    } catch (err) {
      console.error('Playback failed:', err);
      setStatus('Playback blocked — click Play to start.');
    }
  });

  // Keep button label in sync if user uses native controls
  audio.addEventListener('play', () => { playBtn.textContent = 'Pause'; });
  audio.addEventListener('pause', () => { playBtn.textContent = 'Play'; });

  audio.addEventListener('playing', () => setStatus('Playing'));
  audio.addEventListener('ended', () => setStatus('Ended'));
  audio.addEventListener('error', () => setStatus('Audio error'));

  // Progress bar support
  const progress = document.getElementById('progress');
  const progressFilled = document.getElementById('progress-filled');
  const timeElapsed = document.getElementById('time-elapsed');
  const timeDuration = document.getElementById('time-duration');

  function formatTime(sec){
    if (!isFinite(sec)) return '0:00';
    const s = Math.floor(sec%60).toString().padStart(2,'0');
    const m = Math.floor(sec/60);
    return `${m}:${s}`;
  }

  audio.addEventListener('loadedmetadata', () => {
    timeDuration.textContent = formatTime(audio.duration);
  });

  audio.addEventListener('timeupdate', () => {
    const pct = (audio.currentTime / (audio.duration || 1)) * 100;
    progressFilled.style.width = `${pct}%`;
    timeElapsed.textContent = formatTime(audio.currentTime);
  });

  // Seek on progress click
  const progressWrap = document.getElementById('progress-wrap');
  progressWrap.addEventListener('click', (e)=>{
    const rect = progress.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const pct = Math.max(0, Math.min(1, x / rect.width));
    if (audio.duration) audio.currentTime = pct * audio.duration;
  });

  // Optional: keyboard accessibility — Space/Enter on button already works by default.
});
