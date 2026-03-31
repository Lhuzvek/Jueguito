/**
 * Visibilidad del overlay de ayuda de controles (alpha).
 * Al ocultar con H se persiste en localStorage para no volver a mostrar al entrar al juego.
 */

const STORAGE_KEY = "agite.controlsHelpDismissed";

function readDismissed(): boolean {
  try {
    return globalThis.localStorage?.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

let visible = !readDismissed();
const listeners = new Set<() => void>();

export function getControlsHelpVisible(): boolean {
  return visible;
}

export function subscribeControlsHelp(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emit(): void {
  for (const fn of listeners) fn();
}

/** Toggle desde tecla H (input global). */
export function toggleControlsHelp(): void {
  visible = !visible;
  if (!visible) {
    try {
      globalThis.localStorage?.setItem(STORAGE_KEY, "1");
    } catch {
      /* ignore */
    }
  }
  emit();
}
