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

  // Handle play/pause with proper promise handling. The user requested an attempt to autoplay,
  // but browsers may block it. We'll try to autoplay and fall back to showing the Play button.
  async function tryAutoPlay() {
    if (!audio) return;
    try {
      // Attempt to play. This will succeed only if browser allows autoplay for this page.
      await audio.play();
      playBtn.textContent = 'Pause';
    } catch (err) {
      // Autoplay failed (most likely). Keep button as Play so user can start audio.
      playBtn.textContent = 'Play';
      // Do not treat this as an error for the user — it's expected behaviour in many browsers.
      // console.debug('Autoplay blocked or failed:', err);
    }
  }

  // Try to autoplay once after DOM is ready (per user request to attempt autoplay)
  // The page includes the autoplay attribute and we also try programmatically; many browsers
  // will block autoplay unless there's a prior user gesture or site engagement heuristics allow it.
  tryAutoPlay();

  const statusEl = document.getElementById('audio-status');
  function setStatus(text){ if (statusEl) statusEl.textContent = text; }

  // Button toggles playback state
  playBtn.addEventListener('click', async () => {
    if (!audio) return;
    try {
      if (audio.paused) {
        await audio.play();
        playBtn.textContent = 'Pause';
        setStatus('Playing');
      } else {
        audio.pause();
        playBtn.textContent = 'Play';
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

  // Optional: keyboard accessibility — Space/Enter on button already works by default.
});
