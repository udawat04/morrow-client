type AuthEventListener = () => void;

let sessionExpiredListener: AuthEventListener | null = null;

export function setSessionExpiredListener(listener: AuthEventListener | null) {
  sessionExpiredListener = listener;
}

export function notifySessionExpired() {
  sessionExpiredListener?.();
}
