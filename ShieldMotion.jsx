import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

const art = './';
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
function subscribe(callback) {
  reducedMotion.addEventListener('change', callback);
  return () => reducedMotion.removeEventListener('change', callback);
}

// Some browsers decode the colour layer of a transparent video but discard its alpha.
function hasAlpha(player) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const context = canvas.getContext('2d');
  if (!context) return false;
  context.drawImage(player, 0, 0, 1, 1, 0, 0, 1, 1);
  return context.getImageData(0, 0, 1, 1).data[3] < 16;
}

export function ShieldMotion({ active }) {
  const reduced = useSyncExternalStore(subscribe, () => reducedMotion.matches);
  const video = useRef(null);
  const [format, setFormat] = useState('webm');
  const [ready, setReady] = useState(false);
  const fallback = format === 'webm' ? 'mov' : 'webp';
  const useVideo = !reduced && (format === 'webm' || format === 'mov');
  const useImageLoop = !reduced && active && format === 'webp';

  useEffect(() => {
    const player = video.current;
    if (!player || !useVideo) {
      setReady(false);
      return;
    }
    function sync() {
      if (!active || document.hidden) {
        player.pause();
      } else {
        player.play().catch(error => {
          if (video.current !== player || error.name === 'AbortError') return;
          setReady(false);
          setFormat(error.name === 'NotAllowedError' ? 'still' : fallback);
        });
      }
    }
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => {
      document.removeEventListener('visibilitychange', sync);
      player.pause();
    };
  }, [active, useVideo, format, fallback]);

  function tryFallback() {
    setReady(false);
    setFormat(fallback);
  }

  return <div className="izi-safe-art" aria-hidden="true">
    <img src={art + (useImageLoop ? 'shield-spin.webp' : 'shield-poster.webp')}
      width="88" height="88" alt="" hidden={active && useVideo && ready}
      onError={useImageLoop ? () => setFormat('still') : undefined}/>
    {useVideo && <video key={format} ref={video} width="88" height="88"
      src={art + 'shield-spin.' + format} muted playsInline loop preload="auto" disablePictureInPicture
      style={{ visibility: active && ready ? 'visible' : 'hidden' }}
      onLoadedData={e => { if (hasAlpha(e.currentTarget)) setReady(true); else tryFallback(); }}
      onError={tryFallback}/>}
  </div>;
}
