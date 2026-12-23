import type { ReactElement } from 'react';
import { Modal, Toggle } from '@/components';
import { useSettingsStore } from '@/state';
import { ui } from '@/strings';

/** Props shared by the menu dialogs. */
interface DialogProps {
  readonly onClose: () => void;
}

/**
 * The settings dialog: motion, camera shake and damage numbers, each a big on/off switch.
 *
 * @param props - The dialog's props.
 * @param props.onClose - Called to close it.
 * @returns The dialog.
 */
export function SettingsDialog({ onClose }: DialogProps): ReactElement {
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const screenShake = useSettingsStore((state) => state.screenShake);
  const damageNumbers = useSettingsStore((state) => state.damageNumbers);
  const { setReducedMotion, setScreenShake, setDamageNumbers } = useSettingsStore.getState();
  return (
    <Modal title={ui.settings.title} closeLabel={ui.settings.close} onClose={onClose}>
      <div className="flex flex-col gap-2.5">
        <Toggle
          label={ui.settings.reducedMotion}
          hint={ui.settings.reducedMotionHint}
          checked={reducedMotion}
          onChange={setReducedMotion}
        />
        <Toggle
          label={ui.settings.screenShake}
          hint={ui.settings.screenShakeHint}
          checked={screenShake}
          onChange={setScreenShake}
        />
        <Toggle
          label={ui.settings.damageNumbers}
          hint={ui.settings.damageNumbersHint}
          checked={damageNumbers}
          onChange={setDamageNumbers}
        />
      </div>
    </Modal>
  );
}

/**
 * The how-to-play dialog: five short numbered steps.
 *
 * @param props - The dialog's props.
 * @param props.onClose - Called to close it.
 * @returns The dialog.
 */
export function HowToDialog({ onClose }: DialogProps): ReactElement {
  return (
    <Modal title={ui.howTo.title} closeLabel={ui.settings.close} onClose={onClose}>
      <ol className="flex flex-col gap-2.5">
        {ui.howTo.steps.map((step, index) => (
          <li
            key={step.title}
            className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/20 px-3 py-2.5"
          >
            <span className="grid h-10 w-10 flex-none place-items-center rounded-full border-2 border-[#7A4A08] bg-[radial-gradient(circle_at_35%_28%,#FFF1B0,#FFE27A_35%,#F2A91C)] pt-0.5 font-display text-xl text-gold-ink">
              {index + 1}
            </span>
            <span className="min-w-0">
              <span className="block font-display text-lg leading-tight">{step.title}</span>
              <span className="block text-sm leading-snug font-semibold text-muted">
                {step.text}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </Modal>
  );
}
