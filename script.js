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

  // Misato calendar (funny meme calendar)
  function buildCalendar(containerId){
    const grid = document.getElementById(containerId);
    if (!grid) return;
    const now = new Date();
    let year = now.getFullYear();
    let month = now.getMonth();

    function render(){
      grid.innerHTML = '';
      const title = document.getElementById('mc-title');
      const summary = document.getElementById('mc-summary');
      const first = new Date(year, month, 1);
      const last = new Date(year, month+1, 0);
      title.textContent = first.toLocaleString('en-US', { month: 'long', year: 'numeric' });

      // week day of first: make Monday = 1 ... Sunday = 7
      const startIndex = (first.getDay() + 6) % 7;
      for (let i=0;i<startIndex;i++){ const e = document.createElement('div'); e.className='mc-cell'; e.innerHTML=''; grid.appendChild(e); }

      for (let d=1; d<=last.getDate(); d++){
        const cell = document.createElement('div');
        cell.className = 'mc-cell';
        const date = new Date(year, month, d);
        const weekday = date.getDay();
        const dom = document.createElement('div'); dom.className='date'; dom.textContent = d;
        const note = document.createElement('div'); note.className='note';
        if (weekday === 1){
          note.textContent = "MISATO MONDAY — Summon the theme";
          cell.classList.add('misato');
          const summon = document.createElement('button'); summon.textContent='Summon'; summon.className='mc-summon'; summon.addEventListener('click', ()=>{ try{ audio.muted=false; audio.play(); setStatus('Playing (Summoned)'); incrementSummons(); }catch(e){ setStatus('Click Play to start'); } });
          cell.appendChild(dom); cell.appendChild(note); cell.appendChild(summon);
        } else if (weekday === 0){
          note.textContent = "Sabbath of the NERV: relax.";
          cell.appendChild(dom); cell.appendChild(note);
        } else if (d === now.getDate() && month === now.getMonth()){ note.textContent = "Today — enjoy"; cell.appendChild(dom); cell.appendChild(note); }
        else { note.textContent = ""; cell.appendChild(dom); cell.appendChild(note); }
        grid.appendChild(cell);
      }
    }

    document.getElementById('mc-prev').addEventListener('click', ()=>{ month--; if (month<0){ month=11; year--; } render(); });
    document.getElementById('mc-next').addEventListener('click', ()=>{ month++; if (month>11){ month=0; year++; } render(); });
    const toggle = document.getElementById('mc-toggle');
    const gridWrap = document.getElementById('mc-grid').parentElement;
    const mcBody = document.getElementById('mc-body');
    let collapsed = false;
    function setCollapsed(v){
      collapsed = v;
      if (collapsed){
        mcBody.style.maxHeight = '0px';
        mcBody.style.opacity = '0';
        document.querySelector('.mc-weekdays').style.display='none';
        toggle.textContent='▸';
        toggle.setAttribute('aria-expanded','false');
      } else {
        mcBody.style.maxHeight = '1200px';
        mcBody.style.opacity = '1';
        document.querySelector('.mc-weekdays').style.display='grid';
        toggle.textContent='▾';
        toggle.setAttribute('aria-expanded','true');
      }
    }
    toggle.addEventListener('click', ()=>{ setCollapsed(!collapsed); });
      // summary: find next Monday
      if (summary){
        const nextMonday = (() => {
          const today = new Date();
          for (let i=0;i<14;i++){
            const d = new Date(today.getFullYear(), today.getMonth(), today.getDate()+i);
            if (d.getDay()===1) return d;
          }
          return null;
        })();
        if (nextMonday) summary.textContent = `Next Misato Monday: ${nextMonday.toLocaleDateString('en-US', { month:'short', day:'numeric' })}`;
      }

      render();
  }

  buildCalendar('mc-grid');

  // default collapsed on mobile and compact by default
  const defaultCollapsed = window.matchMedia('(max-width: 720px)').matches;
  const toggleBtn = document.getElementById('mc-toggle');
  if (toggleBtn && defaultCollapsed){ setTimeout(()=>{ toggleBtn.click(); }, 60); }

  // Summon counter logic
  const mcCountEl = document.getElementById('mc-count');
  const mcReset = document.getElementById('mc-reset');
  const summonKey = 'misato_summons';
  function getSummons(){ return Number(localStorage.getItem(summonKey) || 0); }
  function setSummons(v){ localStorage.setItem(summonKey, String(v)); mcCountEl.textContent = `Summons: ${v}`; }
  function incrementSummons(){ const v = getSummons() + 1; setSummons(v); }
  // initialize
  setSummons(getSummons());
  mcReset.addEventListener('click', ()=>{ setSummons(0); setStatus('Summons reset'); });
});
