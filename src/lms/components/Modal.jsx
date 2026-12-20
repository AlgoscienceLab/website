import React, { useEffect } from 'react';
import { FaTimes } from 'react-icons/fa';

const Modal = ({ open, onClose, title, children, footer, size = 'default' }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="lms-modal-overlay" onClick={onClose}>
      <div
        className={`lms-modal ${size === 'large' ? 'large' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="lms-modal-header">
          <h3>{title}</h3>
          <button className="lms-icon-btn" onClick={onClose} aria-label="Close modal">
            <FaTimes />
          </button>
        </div>
        <div className="lms-modal-body">{children}</div>
        {footer && <div className="lms-modal-footer">{footer}</div>}
      </div>
    </div>
  );
};

export default Modal;
