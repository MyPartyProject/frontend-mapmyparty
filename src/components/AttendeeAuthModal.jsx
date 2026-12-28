import { useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { buildUrl } from "@/config/api";
import { attendeeDestination, safeReturn } from "@/utils/attendeeAuth";
import AttendeeAuth from "./AttendeeAuth";

export default function AttendeeAuthModal() {
  const location = useLocation();
  const navigate = useNavigate();
  const opener = useRef(null);
  const dialog = useRef(null);
  const request = location.state?.attendeeAuth;

  const current = location.pathname + location.search + location.hash;
  const destination = safeReturn(request?.redirect) || current;
  const dismiss = () => navigate(-1);

  function startGoogle() {
    try {
      if (request.ticketQuantities) {
        sessionStorage.setItem("pendingBooking", JSON.stringify({
          returnUrl: current,
          ticketQuantities: request.ticketQuantities,
          timestamp: Date.now(),
        }));
      } else if (!request.retryGoogle) {
        sessionStorage.removeItem("pendingBooking");
      }
      if (!request.retryGoogle) sessionStorage.setItem("postAuthRedirect", destination);
    } catch (error) {
      // A booking needs storage to survive leaving the website for Google.
      if (request.ticketQuantities) throw error;
    }
    window.location.replace(buildUrl("/api/auth/google?intent=attendee"));
  }

  function finish() {
    if (dialog.current?.dataset.state !== "open") return;
    if (request.ticketQuantities) {
      navigate(current, { replace: true, state: { resumeTickets: request.ticketQuantities } });
    } else if (request.retryGoogle) {
      navigate(attendeeDestination(request.redirect), { replace: true });
    } else if (destination !== current) {
      navigate(destination, { replace: true });
    } else {
      dismiss();
    }
  }

  return (
    <Dialog open={Boolean(request)} onOpenChange={open => { if (!open && request) dismiss(); }}>
      <DialogContent
        ref={dialog}
        inert={request ? undefined : ""}
        overlayClassName="attendee-auth-backdrop z-[1000] bg-black/65 backdrop-blur-sm"
        className="attendee-auth-modal top-auto bottom-0 z-[1001] max-h-[95dvh] max-w-none translate-y-0 gap-4 overflow-y-auto overscroll-contain rounded-t-3xl border-border bg-card p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-white shadow-xl sm:bottom-auto sm:top-1/2 sm:max-w-[400px] sm:-translate-y-1/2 sm:rounded-3xl sm:p-6"
        onOpenAutoFocus={event => {
          opener.current = document.activeElement;
          const otp = event.currentTarget.querySelector('input[autocomplete="one-time-code"]');
          if (otp) {
            event.preventDefault();
            otp.focus();
          }
        }}
        onCloseAutoFocus={event => {
          event.preventDefault();
          if (!document.querySelector('[role="dialog"]')) opener.current?.focus({ preventScroll: true });
        }}
      >
        <AttendeeAuth
          initialEmail={request?.email}
          booking={Boolean(request?.ticketQuantities)}
          onGoogle={startGoogle}
          onSuccess={finish}
        />
      </DialogContent>
    </Dialog>
  );
}
