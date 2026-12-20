import React from 'react';
import Modal from './Modal';

const ConfirmDialog = ({ open, title, message, confirmLabel = 'Delete', onConfirm, onCancel }) => {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title || 'Confirm Action'}
      footer={
        <>
          <button className="lms-btn" onClick={onCancel}>
            Cancel
          </button>
          <button className="lms-btn lms-btn-danger" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </>
      }
    >
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.96rem' }}>
        {message || 'Are you sure you want to proceed? This action cannot be undone.'}
      </p>
    </Modal>
  );
};

export default ConfirmDialog;
