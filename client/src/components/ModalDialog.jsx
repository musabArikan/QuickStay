import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

const ModalDialog = ({
  open,
  onClose,
  title,
  subtitle,
  maxWidthClass = "max-w-lg",
  children,
}) => {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      if (open && onClose) onClose();
    };

    dialog.addEventListener("close", handleClose);

    // Mandatory fallback for browsers without native closedby="any" support (e.g. Safari)
    let handleBackdropClick = null;
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      handleBackdropClick = (event) => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const clickedInside =
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width;
        if (!clickedInside) {
          dialog.close();
        }
      };
      dialog.addEventListener("click", handleBackdropClick);
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
      if (handleBackdropClick) {
        dialog.removeEventListener("click", handleBackdropClick);
      }
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={title ? titleId : undefined}
      aria-label={!title ? "Dialog" : undefined}
      className={`w-full ${maxWidthClass} rounded-2xl bg-white text-slate-900 shadow-2xl border border-slate-200 overflow-hidden`}
    >
      <div className="flex flex-col max-h-[88dvh]">
        {title && (
          <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-200 bg-white">
            <div>
              <h2
                id={titleId}
                className="text-lg font-bold text-slate-900 tracking-tight"
              >
                {title}
              </h2>
              {subtitle && (
                <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close modal"
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}
        <div className="overflow-y-auto thin-scrollbar p-6">{children}</div>
      </div>
    </dialog>
  );
};

export default ModalDialog;
