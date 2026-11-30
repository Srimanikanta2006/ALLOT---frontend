// Global store for trucks, orders and inquiries: useReducer for updates, localStorage for persistence,
// and the browser "storage" event to stay in sync with other open tabs.
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import * as M from '../lib/model.js';

const KEY = 'allot.in.v1'; // new key: data from the earlier US version is ignored
const PAUSE_KEY = 'allot.in.simPaused';
const FleetContext = createContext(null);

function loadState() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (M.isValidState(s)) return M.normalizeState(s);
  } catch { /* corrupt or blocked storage: start from the seed */ }
  return M.seed();
}

function loadPaused() {
  try { return localStorage.getItem(PAUSE_KEY) === '1'; } catch { return false; }
}

// Every case works on a copy, so the reducer stays pure.
function fleetReducer(state, action) {
  switch (action.type) {
    case 'createOrder': {
      const s = structuredClone(state);
      M.createOrder(s, action.req, action.now);
      return s;
    }
    case 'book': { // create and dispatch in one step (website flow)
      const s = structuredClone(state);
      M.settle(s, action.now);
      const o = M.createOrder(s, action.req, action.now);
      return M.dispatch(s, o.id, action.vehicleId, action.now) ? s : state;
    }
    case 'dispatch': {
      const s = structuredClone(state);
      M.settle(s, action.now);
      return M.dispatch(s, action.orderId, action.vehicleId, action.now) ? s : state;
    }
    case 'cancelOrder': {
      const s = structuredClone(state);
      return M.cancelOrder(s, action.orderId, action.now) ? s : state;
    }
    case 'deliverOrder': {
      const s = structuredClone(state);
      return M.deliverOrder(s, action.orderId, action.podReceiver, action.now) ? s : state;
    }
    case 'setOrderEway': {
      const s = structuredClone(state);
      return M.setOrderEway(s, action.orderId, action.ewayNo) ? s : state;
    }
    case 'addVehicle': {
      const s = structuredClone(state);
      return M.addVehicle(s, action.input) ? s : state;
    }
    case 'setVehicleStatus': {
      const s = structuredClone(state);
      return M.setVehicleStatus(s, action.vehicleId, action.nextStatus) ? s : state;
    }
    case 'updateVehicleCity': {
      const s = structuredClone(state);
      return M.updateVehicleCity(s, action.vehicleId, action.cityIdx) ? s : state;
    }
    case 'addLead': {
      const s = structuredClone(state);
      M.addLead(s, action.input, action.now);
      return s;
    }
    case 'markLeadContacted': {
      const s = structuredClone(state);
      return M.markLeadContacted(s, action.leadId, action.status) ? s : state;
    }
    case 'settle': {
      const s = structuredClone(state);
      return M.settle(s, action.now) ? s : state;
    }
    case 'replace':
      return M.normalizeState(action.state);
    default:
      throw new Error(`Unknown action: ${action.type}`);
  }
}

