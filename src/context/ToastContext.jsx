// Small status messages ("LD-20424 dispatched with EV 0812"), announced to screen readers.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const ToastContext = createContext(() => {});

export function ToastProvider({ children }) {
  const [toast, setToast] = useState({ message: '', visible: false });
  const timer = useRef();

  const show = useCallback(message => {
    setToast({ message, visible: true });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(t => ({ ...t, visible: false })), 3200);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className={`toast${toast.visible ? ' show' : ''}`} role="status">{toast.message}</div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
