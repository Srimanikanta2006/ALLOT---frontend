// How it works: a swipeable carousel of the five steps. The centred card is highlighted.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../shared/Icons.jsx';

const STEPS = [
  { icon: 'box', title: 'Post the load', text: 'Weight, size, route and handling, from dry goods to sub-zero. One short form.', cta: ['#quote', 'Get a quote'] },
  { icon: 'target', title: 'Matched, not guessed', text: 'Ranked by capacity fit, vehicle spec, distance to pickup and on-time record.', cta: ['#quote', 'Find my truck'] },
  { icon: 'lock', title: 'Allotted and locked', text: 'The vehicle is locked to your order and dispatched. The price is fixed before it rolls.', cta: ['/console/dispatch', 'See dispatch'] },
  { icon: 'route', title: 'Live, end to end', text: 'Position, speed, cargo temperature and every checkpoint, to the minute.', cta: ['#live', 'See live view'] },
  { icon: 'signed', title: 'Signed and settled', text: 'The receiver signs on arrival. The carrier is paid and the order closes.', cta: ['/console/overview', 'Open console'] }
];

export default function Steps() {
  const railRef = useRef(null);
  const [active, setActive] = useState(1);

  // The card nearest the rail's centre becomes active
  useEffect(() => {
    const rail = railRef.current;
    let id;
    const measure = () => {
      id = 0;
      const mid = rail.scrollLeft + rail.clientWidth / 2;
      let best = 0, dist = Infinity;
      [...rail.children].forEach((c, i) => {
        const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid);
        if (d < dist) { dist = d; best = i; }
      });
      setActive(best);
    };
    const onScroll = () => { if (!id) id = requestAnimationFrame(measure); };
    rail.addEventListener('scroll', onScroll, { passive: true });
    // Open with the second card centred, like a three-up carousel
    const second = rail.children[1];
    rail.scrollLeft = second.offsetLeft - (rail.clientWidth - second.offsetWidth) / 2;
    measure();
    return () => { rail.removeEventListener('scroll', onScroll); cancelAnimationFrame(id); };
  }, []);

  const go = dir => {
    const rail = railRef.current, card = rail.children[Math.max(0, Math.min(STEPS.length - 1, active + dir))];
    rail.scrollTo({ left: card.offsetLeft - (rail.clientWidth - card.offsetWidth) / 2, behavior: 'smooth' });
  };

  return (
    <section className="steps" id="how" aria-labelledby="how-h">
      <h2 className="section-title reveal" id="how-h">How it works</h2>
      <ol className="rail" ref={railRef}>
        {STEPS.map((s, i) => (
          <li key={s.title} className={`step-card${i === active ? ' active' : ''}`}>
            <div className="step-top"><span className="icon-dot"><Icon name={s.icon} size={20} /></span><h3>{s.title}</h3></div>
            <p>{s.text}</p>
            <div className="step-foot">
              <span className="mono">0{i + 1}</span>
              {s.cta[0].startsWith('#')
                ? <a className="btn small" href={s.cta[0]}>{s.cta[1]} →</a>
                : <Link className="btn small" to={s.cta[0]}>{s.cta[1]} →</Link>}
            </div>
          </li>
        ))}
      </ol>
      <div className="rail-nav">
        <button type="button" onClick={() => go(-1)} disabled={active === 0} aria-label="Previous step"><Icon name="arrowL" size={18} /></button>
        <button type="button" onClick={() => go(1)} disabled={active === STEPS.length - 1} aria-label="Next step"><Icon name="arrowR" size={18} /></button>
      </div>
    </section>
  );
}
