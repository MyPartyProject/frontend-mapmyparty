export function isAttendeeSession(session) {
  const user = session?.user;
  return session?.isAuthenticated && user?.id && user.sessionScope === "ATTENDEE" &&
    user.role === "USER" && user.roles?.length === 1 && user.roles[0] === "USER";
}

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

export function attendeeDestination(redirect = "") {
  let saved = "";
  try {
    saved = sessionStorage.getItem("postAuthRedirect");
    sessionStorage.removeItem("postAuthRedirect");
  } catch { /* An unavailable storage area should not block a verified session. */ }
  return pendingBookingUrl() || safeReturn(redirect) || safeReturn(saved) || "/dashboard";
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
  try { sessionStorage.removeItem("pendingBooking"); } catch { /* Storage may be unavailable. */ }
  return "";
}
