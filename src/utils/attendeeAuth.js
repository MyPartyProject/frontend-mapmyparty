export const passwordless = import.meta.env.VITE_ATTENDEE_PASSWORDLESS_AUTH_ENABLED === "true";

export function safeReturn(path) {
  if (typeof path !== "string" || !path.startsWith("/") || /^\/[/\\]/.test(path)) return "";
  try {
    const url = new URL(path, window.location.origin);
    if (url.origin !== window.location.origin || url.pathname.startsWith("//")) return "";
    return url.pathname + url.search + url.hash;
  } catch {
    return "";
  }
}

export function pendingBookingUrl() {
  try {
    const pending = JSON.parse(sessionStorage.getItem("pendingBooking"));
    if (pending && Date.now() - pending.timestamp < 1800000 && pending.timestamp <= Date.now()) {
      const path = safeReturn(pending.returnUrl);
      if (path.startsWith("/events/")) {
        const url = new URL(path, window.location.origin);
        url.searchParams.set("resumeBooking", "true");
        return url.pathname + url.search + url.hash;
      }
    }
  } catch { /* Discard incomplete navigation state. */ }
  sessionStorage.removeItem("pendingBooking");
  return "";
}
