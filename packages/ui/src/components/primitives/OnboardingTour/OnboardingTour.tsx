import { useMessages } from '@lib/i18n/context';
import { onboardingTourText } from '@lib/i18n/messages';
import { driver, type Config, type DriveStep } from 'driver.js';
import { useEffect, useRef } from 'react';
import 'driver.js/dist/driver.css';

export interface OnboardingTourProps {
  /** Ordered tour steps, each targeting an element with content. Read when the tour starts. */
  steps: DriveStep[];
  /** Start the tour when true; stops/resets when false. */
  run?: boolean;
  /** Driver.js config overrides (animation, labels, behavior). Read when the tour starts. */
  options?: Config;
  /** Called when the user closes or completes the tour. */
  onClose?: () => void;
}

export function OnboardingTour({ steps, run = true, options, onClose }: OnboardingTourProps) {
  const t = useMessages('onboardingTour', onboardingTourText);
  // Most apps write them inline: starting again on each render would take the user back to step 1.
  const latest = useRef({ steps, options, onClose, t });
  useEffect(() => {
    latest.current = { steps, options, onClose, t };
  });

  const isRunning = run && steps.length > 0;
  useEffect(() => {
    if (!isRunning) return undefined;
    const { current } = latest;
    const text = current.t;
    let isStopped = false;
    const previous = document.activeElement as HTMLElement | null;
    const instance = driver({
      steps: current.steps,
      animate: !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
      nextBtnText: text.next,
      prevBtnText: text.previous,
      doneBtnText: text.done,
      progressText: text.progress('{{current}}', '{{total}}'),
      ...current.options,
      onPopoverRender: (popover, context) => {
        popover.closeButton.setAttribute('aria-label', text.close);
        current.options?.onPopoverRender?.(popover, context);
      },
      onDestroyed: (...args) => {
        current.options?.onDestroyed?.(...args);
        // Not when the app stopped the tour itself.
        if (isStopped) return;
        latest.current.onClose?.();
        if (previous?.isConnected) previous.focus();
      },
    });
    instance.drive();
    return () => {
      isStopped = true;
      instance.destroy();
    };
  }, [isRunning]);

  return null;
}
