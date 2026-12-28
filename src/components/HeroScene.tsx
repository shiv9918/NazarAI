import { useTranslation } from 'react-i18next';

/** An Indian city street seen through NazarAI: each problem is framed and named. */
export default function HeroScene() {
  const { t } = useTranslation();

  const spots = [
    { label: t('streetlight'), box: 'left-[7%] top-[13%] h-[25%] w-[24%]', tag: 'left-0 top-full mt-2', delay: '0s' },
    { label: t('garbage'), box: 'left-[68%] top-[49%] h-[26%] w-[26%]', tag: 'right-0 bottom-full mb-2', delay: '-6s' },
    { label: t('pothole'), box: 'left-[27%] top-[75%] h-[19%] w-[36%]', tag: 'left-0 bottom-full mb-2', delay: '-3s' },
  ];

  return (
    <div className="relative aspect-[6/5] w-full overflow-hidden rounded-3xl bg-[#cfe6f3]">
      <svg viewBox="0 0 600 500" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <circle cx="455" cy="92" r="38" fill="#ffffff" />
        <g fill="#a9cfe4">
          <path d="M0 215h70v-60h55v60h45v-95h70v95h50v-45h80v45h60v-80h60v80h110v150H0z" />
          <path d="M385 135a30 30 0 0 1 60 0z" />
        </g>
        <g>
          <path fill="#1f74b0" d="M190 190h120v155H190z" />
          <path fill="#0f5c96" d="M310 165h135v180H310z" />
          <path fill="#f4f7f9" d="M445 215h155v130H445z" />
          <path fill="#4b9a2c" d="M436 215h164v24H436z" />
          <g fill="#d8e9f6">
            <path d="M208 210h24v28h-24zM246 210h24v28h-24zM208 256h24v28h-24zM246 256h24v28h-24z" />
            <path d="M330 188h26v30h-26zM372 188h26v30h-26zM330 236h26v30h-26zM372 236h26v30h-26z" />
          </g>
          <path fill="#0a3b62" d="M352 290h42v55h-42zM222 300h34v45h-34z" />
        </g>
        <path fill="#e9eff3" d="M0 345h600v25H0z" />
        <path fill="#2f4050" d="M0 370h600v130H0z" />
        <path stroke="#f4f7f9" strokeWidth="7" strokeDasharray="46 34" d="M0 396h600" />
        <g>
          <path fill="none" stroke="#102231" strokeWidth="9" strokeLinecap="round" d="M70 352V104q0-22 22-22h38" />
          <path fill="#102231" d="M118 74h50l10 20h-60z" />
          <path fill="none" stroke="#102231" strokeWidth="4" strokeLinecap="round" d="m134 106-7 13m21-13v15m14-15 8 13" />
        </g>
        <g>
          <path fill="#37791f" d="M462 292h72l-8 64h-56z" />
          <path fill="#2c611a" d="M455 281h86v13h-86z" />
          <circle cx="478" cy="274" r="16" fill="#102231" />
          <circle cx="505" cy="268" r="20" fill="#3f5263" />
          <circle cx="528" cy="276" r="13" fill="#102231" />
          <path fill="#102231" d="M424 356q4-34 22-34t20 34z" />
          <path fill="#0f5c96" d="m538 356 8-20 16 6-3 14z" />
        </g>
        <g>
          <path fill="#1c2d3c" d="m190 432 34-17 62-4 58 10 18 19-26 19-70 5-62-9z" />
          <path fill="#0a1722" d="m210 433 30-10 48-2 42 8 10 11-22 10-50 3-46-6z" />
          <path fill="none" stroke="#1c2d3c" strokeWidth="4" d="m188 434-22-8m198 14 24 9" />
        </g>
      </svg>
      {spots.map((spot) => (
        <div
          key={spot.label}
          className={`absolute ${spot.box}`}
        >
          <div
            className="gaze viewfinder absolute inset-0"
            style={{ animationDelay: spot.delay, ['--vf' as string]: '#d92d20', ['--vf-size' as string]: '1.15rem' }}
          />
          <span className={`absolute whitespace-nowrap rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-slate-900 sm:text-sm ${spot.tag}`}>
            {spot.label}
          </span>
        </div>
      ))}
    </div>
  );
}
