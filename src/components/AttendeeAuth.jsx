import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";
import googleMark from "@/assets/google-mark.svg";
import { DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useAuth } from "@/contexts/AuthContext";
import { apiFetch } from "@/config/api";
import { fetchSession } from "@/utils/auth";
import { isAttendeeSession } from "@/utils/attendeeAuth";

const emailPattern = /^[a-z\d!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z\d!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z\d](?:[a-z\d-]*[a-z\d])?\.)+[a-z\d](?:[a-z\d-]*[a-z\d])?$/i;

const key = "attendeeOtp:auth";
const completeCode = /^[0-9]{6}$/;

function validateCodePaste(event) {
  const pasted = event.clipboardData.getData("text/plain");
  const { value, selectionStart, selectionEnd } = event.currentTarget;
  if (/[^0-9]/.test(pasted) || value.length - (selectionEnd - selectionStart) + pasted.length > 6) {
    event.preventDefault();
    event.stopPropagation();
  }
}

function clearChallenge() {
  try { sessionStorage.removeItem(key); } catch { /* Optional reload recovery. */ }
}

export default function AttendeeAuth({ onSuccess, onGoogle, initialEmail = "", booking }) {
  const { login } = useAuth();
  // Preserve the heading until the closing animation finishes.
  const [heading] = useState(booking ? "Sign in to book" : "Log in or sign up");
  const [challenge, setChallenge] = useState(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(key));
      if (saved?.expires > Date.now() && (!initialEmail || initialEmail === saved.email)) return saved;
    } catch { /* A blocked storage area must not prevent sign-in. */ }
    return null;
  });
  const [email, setEmail] = useState(challenge?.email || initialEmail);
  const sent = Boolean(challenge);
  const [code, setCode] = useState("");
  const [seconds, setSeconds] = useState(challenge ? Math.max(0, Math.ceil((challenge.retry - Date.now()) / 1000)) : 0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const mounted = useRef(false);
  const otpInput = useRef(null);
  const hasValidEmail = emailPattern.test(email.trim());
  const canSubmit = !busy && (sent ? completeCode.test(code) : hasValidEmail && seconds === 0);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    if (!challenge) return;
    const timer = setTimeout(() => {
      clearChallenge();
      setChallenge(null);
      setSeconds(0);
      setCode("");
      setError("Your code expired. Continue to request a new one.");
    }, challenge.expires - Date.now());
    return () => clearTimeout(timer);
  }, [challenge]);

  useEffect(() => {
    if (!seconds) return;
    const timer = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  async function submit(otp, resend = false) {
    if (pending.current || (otp && !completeCode.test(otp))) return;
    pending.current = true;
    setBusy(true);
    setError("");
    const address = email.trim().toLowerCase();
    const action = otp ? "verify" : resend ? "resend" : "send";
    try {
      const result = await apiFetch("auth/attendee/" + action + "-otp", {
        method: "POST", skipAuthRefresh: true,
        body: JSON.stringify({ email: address, ...(otp ? { otp } : {}) }),
      });
      if (!otp) {
        setEmail(address);
        const next = {
          email: address,
          retry: Date.now() + result.data.resendAfterSeconds * 1000,
          expires: Date.now() + result.data.expiresInSeconds * 1000,
        };
        setChallenge(next);
        setCode("");
        setSeconds(result.data.resendAfterSeconds);
        try {
          sessionStorage.setItem(key, JSON.stringify(next));
        } catch { /* Optional reload recovery. */ }
        return;
      }
      clearChallenge();
      const session = await fetchSession(true);
      if (!isAttendeeSession(session) || session.user.id !== result.data.user.id) {
        throw new Error("Session could not be confirmed. Please request another code.");
      }
      await login(session);
      if (mounted.current) onSuccess();
    } catch (err) {
      setError(err.status === 404 ? "Sign-in is temporarily unavailable. Please try again later."
        : err.data?.errorMessage || err.message || "Please try again.");
      if (err.retryAfter > 0) setSeconds(err.retryAfter);
      if (otp) setCode("");
    } finally {
      pending.current = false;
      setBusy(false);
      requestAnimationFrame(() => otpInput.current?.focus());
    }
  }

  return (
    <div className={sent ? "min-w-0 space-y-5 text-foreground" : "space-y-3 text-foreground"}>
      <div className={sent ? "space-y-2 text-left" : "space-y-1 text-center"}>
        <DialogTitle className={sent ? "pr-8 text-lg font-semibold leading-6 tracking-tight" : "px-8 text-balance text-xl font-bold"}>
          {sent ? "Check your email" : heading}
        </DialogTitle>
        <DialogDescription className={sent ? "text-sm leading-5 text-white/70" : "sr-only"}>
          {sent ? <>Enter the six-digit code we sent to <span className="block font-medium text-white [overflow-wrap:anywhere]">{email}</span></> :
            "Continue with Google or get a code by email."}
        </DialogDescription>
      </div>
      {!sent && <>
        <Button variant="outline" className="h-11 w-full rounded-xl gap-3 focus:border-white/25 focus-visible:ring-0 focus-visible:ring-offset-0" onClick={() => {
          try { onGoogle(); } catch { setError("Google sign-in is unavailable. Please use email."); }
        }} disabled={busy}>
          <img src={googleMark} alt="" width="20" height="20" className="shrink-0" />
          Continue with Google
        </Button>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <hr className="flex-1"/>or<hr className="flex-1"/>
        </div>
      </>}
      <form className={sent ? "space-y-4" : "space-y-3"} onSubmit={event => {
        event.preventDefault();
        if (canSubmit) submit(sent ? code : "");
      }}>
        {sent ? (
          <div className="space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 text-xs">
              <label htmlFor="attendee-email-code" className="font-medium">Verification code</label>
              <span className="text-white/60">Expires in 10 minutes</span>
            </div>
            <InputOTP id="attendee-email-code" ref={otpInput} maxLength={6} value={code} disabled={busy} autoFocus pushPasswordManagerStrategy="none"
              aria-label="Six-digit email code" inputMode="numeric" autoComplete="one-time-code"
              pattern="^[0-9]{0,6}$" onPasteCapture={validateCodePaste}
              onChange={value => { setCode(value); if (value) setError(""); }}
              containerClassName="w-full">
              <InputOTPGroup className="grid w-full grid-cols-6 gap-1.5 sm:gap-2">
                {Array.from({ length: 6 }, (_, i) =>
                  <InputOTPSlot key={i} index={i} className="h-11 w-full rounded-lg border border-white/20 bg-white/[0.04] text-base font-medium tabular-nums first:rounded-lg last:rounded-lg ring-pink-400"/>)}
              </InputOTPGroup>
            </InputOTP>
          </div>
        ) : (
          <label className="block text-sm font-medium">Email address
            <Input type="email" required autoComplete="email" placeholder="you@example.com"
              className="mt-1.5 h-11 rounded-xl placeholder:opacity-[0.65] focus:border-white/25 focus-visible:ring-0 focus-visible:ring-offset-0"
              value={email} disabled={busy}
              onChange={event => { setEmail(event.target.value); setError(""); setSeconds(0); }}/>
          </label>
        )}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button
          variant={null}
          className="h-11 w-full rounded-xl bg-[#EC4899] text-white hover:bg-[#DB2777] active:bg-[#BE185D]"
          disabled={!canSubmit}
        >
          {sent ? "Verify & continue" : seconds ? "Try again in " + seconds + "s" : "Continue"}
          {busy && <Loader2 className="h-4 w-4 animate-spin"/>}
        </Button>
      </form>
      {sent ? <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <Button variant="link" className="h-9 px-0 text-xs tabular-nums" disabled={busy || seconds > 0} onClick={() => submit("", true)}>
          {seconds ? "Resend in " + seconds + "s" : "Resend code"}
        </Button>
        <Button variant="link" className="h-9 px-0 text-xs" disabled={busy} onClick={() => {
          clearChallenge();
          setChallenge(null); setCode(""); setError(""); setSeconds(0);
        }}>Use a different email</Button>
      </div> : <p className="text-center text-[11px] leading-4 text-muted-foreground">
        By continuing, you agree to our <Link className="underline" to="/terms-conditions">Terms</Link> and{" "}
        <Link className="underline" to="/privacy-policy">Privacy Policy</Link>.
      </p>}
    </div>
  );
}
