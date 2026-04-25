document.addEventListener('DOMContentLoaded', () => {
  const audio = document.getElementById('misato-audio');
  const playBtn = document.getElementById('play-btn');
  const dayEl = document.getElementById('day-name');
  const titleEl = document.getElementById('page-title');
  const msgEl = document.getElementById('status-message');
  const statusEl = document.getElementById('audio-status');
  const progress = document.getElementById('progress');
  const progressFilled = document.getElementById('progress-filled');
  const timeElapsed = document.getElementById('time-elapsed');
  const timeDuration = document.getElementById('time-duration');
  const progressWrap = document.getElementById('progress-wrap');

  function setStatus(text){ if (statusEl) statusEl.textContent = text; }

  const dayName = new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(new Date());
  const isMonday = dayName === 'Monday';
  dayEl.textContent = dayName.toUpperCase();
  titleEl.textContent = isMonday ? 'TODAY IS MISATO MONDAY' : 'IS TODAY MISATO MONDAY?';
  msgEl.textContent = isMonday ? "It's Misato monday!" : "It's not Misato monday!";

  let justUnmuted = false;
  const sessionKey = 'misato_played';
  const userPlayedBefore = sessionStorage.getItem(sessionKey) === '1';

  async function tryAutoPlay(){
    if (!audio) return;
    try{
      audio.volume = 1;
      await audio.play();
      playBtn.textContent = '⏸';
      setStatus('Playing');
      return;
    }catch(e){
      try{
        audio.muted = true;
        audio.volume = 1;
        await audio.play();
        playBtn.textContent = '⏸';
        setStatus('Playing (muted)');
        const onFirstGesture = async ()=>{
          audio.muted = false;
          justUnmuted = true;
          setTimeout(()=>{ justUnmuted = false; }, 350);
          try{ audio.volume = 1; await audio.play(); setStatus('Playing'); sessionStorage.setItem(sessionKey, '1'); }catch(_){ setStatus('Playing (muted) — tap to unmute'); }
          document.removeEventListener('pointerdown', onFirstGesture);
        };
        document.addEventListener('pointerdown', onFirstGesture, { once: true });
        return;
      }catch(_){
        audio.muted = false;
        playBtn.textContent = '▶';
        setStatus('Autoplay blocked — click Play to start.');
      }
    }
  }

  tryAutoPlay();

  playBtn.addEventListener('click', async ()=>{
    if (!audio) return;
    if (justUnmuted){ playBtn.textContent = '⏸'; setStatus('Playing'); return; }
    try{
      if (audio.paused){
        audio.muted = false;
        audio.volume = 1;
        await audio.play();
        sessionStorage.setItem(sessionKey, '1');
        playBtn.textContent = '⏸';
        setStatus('Playing');
      }else{
        if (audio.muted){
          audio.muted = false;
          playBtn.textContent = '⏸';
          setStatus('Playing');
        }else{
          audio.pause();
          playBtn.textContent = '▶';
          setStatus('Paused');
        }
      }
    }catch(err){ console.error('Playback failed:', err); setStatus('Playback blocked — click Play to start.'); }
  });

  audio.addEventListener('play', ()=>{ playBtn.textContent = '⏸'; });
  audio.addEventListener('pause', ()=>{ playBtn.textContent = '▶'; });
  audio.addEventListener('playing', ()=> setStatus('Playing'));
  audio.addEventListener('ended', ()=> setStatus('Ended'));
  audio.addEventListener('error', ()=> setStatus('Audio error'));

  function formatTime(sec){ if (!isFinite(sec)) return '0:00'; const s = Math.floor(sec%60).toString().padStart(2,'0'); const m = Math.floor(sec/60); return `${m}:${s}`; }

  audio.addEventListener('loadedmetadata', ()=>{ if (timeDuration) timeDuration.textContent = formatTime(audio.duration); });
  audio.addEventListener('timeupdate', ()=>{ if (progressFilled) progressFilled.style.width = `${(audio.currentTime / (audio.duration || 1)) * 100}%`; if (timeElapsed) timeElapsed.textContent = formatTime(audio.currentTime); });

  if (progressWrap && progress){
    progressWrap.addEventListener('click', (e)=>{
      const rect = progress.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const pct = Math.max(0, Math.min(1, x / rect.width));
      if (audio.duration) audio.currentTime = pct * audio.duration;
    });
  }

  if ('mediaSession' in navigator){
    navigator.mediaSession.metadata = new MediaMetadata({
      title: 'Misato Theme',
      artist: 'Evangelion OST',
      album: 'Single',
      artwork: [
        { src: 'misato_hehe.jpg', sizes: '96x96', type: 'image/jpeg' },
        { src: 'https://static.wikia.nocookie.net/evangelion/images/d/dc/NGE01_30.png', sizes: '300x300', type: 'image/png' }
      ]
    });
    navigator.mediaSession.setActionHandler('play', async ()=>{ await audio.play(); });
    navigator.mediaSession.setActionHandler('pause', ()=>{ audio.pause(); });
    navigator.mediaSession.setActionHandler('seekbackward', (details)=>{ audio.currentTime = Math.max(0, audio.currentTime - (details.seekOffset || 10)); });
    navigator.mediaSession.setActionHandler('seekforward', (details)=>{ audio.currentTime = Math.min(audio.duration, audio.currentTime + (details.seekOffset || 10)); });
    navigator.mediaSession.setActionHandler('seekto', (details)=>{ if (details.fastSeek && 'fastSeek' in audio) audio.fastSeek(details.seekTime); else audio.currentTime = details.seekTime; });
  }
});
