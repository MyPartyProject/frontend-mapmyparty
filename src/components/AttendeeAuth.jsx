import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useAuth } from "@/contexts/AuthContext";
import { apiFetch } from "@/config/api";
import { fetchSession, resetSessionCache } from "@/utils/auth";

export default function AttendeeAuth({ onSuccess, onGoogle, initialEmail = "", inline = false }) {
  const { login } = useAuth();
  const key = "attendeeOtp:" + (inline ? location.pathname : "auth");
  const [challenge] = useState(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(key));
      if (saved?.expires > Date.now() && (!initialEmail || initialEmail === saved.email)) return saved;
    } catch { /* A blocked storage area must not prevent sign-in. */ }
    return null;
  });
  const [email, setEmail] = useState(challenge?.email || initialEmail);
  const [sent, setSent] = useState(Boolean(challenge));
  const [code, setCode] = useState("");
  const [seconds, setSeconds] = useState(challenge ? Math.max(0, Math.ceil((challenge.retry - Date.now()) / 1000)) : 0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const otpInput = useRef(null);

  useEffect(() => {
    if (!seconds) return;
    const timer = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  async function submit(otp, resend = false) {
    if (pending.current || (otp && otp.length !== 6)) return;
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
        setSent(true);
        setCode("");
        setSeconds(result.data.resendAfterSeconds);
        try {
          sessionStorage.setItem(key, JSON.stringify({ email: address,
            retry: Date.now() + result.data.resendAfterSeconds * 1000,
            expires: Date.now() + result.data.expiresInSeconds * 1000 }));
        } catch { /* Optional reload recovery. */ }
        return;
      }
      try { sessionStorage.removeItem(key); } catch { /* Optional storage. */ }
      resetSessionCache();
      const session = await fetchSession(true);
      if (session?.user?.sessionScope !== "ATTENDEE" || session.user.id !== result.data.user.id) {
        throw new Error("Session could not be confirmed. Please request another code.");
      }
      await login(session);
      await onSuccess(session);
    } catch (err) {
      setError(err.data?.errorMessage || err.message || "Please try again.");
      if (err.retryAfter) setSeconds(err.retryAfter);
      if (otp) setCode("");
    } finally {
      pending.current = false;
      setBusy(false);
      requestAnimationFrame(() => otpInput.current?.focus());
    }
  }

  return (
    <div className="space-y-5 text-foreground">
      {(!inline || sent) && <div className="space-y-2 text-center">
        <h2 className="text-2xl font-bold tracking-tight">{sent ? "Check your email" : "Let’s get you to the party"}</h2>
        <p className="text-sm text-muted-foreground break-words">
          {sent ? <>Enter the six-digit code sent to <strong>{email}</strong>. It expires in 10 minutes.</> :
            "Sign in or create an account in one step."}
        </p>
      </div>}
      {!sent && <>
        <Button variant="outline" className="h-12 w-full rounded-xl gap-3" onClick={onGoogle} disabled={busy}>
          <span aria-hidden className="text-xl font-bold text-blue-500">G</span> Continue with Google
        </Button>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <hr className="flex-1"/>or<hr className="flex-1"/>
        </div>
      </>}
      <form className="space-y-4" onSubmit={event => {
        event.preventDefault();
        if (!sent || code.length === 6) submit(sent ? code : "");
      }}>
        {sent ? (
          <InputOTP ref={otpInput} maxLength={6} value={code} disabled={busy} autoFocus
            aria-label="Six-digit email code" inputMode="numeric" autoComplete="one-time-code"
            pattern="[0-9]*" onChange={setCode} onComplete={value => submit(value)}
            containerClassName="justify-center">
            <InputOTPGroup className="gap-1 sm:gap-2">
              {Array.from({ length: 6 }, (_, i) =>
                <InputOTPSlot key={i} index={i} className="rounded-lg border h-12 w-9 sm:w-11 text-xl"/>)}
            </InputOTPGroup>
          </InputOTP>
        ) : (
          <label className="block text-sm font-medium">Email address
            <Input type="email" required autoComplete="email" placeholder="you@example.com"
              className="mt-2 h-12 rounded-xl" value={email} disabled={busy}
              onChange={event => setEmail(event.target.value)}/>
          </label>
        )}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button className="w-full h-12 rounded-xl gap-2" disabled={busy || (sent && code.length !== 6)}>
          {sent ? "Verify & continue" : "Continue"}
          {busy ? <Loader2 className="h-4 w-4 animate-spin"/> : <ArrowRight className="h-4 w-4"/>}
        </Button>
      </form>
      {sent ? <div className="text-center">
        <Button variant="ghost" disabled={busy || seconds > 0} onClick={() => submit("", true)}>
          {seconds ? "Resend in " + seconds + "s" : "Resend code"}
        </Button>
        <Button variant="link" disabled={busy} onClick={() => {
          try { sessionStorage.removeItem(key); } catch { /* Optional storage. */ }
          setSent(false); setCode(""); setError(""); setSeconds(0);
        }}>Use a different email</Button>
      </div> : <p className="text-center text-xs leading-5 text-muted-foreground">
        By continuing, you agree to our <Link className="underline" to="/terms-conditions">Terms</Link> and{" "}
        <Link className="underline" to="/privacy-policy">Privacy Policy</Link>.
      </p>}
    </div>
  );
}
