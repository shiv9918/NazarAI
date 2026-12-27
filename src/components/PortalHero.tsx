import type { ReactNode } from 'react';

interface PortalHeroProps {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Sits beside the title: a figure, a badge or an action. */
  aside?: ReactNode;
  children?: ReactNode;
}

/** x, width, height, shade of each building in the skyline. */
const TOWERS: [number, number, number, string][] = [
  [0, 58, 70, '#0f3a60'], [64, 44, 110, '#12456f'], [114, 70, 84, '#0f3a60'], [190, 50, 140, '#165080'],
  [246, 78, 96, '#12456f'], [330, 46, 124, '#0f3a60'], [470, 64, 104, '#165080'], [540, 48, 150, '#12456f'],
  [594, 76, 88, '#0f3a60'], [676, 52, 128, '#165080'], [734, 66, 74, '#12456f'],
];

function Skyline() {
  return (
    <svg viewBox="0 0 800 170" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" className="absolute inset-x-0 bottom-0 h-full w-full">
      <circle cx="640" cy="38" r="17" fill="#f7b52c" className="hidden md:block" />
      {TOWERS.map(([x, w, h, fill], b) => (
        <g key={x}>
          <rect x={x} y={170 - h} width={w} height={h} fill={fill} />
          {Array.from({ length: Math.floor((w - 8) / 12) * Math.floor((h - 10) / 15) }, (_, i) => {
            const cols = Math.floor((w - 8) / 12);
            const lit = (i * 7 + b * 5) % 5 < 2;
            return (
              <rect
                key={i}
                x={x + 7 + (i % cols) * 12}
                y={170 - h + 9 + Math.floor(i / cols) * 15}
                width="6"
                height="8"
                fill={lit ? '#ffc45c' : '#0a2743'}
                className={lit && (i + b) % 3 === 0 ? 'twinkle' : undefined}
                style={lit ? { animationDelay: `${((i * 13 + b * 7) % 50) / 10}s` } : undefined}
              />
            );
          })}
        </g>
      ))}
      <path fill="#1f6299" d="M388 170v-70h-5v-9h9v-9h11v-7h22v7h11v9h9v9h-5v70h-15v-38a11 11 0 0 0-22 0v38z" />
    </svg>
  );
}

export default function PortalHero({ title, subtitle, aside, children }: PortalHeroProps) {
  return (
    <header className="relative overflow-hidden rounded-3xl bg-[#0a2743] text-white">
      <Skyline />
      <div className="portal-shade absolute inset-0" />
      <div className="relative flex min-h-44 flex-col justify-between gap-6 p-5 sm:min-h-52 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-xl">
            <h1 className="portal-title">{title}</h1>
            {subtitle && <p className="mt-2 text-base text-blue-100 sm:text-lg">{subtitle}</p>}
          </div>
          {aside}
        </div>
        {children}
      </div>
    </header>
  );
}
