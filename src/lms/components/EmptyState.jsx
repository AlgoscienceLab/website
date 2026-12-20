import React from 'react';
import { FaInbox } from 'react-icons/fa';

const EmptyState = ({ icon, title, description, actionLabel, onAction }) => {
  return (
    <div className="lms-empty">
      <div className="lms-empty-icon">{icon || <FaInbox />}</div>
      <h4>{title || 'No records yet'}</h4>
      <p>{description || 'Add your first item to get started.'}</p>
      {actionLabel && onAction && (
        <button className="lms-btn lms-btn-primary" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
};

export default EmptyState;
