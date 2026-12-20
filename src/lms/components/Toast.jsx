import React from 'react';
import { FaCheckCircle, FaExclamationCircle, FaInfoCircle, FaTimes } from 'react-icons/fa';
import { useLMS } from '../context/LMSContext';

const ToastStack = () => {
  const { toasts, dismissToast } = useLMS();
  if (!toasts.length) return null;

  return (
    <div className="lms-toast-stack">
      {toasts.map((t) => (
        <div key={t.id} className={`lms-toast ${t.type}`}>
          {t.type === 'success' && <FaCheckCircle color="#4ade80" />}
          {t.type === 'error' && <FaExclamationCircle color="#f87171" />}
          {t.type === 'info' && <FaInfoCircle color="#60a5fa" />}
          <span style={{ flex: 1 }}>{t.message}</span>
          <button
            onClick={() => dismissToast(t.id)}
            style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
          >
            <FaTimes />
          </button>
        </div>
      ))}
    </div>
  );
};

export default ToastStack;
