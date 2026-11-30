// Floating adaptive glass navigation pill: smoked dark glass over the hero, frosted light glass on scroll.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../shared/Icons.jsx';

const LINKS = [['#track', 'Track'], ['#how', 'How it works'], ['#live', 'Live view']];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState('');

  useEffect(() => {
    const onScroll = () => setScrolled(scrollY > 44);
    onScroll();
    addEventListener('scroll', onScroll, { passive: true });
    return () => removeEventListener('scroll', onScroll);
  }, []);

  // Subtle active-section highlight for anchor links
  useEffect(() => {
    const targets = LINKS.map(([href]) => document.querySelector(href)).filter(Boolean);
    if (!targets.length) return;
    const io = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) setActive('#' + e.target.id);
    }, { rootMargin: '-40% 0px -50% 0px' });
    targets.forEach(el => io.observe(el));
    return () => io.disconnect();
  }, []);

  // Close the menu with Escape
  useEffect(() => {
    if (!open) return;
    const onKey = e => e.key === 'Escape' && setOpen(false);
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className={`nav${scrolled ? ' scrolled' : ''}${open ? ' open' : ''}`}>
      <a className="logo" href="#top" aria-label="Allot home">allot<b>.</b></a>
      <nav id="nav-links" aria-label="Main">
        {LINKS.map(([href, label]) => (
          <a key={href} href={href} className={active === href ? 'on' : undefined} onClick={() => setOpen(false)}>{label}</a>
        ))}
        <span className="nav-sep" aria-hidden="true" />
        <Link className="nav-console" to="/console/overview" onClick={() => setOpen(false)}>
          <i className="nav-dot" aria-hidden="true" />Console
        </Link>
      </nav>
      <a className="btn small nav-cta" href="#quote">Get a quote <Icon name="chevrons" size={13} /></a>
      <button type="button" className="menu-btn" aria-expanded={open} aria-controls="nav-links" aria-label={open ? 'Close menu' : 'Open menu'}
        onClick={() => setOpen(o => !o)}><Icon name={open ? 'close' : 'menu'} size={20} /></button>
    </header>
  );
}
