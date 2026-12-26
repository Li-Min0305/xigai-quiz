import { useEffect } from 'react';
import { createPortal } from 'react-dom';

export default function ActionSheet({
  open,
  onClose,
  title,
  subtitle,
  actions = [],
  children,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const cancelAction = actions.find((a) => a.variant === 'cancel');
  const mainActions = actions.filter((a) => a.variant !== 'cancel');

  return createPortal(
    <div
      className="ios-sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title || '操作菜单'}
      onClick={onClose}
    >
      <div
        className="ios-sheet-panel"
        onClick={(e) => e.stopPropagation()}
      >
        {(title || subtitle) && (
          <div className="ios-sheet-header">
            {title && <h3 className="ios-sheet-title">{title}</h3>}
            {subtitle && <p className="ios-sheet-subtitle">{subtitle}</p>}
          </div>
        )}

        {children && <div className="ios-sheet-body">{children}</div>}

        {mainActions.length > 0 && (
          <div className="ios-sheet-actions">
            {mainActions.map((action, idx) => {
              const variant = action.variant || 'secondary';
              return (
                <button
                  key={`${action.label}-${idx}`}
                  type="button"
                  className={`ios-sheet-btn ios-sheet-btn-${variant}`}
                  onClick={() => action.onClick?.()}
                >
                  <span className="ios-sheet-btn-label">{action.label}</span>
                  {action.sublabel && (
                    <span className="ios-sheet-btn-sublabel">{action.sublabel}</span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {cancelAction && (
          <button
            type="button"
            className="ios-sheet-btn ios-sheet-btn-cancel"
            onClick={() => (cancelAction.onClick ? cancelAction.onClick() : onClose?.())}
          >
            {cancelAction.label || '取消'}
          </button>
        )}
      </div>
    </div>,
    document.body
  );
}
