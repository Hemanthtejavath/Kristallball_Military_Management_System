import React, { useState, useEffect } from 'react';

const Toast = ({ message, type = 'success', onClose, duration = 4000 }) => {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(onClose, 300);
    }, duration);
    return () => clearTimeout(timer);
  }, [duration, onClose]);

  if (!visible) return null;

  return (
    <div className={`toast ${type === 'success' ? 'toast-success' : 'toast-error'}`} id="toast-notification">
      {message}
    </div>
  );
};

export default Toast;
