import { useEffect, useState } from 'react';

export function useKeyPress(targetKey: string): boolean {
  const [pressed, setPressed] = useState(false);

  useEffect(() => {
    // The physical key that is down. Its `key` can change before it is released: "A" and "?"
    // come up as "a" and "/" when Shift is let go first.
    let heldCode: string | null = null;
    const down = (e: KeyboardEvent) => {
      if (e.key !== targetKey) return;
      heldCode = e.code;
      setPressed(true);
    };
    const up = (e: KeyboardEvent) => {
      // macOS sends no keyup for keys that are released while Command is down.
      if (e.key === targetKey || e.key === 'Meta' || (heldCode && e.code === heldCode)) {
        heldCode = null;
        setPressed(false);
      }
    };
    // Releasing a key while another window has focus never reaches us, so
    // without this the hook reports the key as held forever.
    const release = () => setPressed(false);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', release);
    return () => {
      // The release of this key is not for the next one.
      setPressed(false);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', release);
    };
  }, [targetKey]);

  return pressed;
}
