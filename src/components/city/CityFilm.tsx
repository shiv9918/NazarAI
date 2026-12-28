import { useEffect, useRef, useState, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import HeroScene from '../HeroScene';
import { createCity, type CityHandle, type SpotName } from './scene';

interface CityFilmProps {
  /** The scrolling section that drives the story. Without it, the opening shot plays. */
  track?: RefObject<HTMLElement | null>;
}

const band = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));

/** When each street marker is on screen, as a function of story progress. */
const MARKERS: { spot: SpotName; key: string; tone: string; show: (p: number) => number }[] = [
  { spot: 'pothole', key: 'pothole', tone: '#ff5a45', show: (p) => (p < 4 ? 1 - band(p, 3.5, 3.8) : 0) },
  { spot: 'garbage', key: 'garbage', tone: '#ff5a45', show: (p) => 1 - band(p, 0.3, 0.6) },
  { spot: 'streetlight', key: 'streetlight', tone: '#ff5a45', show: (p) => 1 - band(p, 0.3, 0.6) },
  { spot: 'water', key: 'water', tone: '#ff5a45', show: (p) => 1 - band(p, 0.3, 0.6) },
  { spot: 'department', key: 'department', tone: '#5fd0ff', show: (p) => band(p, 3.6, 3.9) * (1 - band(p, 4.3, 4.6)) },
];

export default function CityFilm({ track }: CityFilmProps) {
  const { t } = useTranslation();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const markerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let city: CityHandle;
    try {
      city = createCity(canvas, window.innerWidth < 768);
    } catch {
      setFailed(true);
      return;
    }

    const host = canvas.parentElement!;
    let frame = 0;
    let onScreen = true;
    let shown = false;
    let drawn = -1;

    // Slow devices: sharpness goes first, then the flight becomes a set of still shots.
    const RATIOS = [1, 0.7];
    let level = 0;
    let previous = 0;
    let samples: number[] = [];
    const checkSpeed = (now: number) => {
      if (previous) samples.push(now - previous);
      previous = now;
      const total = samples.reduce((sum, ms) => sum + ms, 0);
      if (samples.length < 20 && !(samples.length >= 4 && total > 1200)) return;
      // The median ignores one-off hitches such as page load.
      const typical = [...samples].sort((a, b) => a - b)[Math.floor(samples.length / 2)];
      samples = [];
      if (typical < 36) return;
      if (typical > 200 || level >= RATIOS.length) still = true;
      city.setPixelRatio(RATIOS[Math.min(level, RATIOS.length - 1)]);
      level += 1;
      resize();
      previous = 0;
    };
    const rest = () => { previous = 0; samples = []; };
    const point = { x: 0, y: 0, visible: false };
    const resize = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (w && h) city.setSize(w, h);
      drawn = -1;
    };
    resize();
    const sizer = new ResizeObserver(() => { resize(); wake(); });
    sizer.observe(host);

    const progress = () => {
      const el = track?.current;
      if (!el) return 0;
      const p = (64 - el.getBoundingClientRect().top) / host.clientHeight;
      // With reduced motion, cut between shots instead of flying.
      return still ? Math.round(Math.max(0, p)) : Math.max(0, p);
    };

    const draw = (now: number) => {
      frame = 0;
      if (!still) checkSpeed(now);
      const p = progress();
      if (still && p === drawn) return;
      drawn = p;
      city.render(p, still ? 4 : now / 1000);
      MARKERS.forEach((m, i) => {
        const el = markerRefs.current[i];
        if (!el) return;
        const alpha = m.show(p);
        city.project(m.spot, point);
        el.style.opacity = point.visible ? String(alpha) : '0';
        const close = m.spot === 'pothole' ? 1 + band(p, 0.3, 1) * 1.5 : 1;
        el.style.transform = `translate3d(${point.x}px, ${point.y}px, 0)`;
        el.style.setProperty('--grow', String(close));
        el.style.setProperty('--x', `${point.x}px`);
      });
      if (!shown) { shown = true; setReady(true); }
      if (!still) wake();
    };
    const wake = () => {
      if (!frame && onScreen && !document.hidden) frame = requestAnimationFrame(draw);
    };
    const watcher = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; rest(); wake(); });
    watcher.observe(host);
    const onVisibility = () => { rest(); wake(); };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('scroll', wake, { passive: true });
    wake();

    return () => {
      cancelAnimationFrame(frame);
      sizer.disconnect();
      watcher.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('scroll', wake);
      city.dispose();
    };
  }, [track]);

  if (failed) {
    return (
      <div className="absolute inset-0 flex items-end justify-center overflow-hidden bg-[#0a2743] p-6 opacity-60 lg:items-center lg:justify-end">
        {track && <div className="hidden w-full max-w-md sm:block xl:max-w-lg"><HeroScene /></div>}
      </div>
    );
  }

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#0a2743]" aria-hidden="true">
      <canvas ref={canvasRef} className={`h-full w-full transition-opacity duration-1000 ${ready ? 'opacity-100' : 'opacity-0'}`} />
      {MARKERS.map((m, i) => (
        <div key={m.spot} ref={(el) => { markerRefs.current[i] = el; }} className="pointer-events-none absolute left-0 top-0 opacity-0">
          <div className="city-marker viewfinder" style={{ ['--vf' as string]: m.tone, animationDelay: `${i * -0.7}s` }} />
          <span className="city-marker-label">{t(m.key)}</span>
        </div>
      ))}
    </div>
  );
}
