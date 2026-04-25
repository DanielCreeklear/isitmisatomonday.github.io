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
  tryAutoPlay();

  // Button toggles playback state
  playBtn.addEventListener('click', async () => {
    if (!audio) return;
    try {
      if (audio.paused) {
        await audio.play();
        playBtn.textContent = 'Pause';
      } else {
        audio.pause();
        playBtn.textContent = 'Play';
      }
    } catch (err) {
      console.error('Playback failed:', err);
    }
  });

  // Keep button label in sync if user uses native controls
  audio.addEventListener('play', () => { playBtn.textContent = 'Pause'; });
  audio.addEventListener('pause', () => { playBtn.textContent = 'Play'; });

  // Optional: keyboard accessibility — Space/Enter on button already works by default.
});