export function FleetProvider({ children }) {
  const [state, send] = useReducer(fleetReducer, undefined, loadState);
  const [simPaused, setSimPausedState] = useState(loadPaused);
  const latest = useRef(state);

  // Persist every change
  useEffect(() => {
    latest.current = state;
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage blocked: keep in memory */ }
  }, [state]);

  const setSimPaused = useCallback(val => {
    const next = typeof val === 'function' ? val(loadPaused()) : !!val;
    setSimPausedState(next);
    try { localStorage.setItem(PAUSE_KEY, next ? '1' : '0'); } catch { /* ignore */ }
  }, []);

  // Follow changes made in other tabs (for example, a booking or inquiry on the website while the console is open)
  useEffect(() => {
    const onStorage = e => {
      if (e.key === PAUSE_KEY) { setSimPausedState(e.newValue === '1'); return; }
      if (e.key !== KEY || !e.newValue) return;
      try {
        const s = JSON.parse(e.newValue);
        if (M.isValidState(s)) send({ type: 'replace', state: s });
      } catch { /* ignore malformed values */ }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Close out deliveries as the demo clock passes their arrival time (unless paused for manual e-POD)
  useEffect(() => {
    if (simPaused) return;
    const id = setInterval(() => send({ type: 'settle', now: Date.now() }), 1000);
    return () => clearInterval(id);
  }, [simPaused]);

  const createOrder = useCallback(req => {
    const now = Date.now();
    const s = structuredClone(latest.current);
    const o = M.createOrder(s, req, now);
    latest.current = s;
    send({ type: 'createOrder', req, now });
    return o.id;
  }, []);

  // Returns false when the load or the truck is no longer free (after settling completed trips)
  const dispatchTruck = useCallback((orderId, vehicleId) => {
    const now = Date.now();
    const s = structuredClone(latest.current);
    M.settle(s, now);
    if (!M.dispatch(s, orderId, vehicleId, now)) return false;
    latest.current = s;
    send({ type: 'dispatch', orderId, vehicleId, now });
    return true;
  }, []);

  // Website booking: returns the new load's id, or null when the truck was taken meanwhile
  const book = useCallback((req, vehicleId) => {
    const now = Date.now();
    const s = structuredClone(latest.current);
    M.settle(s, now);
    const o = M.createOrder(s, req, now);
    if (!M.dispatch(s, o.id, vehicleId, now)) return null;
    latest.current = s;
    send({ type: 'book', req, vehicleId, now });
    return o.id;
  }, []);

  const cancelOrder = useCallback(orderId => {
    const now = Date.now();
    const s = structuredClone(latest.current);
    if (!M.cancelOrder(s, orderId, now)) return false;
    latest.current = s;
    send({ type: 'cancelOrder', orderId, now });
    return true;
  }, []);

  const deliverOrder = useCallback((orderId, podReceiver) => {
    const now = Date.now();
    const s = structuredClone(latest.current);
    if (!M.deliverOrder(s, orderId, podReceiver, now)) return false;
    latest.current = s;
    send({ type: 'deliverOrder', orderId, podReceiver, now });
    return true;
  }, []);

  const setOrderEway = useCallback((orderId, ewayNo) => {
    send({ type: 'setOrderEway', orderId, ewayNo });
  }, []);

  const addVehicle = useCallback(input => {
    const s = structuredClone(latest.current);
    const v = M.addVehicle(s, input);
    if (!v) return null;
    latest.current = s;
    send({ type: 'addVehicle', input });
    return v;
  }, []);

  const setVehicleStatus = useCallback((vehicleId, nextStatus) => {
    send({ type: 'setVehicleStatus', vehicleId, nextStatus });
  }, []);

  const updateVehicleCity = useCallback((vehicleId, cityIdx) => {
    send({ type: 'updateVehicleCity', vehicleId, cityIdx });
  }, []);

  const addLead = useCallback(input => {
    const now = Date.now();
    const s = structuredClone(latest.current);
    const lead = M.addLead(s, input, now);
    latest.current = s;
    send({ type: 'addLead', input, now });
    return lead.id;
  }, []);

  const markLeadContacted = useCallback((leadId, status) => {
    send({ type: 'markLeadContacted', leadId, status });
  }, []);

  const importState = useCallback(nextState => {
    if (!M.isValidState(nextState)) return false;
    const norm = M.normalizeState(nextState);
    latest.current = norm;
    send({ type: 'replace', state: norm });
    return true;
  }, []);

  const reset = useCallback(() => {
    const fresh = M.seed();
    latest.current = fresh;
    send({ type: 'replace', state: fresh });
  }, []);

  const value = useMemo(() => ({
    state, simPaused, setSimPaused,
    createOrder, dispatchTruck, book, cancelOrder, deliverOrder, setOrderEway,
    addVehicle, setVehicleStatus, updateVehicleCity, addLead, markLeadContacted,
    importState, reset
  }), [
    state, simPaused, setSimPaused,
    createOrder, dispatchTruck, book, cancelOrder, deliverOrder, setOrderEway,
    addVehicle, setVehicleStatus, updateVehicleCity, addLead, markLeadContacted,
    importState, reset
  ]);

  return <FleetContext.Provider value={value}>{children}</FleetContext.Provider>;
}

export function useFleet() {
  const ctx = useContext(FleetContext);
  if (!ctx) throw new Error('useFleet must be used inside <FleetProvider>');
  return ctx;
}
