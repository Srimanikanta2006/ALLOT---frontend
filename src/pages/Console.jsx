// Console layout: top bar with tab links, operational clock toggle, backup/restore, and nested routes.
import { useRef } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useFleet } from '../context/FleetContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { downloadJson } from '../lib/export.js';

const TABS = [
  ['overview', 'Overview'],
  ['dispatch', 'Dispatch'],
  ['fleet', 'Fleet'],
  ['request', 'Request a vehicle'],
  ['inquiries', 'Inquiries']
];

export default function Console() {
  const { state, simPaused, setSimPaused, importState, reset } = useFleet();
  const toast = useToast();
  const fileRef = useRef(null);
  const waiting = state.orders.filter(o => o.status === 'waiting').length;
  const newLeads = (state.leads || []).filter(l => l.status === 'new').length;

  const onReset = () => {
    if (!confirm('Reset workspace to sample data? All loads, trucks and inquiries you added will be cleared.')) return;
    reset();
    toast('Workspace reset to sample data');
  };

  const toggleClock = () => {
    const next = !simPaused;
    setSimPaused(next);
    toast(next ? 'Live Ops mode: auto-settlement paused (manual e-POD)' : 'Demo clock ×300 active');
  };

  const onBackup = () => {
    downloadJson(`allot-workspace-${new Date().toISOString().slice(0, 10)}.json`, state);
    toast('Workspace backup downloaded');
  };

  const onRestoreFile = async e => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!importState(parsed)) { toast('Invalid backup JSON file.'); return; }
      toast('Workspace restored from backup');
    } catch {
      toast('Could not read backup file.');
    }
  };

  return (
    <div className="app dark">
      <header className="topbar">
        <Link className="brand" to="/" aria-label="Allot website"><span className="logo">allot<b>.</b></span><span className="tagline">Console</span></Link>
        <nav className="tabs" aria-label="Console">
          {TABS.map(([path, label]) => (
            <NavLink key={path} to={`/console/${path}`}>
              {label}
              {path === 'dispatch' && waiting > 0 && <span className="badge" aria-label={`${waiting} loads waiting`}>{waiting}</span>}
              {path === 'inquiries' && newLeads > 0 && <span className="badge" aria-label={`${newLeads} new inquiries`}>{newLeads}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="top-r">
          <button type="button" className={`mode-pill${simPaused ? ' manual' : ''}`} onClick={toggleClock}
            title="Switch between Demo clock (auto-settle) and Live Ops (manual POD confirmation)">
            {simPaused ? 'Live ops · Manual e-POD' : 'Demo clock ×300'}
          </button>
          <button type="button" className="text-btn" onClick={onBackup}>Backup</button>
          <button type="button" className="text-btn" onClick={() => fileRef.current?.click()}>Restore</button>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={onRestoreFile} />
          <button type="button" className="text-btn" onClick={onReset}>Reset</button>
        </div>
      </header>
      <main className="views"><Outlet /></main>
      <footer className="app-foot">
        <Link to="/">← Allot website</Link>
        <span>Local browser store active · use Backup/Restore to transfer between dispatch desks</span>
      </footer>
    </div>
  );
}
