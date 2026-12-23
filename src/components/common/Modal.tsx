import { useEffect, useRef } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { RoundButton } from './GameButton';
import { CloseIcon } from './Icons';

/** Props for `Modal`. */
interface ModalProps {
  /** The ribbon title. */
  readonly title: string;
  readonly children: ReactNode;
  /** Called when the player closes the dialog (close button, Escape, or a tap outside). */
  readonly onClose: () => void;
  /** Accessible name for the close button. */
  readonly closeLabel: string;
}

/**
 * A centred dialog over a dimmed screen. It takes focus when it opens, closes on Escape or a tap on
 * the dimmed area, and slides in unless the player asked for reduced motion.
 *
 * @param props - The dialog's props.
 * @param props.title - The ribbon title.
 * @param props.children - The dialog body.
 * @param props.onClose - Called to close.
 * @param props.closeLabel - Accessible name for the close button.
 * @returns The dialog.
 */
export function Modal({ title, children, onClose, closeLabel }: ModalProps): ReactElement {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    panel.current?.focus();
    /**
     * Closes on Escape.
     *
     * @param event - The key event.
     */
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);
  return (
    <div
      className="absolute inset-0 z-30 grid place-items-center bg-glass-deep/80 px-4"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative w-full max-w-[400px] animate-[popIn_0.32s_cubic-bezier(0.16,1,0.3,1)_both] rounded-2xl border border-white/15 bg-gradient-to-b from-glass-top to-glass px-4 pt-9 pb-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_14px_30px_rgba(0,0,0,0.55)] outline-none motion-reduce:animate-none"
      >
        <h2 className="absolute -top-5 left-1/2 -translate-x-1/2 rounded-xl bg-gradient-to-b from-gold-light to-gold px-7 pt-1.5 pb-1 font-display text-2xl whitespace-nowrap text-gold-ink shadow-[inset_0_2px_0_rgba(255,255,255,0.7),inset_0_-3px_0_rgba(150,80,0,0.35),0_5px_10px_rgba(0,0,0,0.45)]">
          {title}
        </h2>
        <div className="absolute -top-4 -right-3">
          <RoundButton
            label={closeLabel}
            tone="red"
            onClick={onClose}
            className="!h-[44px] !w-[44px]"
          >
            <CloseIcon className="h-5 w-5" />
          </RoundButton>
        </div>
        {children}
      </div>
    </div>
  );
}
