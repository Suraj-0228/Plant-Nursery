import React, { useState, useCallback, useEffect } from 'react';
import { CheckCircle2, AlertTriangle, HelpCircle, X, Info } from 'lucide-react';
import { ModalContext } from './contexts';

export const ModalProvider = ({ children }) => {
  const [modal, setModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    type: 'info', // 'success' | 'error' | 'info' | 'confirm'
    onConfirm: null,
    onCancel: null,
  });

  const [toasts, setToasts] = useState([]);

  const showPopup = useCallback(({ title, message, type = 'info', onConfirm = null, onCancel = null }) => {
    setModal({
      isOpen: true,
      title,
      message,
      type,
      onConfirm,
      onCancel,
    });
  }, []);

  const closePopup = useCallback(() => {
    setModal((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(({ title, message, type = 'success', duration = 3200 }) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-2), { id, title, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  }, []);

  useEffect(() => {
    if (!modal.isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (modal.type === 'confirm' && modal.onCancel) {
          modal.onCancel();
        }
        closePopup();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modal, closePopup]);

  const handleConfirm = () => {
    if (modal.onConfirm) {
      modal.onConfirm();
    }
    closePopup();
  };

  const handleCancel = () => {
    if (modal.onCancel) {
      modal.onCancel();
    }
    closePopup();
  };

  const getIcon = () => {
    switch (modal.type) {
      case 'success':
        return <CheckCircle2 className="h-12 w-12 text-emerald-500" />;
      case 'error':
        return <AlertTriangle className="h-12 w-12 text-error" />;
      case 'confirm':
        return <HelpCircle className="h-12 w-12 text-accent" />;
      default:
        return <Info className="h-12 w-12 text-primary" />;
    }
  };

  return (
    <ModalContext.Provider value={{ showPopup, closePopup, showToast }}>
      {children}

      {/* Non-blocking Toast Stack */}
      {toasts.length > 0 && (
        <div className="fixed bottom-5 right-5 z-[9998] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`pointer-events-auto p-4 rounded-2xl border shadow-xl glass-card flex items-start gap-3 animate-fade-in-up ${
                toast.type === 'error'
                  ? 'border-error/40 bg-base-100'
                  : toast.type === 'info'
                  ? 'border-primary/30 bg-base-100'
                  : 'border-emerald-500/40 bg-base-100'
              }`}
              role="status"
            >
              <div className="shrink-0 mt-0.5">
                {toast.type === 'error' ? (
                  <AlertTriangle className="h-5 w-5 text-error" />
                ) : toast.type === 'info' ? (
                  <Info className="h-5 w-5 text-primary" />
                ) : (
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                {toast.title && <p className="text-sm font-bold text-base-content font-heading">{toast.title}</p>}
                {toast.message && <p className="text-xs text-base-content/75 leading-relaxed">{toast.message}</p>}
              </div>
              <button
                onClick={() => dismissToast(toast.id)}
                className="btn btn-ghost btn-circle btn-xs text-base-content/50 hover:text-base-content"
                aria-label="Dismiss notification"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Central Modal Popup DOM */}
      {modal.isOpen && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md transition-all duration-300"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative p-6 sm:p-8 rounded-[32px] border border-base-300/40 bg-base-100 max-w-sm w-full shadow-2xl glass-card text-center space-y-5">
            {modal.type !== 'confirm' && (
              <button
                onClick={closePopup}
                className="absolute top-5 right-5 btn btn-ghost btn-circle btn-sm text-base-content/65 hover:bg-base-200"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            )}

            <div className="flex justify-center pt-2">
              <div className="p-3.5 rounded-full bg-primary/10 flex items-center justify-center">
                {getIcon()}
              </div>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-2xl font-extrabold text-base-content font-heading tracking-tight leading-tight">
                {modal.title}
              </h3>
              <p className="text-sm text-base-content/75 leading-relaxed">
                {modal.message}
              </p>
            </div>

            <div className="pt-2 flex flex-col gap-2.5">
              {modal.type === 'confirm' ? (
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={handleCancel}
                    className="btn btn-ghost hover:bg-base-200 h-11 rounded-xl text-sm font-semibold border border-base-300"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleConfirm}
                    className="btn btn-primary h-11 rounded-xl btn-premium text-sm font-semibold shadow-md"
                  >
                    Confirm
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleConfirm}
                  className="btn btn-primary w-full h-11 rounded-xl btn-premium text-sm font-semibold shadow-md"
                >
                  Okay
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </ModalContext.Provider>
  );
};
