import { conditionIcon } from '@/lib/icons/weather-condition';

const CLOUD = 'M12 31a7 7 0 0 1 .6-14 9.5 9.5 0 0 1 18.2-1.6A8 8 0 0 1 32 31Z';

function Cloud({ dark = false }: { dark?: boolean }) {
  return <path d={CLOUD} className={dark ? 'fill-sky-cloud-dark' : 'fill-sky-cloud'} />;
}

function Flake({ x, y }: { x: number; y: number }) {
  return (
    <path
      d={`M${x} ${y - 2.6}v5.2M${x - 2.3} ${y - 1.3}l4.6 2.6M${x + 2.3} ${y - 1.3}l-4.6 2.6`}
      className="stroke-sky-cloud"
      strokeWidth="1.3"
      strokeLinecap="round"
    />
  );
}

function Drop({ x, y }: { x: number; y: number }) {
  return <path d={`M${x + 1} ${y - 2.5}l-2 5`} className="stroke-sky-rain" strokeWidth="1.8" strokeLinecap="round" />;
}

function SunOrMoon({ night, small }: { night: boolean; small: boolean }) {
  const [x, y, r] = small ? [14, 13, 7] : [22, 22, 10];
  if (!night) return <circle cx={x} cy={y} r={r} className="fill-sky-sun" />;
  return (
    <path
      d={`M${x + r * 0.35} ${y - r}a${r} ${r} 0 1 0 ${r * 0.65} ${r * 1.35}a${r * 0.8} ${r * 0.8} 0 0 1 ${-r * 0.65} ${-r * 1.35}Z`}
      className="fill-sky-moon"
    />
  );
}

/**
 * The forecast's own words as a small picture on a day or night sky. Same rule as
 * `ConditionIcon`: words we don't know get the plain sky, never a guess.
 */
export function ForecastWeatherPicture({ text, night }: { text: string | null; night: boolean }) {
  const icon = conditionIcon(text, !night);
  const partly = icon === 'forecast' || icon === 'partly_night';
  const wet = icon === 'cloud_snow' || icon === 'rain' || icon === 'mix' || icon === 'storm';
  return (
    <div className={`fc-sky ${night ? 'fc-sky-night' : ''}`} aria-hidden="true">
      <svg viewBox="0 0 44 44" className="h-10 w-10" fill="none">
        {partly || icon === 'sun' || icon === 'clear_night' ? <SunOrMoon night={night} small={partly} /> : null}
        {partly || icon === 'cloud' || icon === 'fog' || wet ? <Cloud dark={wet} /> : null}
        {icon === 'cloud_snow' ? [13, 22, 31].map((x, i) => <Flake key={x} x={x} y={i === 1 ? 39.5 : 36.5} />) : null}
        {icon === 'rain' ? [13, 22, 31].map((x) => <Drop key={x} x={x} y={37} />) : null}
        {icon === 'mix' ? (
          <>
            <Drop x={13} y={37} />
            <Flake x={22} y={38} />
            <Drop x={31} y={37} />
          </>
        ) : null}
        {icon === 'storm' ? <path d="M23 27l-6 9h5l-2 7 7-10h-5l3-6Z" className="fill-sky-sun" /> : null}
        {icon === 'fog' || icon === 'wind' ? (
          <path
            d={icon === 'fog' ? 'M9 36h26M13 40h18' : 'M8 18h20a4 4 0 1 0-4-4M8 24h27M8 30h16a4 4 0 1 1-4 4'}
            className="stroke-sky-cloud"
            strokeWidth="2"
            strokeLinecap="round"
          />
        ) : null}
      </svg>
    </div>
  );
}
