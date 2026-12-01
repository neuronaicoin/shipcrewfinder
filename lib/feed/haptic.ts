'use client';
// Light haptic tick. Android: Vibration API. iPhone (iOS 18+ Safari / home-screen app): toggling a
// hidden native "switch" checkbox makes iOS play its system haptic; older iPhones simply do nothing.
let lbl: HTMLLabelElement | null = null;
export function haptic(ms = 8) {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator && navigator.vibrate(ms)) return;
    if (typeof document === 'undefined') return;
    if (!lbl) {
      lbl = document.createElement('label');
      lbl.setAttribute('aria-hidden', 'true');
      lbl.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none';
      const i = document.createElement('input');
      i.type = 'checkbox';
      i.setAttribute('switch', '');
      i.tabIndex = -1;
      lbl.appendChild(i);
      document.body.appendChild(lbl);
    }
    lbl.click();
  } catch {}
}
