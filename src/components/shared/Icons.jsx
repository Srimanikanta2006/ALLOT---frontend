// Line icons and vehicle silhouettes, drawn in currentColor so they follow the surrounding text colour.
const base = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };

const PATHS = {
  box: <><path d="M5 12 19 5l14 7v14l-14 7-14-7z" /><path d="m5 12 14 7 14-7M19 19v14M12 8.5l14 7" /></>,
  target: <><circle cx="19" cy="19" r="12" /><circle cx="19" cy="19" r="5" /><path d="M19 3v7M19 28v7M3 19h7M28 19h7" /></>,
  lock: <><rect x="8" y="17" width="22" height="16" rx="2" /><path d="M13 17v-5a6 6 0 0 1 12 0v5M19 23v4" /></>,
  route: <><circle cx="8" cy="30" r="3" /><circle cx="30" cy="8" r="3" /><path d="M11 30h9a5 5 0 0 0 0-10h-3a5 5 0 0 1 0-10h10" strokeDasharray="2 3" /></>,
  signed: <><path d="M9 4h14l7 7v23H9z" /><path d="M23 4v7h7M14 22l4 4 7-8" /></>,
  map: <><path d="M5 9l9-4 10 4 9-4v24l-9 4-10-4-9 4z" /><path d="M14 5v24M24 9v24" /></>,
  dispatch: <><path d="M6 19h20M20 12l7 7-7 7" /><circle cx="8" cy="10" r="3" /></>,
  fleet: <><rect x="4" y="11" width="18" height="14" rx="2" /><path d="M22 16h6l5 5v4H22z" /><circle cx="10" cy="28" r="3" /><circle cx="27" cy="28" r="3" /></>,
  plus: <><rect x="5" y="5" width="28" height="28" rx="8" /><path d="M19 12v14M12 19h14" /></>,
  arrowL: <path d="M24 10 15 19l9 9" />,
  arrowR: <path d="m14 10 9 9-9 9" />,
  arrowUp: <path d="m10 23 9-9 9 9" />,
  chevrons: <path d="m11 9 8 8 8-8M11 18l8 8 8-8" />,
  swap: <path d="M6 14h24l-5-5M32 24H8l5 5" />,
  menu: <path d="M7 12h24M7 19h24M7 26h24" />,
  close: <path d="m10 10 18 18M28 10 10 28" />
};

export function Icon({ name, size = 22, className }) {
  return <svg viewBox="0 0 38 38" width={size} height={size} className={className} {...base}>{PATHS[name]}</svg>;
}

// Side views for each vehicle class (viewBox 220×90)
export function VehicleArt({ type, className }) {
  const wheels = xs => xs.map(x => <circle key={x} cx={x} cy="72" r="8.5" />);
  const cab = <path d="M152 66V30h26l16 16v20M160 38h16l10 10h-26z" />;
  const shapes = {
    dry: <><rect x="10" y="16" width="138" height="50" rx="3" />{cab}<path d="M10 66h184" />{wheels([34, 56, 124, 176])}</>,
    reefer: <><rect x="10" y="16" width="134" height="50" rx="3" /><rect x="144" y="22" width="6" height="22" rx="1" />{cab}<path d="M10 66h184M60 32v18M52 36l16 10M52 46l16-10" />{wheels([34, 56, 124, 176])}</>,
    flatbed: <><path d="M6 58h146v8H6zM18 58V44h50v14M78 58V34h52v24" />{cab}{wheels([28, 50, 110, 132, 176])}</>,
    box: <><rect x="62" y="22" width="86" height="44" rx="3" />{cab}<path d="M62 66h132" />{wheels([86, 176])}</>,
    ev: <><path d="M60 66V26a8 8 0 0 1 8-8h86l26 22v26z" /><path d="M150 26h8l16 14h-24zM110 30l-10 16h12l-8 14" /><path d="M60 66h120" />{wheels([84, 160])}</>
  };
  return <svg viewBox="0 0 220 90" className={className} {...base} strokeWidth={2}>{shapes[type]}</svg>;
}
