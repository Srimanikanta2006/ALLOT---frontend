// Home page. Owns the state shared across sections and supports shareable ?track=LD-xxxxx links.
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EMPTY_REQUEST, normalizeRequest } from '../lib/model.js';
import { useReveal, useTitle } from '../hooks/index.js';
import Navbar from '../components/site/Navbar.jsx';
import Hero from '../components/site/Hero.jsx';
import TrackLoad from '../components/site/TrackLoad.jsx';
import Stats from '../components/site/Stats.jsx';
import Steps from '../components/site/Steps.jsx';
import Vehicles from '../components/site/Vehicles.jsx';
import Quote from '../components/site/Quote.jsx';
import LiveView from '../components/site/LiveView.jsx';
import RecentLoads from '../components/site/RecentLoads.jsx';
import { FleetBanner, Stamp, ConsolePromo, BackToTop } from '../components/site/Extras.jsx';
import Footer from '../components/site/Footer.jsx';

const scrollToId = id => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

export default function Home() {
  useTitle('Allot · Freight, matched and in motion');
  const pageRef = useRef(null);
  useReveal(pageRef);
  const [params] = useSearchParams();
  const trackParam = params.get('track');

  const [request, setRequest] = useState(EMPTY_REQUEST);
  const [note, setNote] = useState('');
  const [trackedId, setTrackedId] = useState(trackParam || null);

  useEffect(() => {
    if (!trackParam) return;
    setTrackedId(trackParam);
    const id = requestAnimationFrame(() => scrollToId('live'));
    return () => cancelAnimationFrame(id);
  }, [trackParam]);

  const onRequestChange = (req, n) => { setRequest(req); setNote(n); };
  const pickVehicle = type => {
    const { req, note: n } = normalizeRequest({ ...request, vehicle: type }, 'vehicle');
    onRequestChange(req, n);
    scrollToId('quote');
  };
  const track = id => { setTrackedId(id); scrollToId('live'); };

  return (
    <div ref={pageRef}>
      <a className="skip" href="#quote">Skip to quote</a>
      <Navbar />
      <main>
        <Hero />
        <TrackLoad onTrack={track} />
        <Stats />
        <Steps />
        <Vehicles onPick={pickVehicle} />
        <Quote request={request} note={note} onRequestChange={onRequestChange} onBooked={setTrackedId} />
        <LiveView orderId={trackedId} />
        <RecentLoads onTrack={track} />
        <FleetBanner />
        <Stamp />
        <ConsolePromo />
      </main>
      <Footer />
      <BackToTop />
    </div>
  );
}
