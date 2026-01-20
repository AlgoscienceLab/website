import React from 'react';
import { FaWhatsapp } from 'react-icons/fa';
import './WhatsAppButton.css';

const PHONE = '8801859492439'; // +8801859492439 (E.164 without +)
const DEFAULT_MESSAGE = encodeURIComponent('Hello! I would like to chat about your services.');
const WA_URL = `https://wa.me/${PHONE}?text=${DEFAULT_MESSAGE}`;
const LABEL = 'WhatsApp';

const WhatsAppButton = () => {
  return (
    <a
      className="whatsapp-fab"
      href={WA_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Chat on ${LABEL}`}
      title={LABEL}
    >
      <span className="wa-icon" aria-hidden>
        <FaWhatsapp />
      </span>
      <span className="wa-text">{LABEL}</span>
    </a>
  );
};

export default WhatsAppButton;
