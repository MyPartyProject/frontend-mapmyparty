import { safeReturn } from "@/utils/attendeeAuth";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Mail,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiFetch } from "@/config/api";
import OTPVerificationModal from "@/components/OTPVerificationModal";
import { useAuth } from "@/contexts/AuthContext";
import { requestPasswordReset } from "@/services/authService";
import { fetchSession, resetSessionCache } from "@/utils/auth";
import {
  PASSWORD_REQUIREMENTS_TEXT,
  isStrongPassword,
} from "@/utils/passwordRules";
import {
  PHONE_INPUT_PROPS,
  normalizeTenDigitPhoneNumber,
  sanitizeTenDigitPhoneInput,
} from "@/utils/phone";
import Logo from "../assets/android-chrome-192x192.png";

const EMPTY_LOGIN_FORM = {
  email: "",
  password: "",
};

const EMPTY_SIGNUP_FORM = {
  name: "",
  email: "",
  phone: "",
  password: "",
};

const AUTH_ERROR_MESSAGES = {
  attendee_unavailable: "Sign-in is temporarily unavailable. Please try again later.",
  work_login_required: "Use your organizer or staff login for this account.",
  google_auth_failed: "Google authentication failed. Please try again.",
  rate_limit: "Too many authentication attempts. Please wait a few minutes.",
  security_error: "Security verification failed. Please try again.",
};

const Auth = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const opened = useRef(false);
  const organizer = searchParams.get("type") === "organizer";
  const redirectTarget = safeReturn(searchParams.get("redirect"));
  const initialEmail = searchParams.get("email") || "";

  useEffect(() => {
    const error = searchParams.get("error");
    const reset = searchParams.get("reset") === "success";
    if (opened.current) return;
    if (error) toast.error(AUTH_ERROR_MESSAGES[error] || "Authentication failed. Please try again.");
    else if (reset) toast.success(organizer
      ? "Password updated. Sign in with your new password."
      : "Password updated. Continue with Google or email.");
    if (!organizer) {
      opened.current = true;
      // Give direct links a homepage history entry so Back dismisses the dialog.
      navigate("/", { replace: true });
      navigate("/", { state: { attendeeAuth: {
        email: initialEmail,
        redirect: redirectTarget || (error ? "" : "/dashboard"),
        retryGoogle: Boolean(error),
      } } });
      return;
    }
    if (!error && !reset) return;
    const next = new URLSearchParams(searchParams);
    for (const key of ["error", "message", "reset", "forgot"]) next.delete(key);
    next.set("mode", "login");
    navigate("/auth?" + next, { replace: true });
  }, [initialEmail, navigate, organizer, redirectTarget, searchParams]);

  if (organizer) {
    return <OrganizerAuth searchParams={searchParams} initialEmail={initialEmail}
      destination={redirectTarget || "/organizer/dashboard-v2"} />;
  }

  return null;
};

function OrganizerAuth({ searchParams, initialEmail, destination }) {
  const navigate = useNavigate();
  const { login: contextLogin } = useAuth();
  const [isLogin, setIsLogin] = useState(
    () => searchParams.get("mode") !== "signup",
  );
  const [isLoading, setIsLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(
    () => searchParams.get("forgot") === "true",
  );
  const [forgotPasswordSent, setForgotPasswordSent] = useState(false);

  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otpEmail, setOtpEmail] = useState("");

  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showSignupPassword, setShowSignupPassword] = useState(false);

  const [loginForm, setLoginForm] = useState({ ...EMPTY_LOGIN_FORM });
  const [signupForm, setSignupForm] = useState({ ...EMPTY_SIGNUP_FORM });
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState(initialEmail);

  useEffect(() => {
    setLoginForm({ ...EMPTY_LOGIN_FORM });
    setSignupForm({ ...EMPTY_SIGNUP_FORM });
    setShowLoginPassword(false);
    setShowSignupPassword(false);
  }, [isLogin]);

  const handleTabChange = (value) => {
    const nextIsLogin = value === "login";
    setIsLogin(nextIsLogin);

    if (!nextIsLogin) {
      setShowForgotPassword(false);
      setForgotPasswordSent(false);
    }
  };

  const handleLoginSubmit = async (event) => {
    event.preventDefault();

    const email = loginForm.email.trim();
    const password = loginForm.password;
    const role = "ORGANIZER";

    if (!email || !password) {
      toast.error("Please enter email and password");
      return;
    }

    try {
      setIsLoading(true);

      await apiFetch("auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password, role }),
      });

      resetSessionCache();
      const session = await fetchSession(true);

      if (!session?.isAuthenticated) {
        throw new Error("Login succeeded but session validation failed");
      }

      contextLogin(session);
      toast.success("Logged in successfully!");

      navigate(destination, { replace: true });
    } catch (error) {
      toast.error(error?.message || "Authentication failed");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignupSubmit = async (event) => {
    event.preventDefault();

    const role = "ORGANIZER";
    const name = signupForm.name.trim();
    const email = signupForm.email.trim();
    const phoneDigits = normalizeTenDigitPhoneNumber(signupForm.phone);
    const password = signupForm.password;

    if (!name || !email || !phoneDigits || !password) {
      toast.error("Please fill all fields");
      return;
    }

    if (!isStrongPassword(password)) {
      toast.error(PASSWORD_REQUIREMENTS_TEXT);
      return;
    }

    try {
      setIsLoading(true);

      await apiFetch("auth/send-signup-otp", {
        method: "POST",
        body: JSON.stringify({
          name,
          email,
          phone: phoneDigits,
          password,
          role,
        }),
      });

      setOtpEmail(email);
      setShowOtpModal(true);
      toast.success("Verification code sent to your email!");
    } catch (error) {
      toast.error(error?.message || "Authentication failed");
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPasswordSubmit = async (event) => {
    event.preventDefault();

    const email = forgotPasswordEmail.trim();
    if (!email) {
      toast.error("Please enter your email address");
      return;
    }

    try {
      setIsLoading(true);

      const response = await requestPasswordReset(
        email,
        "ORGANIZER",
      );

      setForgotPasswordSent(true);
      setLoginForm((current) => ({ ...current, email }));
      toast.success(
        response?.message || "Password reset email sent successfully",
      );
    } catch (error) {
      toast.error(error?.message || "Unable to send password reset email");
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpVerificationSuccess = async () => {
    setShowOtpModal(false);
    setOtpEmail("");

    resetSessionCache();
    const session = await fetchSession(true);

    if (!session?.isAuthenticated) {
      toast.error(
        "Signup succeeded but session validation failed. Please try logging in.",
      );
      return;
    }

    contextLogin(session);
    toast.success("Account created successfully!");
    navigate(destination, { replace: true });
  };

  const handleOtpModalClose = () => {
    setShowOtpModal(false);
  };

  const forgotPasswordDescription = "Send a secure reset link to the organizer account linked to this email.";

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-card text-foreground flex items-center justify-center p-3 sm:p-4">
      <Button
        variant="ghost"
        className="absolute top-4 left-4 h-9 rounded-xl border border-border/60 bg-card/70 px-3 text-sm text-muted-foreground hover:bg-card hover:text-foreground"
        onClick={() => navigate("/auth")}
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back
      </Button>

      <div className="w-full max-w-[22rem] sm:max-w-sm">
        <Card className="rounded-2xl border border-border/60 bg-card/85 shadow-[var(--shadow-elegant)] backdrop-blur">
          <CardHeader className="text-center pb-4 pt-5">
            <div className="flex items-center justify-center gap-2 mb-3.5">
              <div className="w-12 h-12 rounded-xl border border-border/60 bg-background/70 flex items-center justify-center">
                <img src={Logo} alt="MapMyParty" className="w-8 h-8" />
              </div>
            </div>
            <CardTitle className="text-2xl font-semibold text-foreground">
              Organizer Account
            </CardTitle>
            <CardDescription className="text-muted-foreground text-xs sm:text-sm mt-1">
              {isLogin
                ? "Welcome back! Sign in to continue"
                : "Create your account to get started"}
            </CardDescription>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <Tabs
              value={isLogin ? "login" : "signup"}
              onValueChange={handleTabChange}
              className="w-full"
            >
              <TabsList className="grid w-full grid-cols-2 mb-4 h-9 rounded-lg border border-border/60 bg-muted/80 p-1">
                <TabsTrigger
                  value="login"
                  className="rounded-md text-xs sm:text-sm font-medium text-muted-foreground data-[state=active]:bg-secondary data-[state=active]:text-secondary-foreground"
                >
                  Login
                </TabsTrigger>
                <TabsTrigger
                  value="signup"
                  className="rounded-md text-xs sm:text-sm font-medium text-muted-foreground data-[state=active]:bg-secondary data-[state=active]:text-secondary-foreground"
                >
                  Sign Up
                </TabsTrigger>
              </TabsList>

              <TabsContent value="login" className="space-y-3.5 mt-0">
                {showForgotPassword ? (
                  <div className="space-y-3.5">
                    <div className="rounded-xl border border-border/60 bg-background/70 p-3.5">
                      <div className="flex items-center gap-2 text-sm text-foreground font-medium">
                        <Mail className="h-4 w-4 text-accent light:text-accent-foreground" />
                        Password recovery
                      </div>
                      <p className="mt-2 text-xs sm:text-sm text-muted-foreground">
                        {forgotPasswordDescription}
                      </p>
                    </div>

                    {forgotPasswordSent ? (
                      <div className="space-y-3.5">
                        <div className="rounded-xl border border-accent/35 bg-accent/10 p-3.5 text-xs sm:text-sm text-accent light:text-accent-foreground">
                          If this email is registered, a reset link is on its
                          way. Use the newest link within 10 minutes.
                        </div>
                        <Button
                          type="button"
                          className="w-full h-9 text-sm font-medium bg-secondary text-secondary-foreground hover:bg-secondary/85"
                          onClick={() => setForgotPasswordSent(false)}
                        >
                          Send Another Link
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          className="w-full border border-border/50 bg-card/30 text-muted-foreground hover:bg-card hover:text-foreground"
                          onClick={() => {
                            setShowForgotPassword(false);
                            setForgotPasswordSent(false);
                          }}
                        >
                          Back to Login
                        </Button>
                      </div>
                    ) : (
                      <form
                        onSubmit={handleForgotPasswordSubmit}
                        className="space-y-3.5"
                      >
                        <div className="space-y-2">
                          <Label
                            htmlFor="forgot-email"
                            className="text-muted-foreground text-xs sm:text-sm font-medium"
                          >
                            Email
                          </Label>
                          <Input
                            id="forgot-email"
                            type="email"
                            placeholder="Enter your account email"
                            value={forgotPasswordEmail}
                            onChange={(event) =>
                              setForgotPasswordEmail(event.target.value)
                            }
                            className="h-9 border-border/60 bg-background/75 text-foreground placeholder:text-muted-foreground focus-visible:border-ring"
                          />
                        </div>
                        <Button
                          type="submit"
                          className="w-full h-9 text-sm font-medium bg-secondary text-secondary-foreground hover:bg-secondary/85"
                          disabled={isLoading}
                        >
                          {isLoading ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Sending Link...
                            </>
                          ) : (
                            "Send Reset Link"
                          )}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          className="w-full border border-border/50 bg-card/30 text-muted-foreground hover:bg-card hover:text-foreground"
                          onClick={() => {
                            setShowForgotPassword(false);
                            setForgotPasswordSent(false);
                          }}
                        >
                          Back to Login
                        </Button>
                      </form>
                    )}
                  </div>
                ) : (
                  <>
                    <form
                      onSubmit={handleLoginSubmit}
                      autoComplete="off"
                      className="space-y-3.5"
                    >
                      <div className="space-y-2">
                        <Label
                          htmlFor="email"
                          className="text-muted-foreground text-xs sm:text-sm font-medium"
                        >
                          Email
                        </Label>
                        <Input
                          id="email"
                          autoComplete="off"
                          autoCapitalize="none"
                          spellCheck={false}
                          type="email"
                          placeholder="Enter your email"
                          required
                          value={loginForm.email}
                          onChange={(event) =>
                            setLoginForm((current) => ({
                              ...current,
                              email: event.target.value,
                            }))
                          }
                          className="h-9 border-border/60 bg-background/75 text-foreground placeholder:text-muted-foreground focus-visible:border-ring"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label
                          htmlFor="password"
                          className="text-muted-foreground text-xs sm:text-sm font-medium"
                        >
                          Password
                        </Label>
                        <div className="relative">
                          <Input
                            id="password"
                            autoComplete="off"
                            autoCapitalize="none"
                            spellCheck={false}
                            type={showLoginPassword ? "text" : "password"}
                            placeholder="Enter your password"
                            required
                            value={loginForm.password}
                            onChange={(event) =>
                              setLoginForm((current) => ({
                                ...current,
                                password: event.target.value,
                              }))
                            }
                            className="h-9 pr-10 border-border/60 bg-background/75 text-foreground placeholder:text-muted-foreground focus-visible:border-ring"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="absolute right-0 top-0 h-full px-3 text-muted-foreground hover:text-foreground"
                            onClick={() =>
                              setShowLoginPassword((current) => !current)
                            }
                          >
                            {showLoginPassword ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </Button>
                        </div>
                      </div>

                      <div className="flex justify-end">
                        <Button
                          type="button"
                          variant="link"
                          className="h-auto p-0 text-xs sm:text-sm text-accent hover:text-accent/80 light:text-accent-foreground light:hover:text-accent-foreground/80"
                          onClick={() => {
                            setForgotPasswordEmail(loginForm.email.trim());
                            setShowForgotPassword(true);
                            setForgotPasswordSent(false);
                          }}
                        >
                          Forgot password?
                        </Button>
                      </div>

                      <Button
                        type="submit"
                        className="w-full h-9 text-sm font-medium bg-secondary text-secondary-foreground hover:bg-secondary/85"
                        disabled={isLoading}
                      >
                        {isLoading ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Signing In...
                          </>
                        ) : (
                          "Sign In"
                        )}
                      </Button>
                    </form>

                  </>
                )}
              </TabsContent>

              <TabsContent value="signup" className="space-y-3.5 mt-0">
                <form
                  onSubmit={handleSignupSubmit}
                  autoComplete="off"
                  className="space-y-3.5"
                >
                  <div className="space-y-2">
                    <Label
                      htmlFor="name"
                      className="text-muted-foreground text-xs sm:text-sm font-medium"
                    >
                      Full Name
                    </Label>
                    <Input
                      id="name"
                      autoComplete="off"
                      spellCheck={false}
                      placeholder="Enter your full name"
                      required
                      value={signupForm.name}
                      onChange={(event) =>
                        setSignupForm((current) => ({
                          ...current,
                          name: event.target.value,
                        }))
                      }
                      className="h-9 border-border/60 bg-background/75 text-foreground placeholder:text-muted-foreground focus-visible:border-ring"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label
                      htmlFor="signup-email"
                      className="text-muted-foreground text-xs sm:text-sm font-medium"
                    >
                      Email
                    </Label>
                    <Input
                      id="signup-email"
                      autoComplete="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      type="email"
                      placeholder="Enter your email"
                      required
                      value={signupForm.email}
                      onChange={(event) =>
                        setSignupForm((current) => ({
                          ...current,
                          email: event.target.value,
                        }))
                      }
                      className="h-9 border-border/60 bg-background/75 text-foreground placeholder:text-muted-foreground focus-visible:border-ring"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label
                      htmlFor="signup-phone"
                      className="text-muted-foreground text-xs sm:text-sm font-medium"
                    >
                      Phone Number
                    </Label>
                    <Input
                      id="signup-phone"
                      autoComplete="off"
                      {...PHONE_INPUT_PROPS}
                      placeholder="10 digit phone number"
                      required
                      value={signupForm.phone}
                      onChange={(event) =>
                        setSignupForm((current) => ({
                          ...current,
                          phone: sanitizeTenDigitPhoneInput(event.target.value),
                        }))
                      }
                      className="h-9 border-border/60 bg-background/75 text-foreground placeholder:text-muted-foreground focus-visible:border-ring"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label
                      htmlFor="signup-password"
                      className="text-muted-foreground text-xs sm:text-sm font-medium"
                    >
                      Password
                    </Label>
                    <div className="relative">
                      <Input
                        id="signup-password"
                        autoComplete="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        type={showSignupPassword ? "text" : "password"}
                        placeholder="Create a password"
                        required
                        value={signupForm.password}
                        onChange={(event) =>
                          setSignupForm((current) => ({
                            ...current,
                            password: event.target.value,
                          }))
                        }
                        className="h-9 pr-10 border-border/60 bg-background/75 text-foreground placeholder:text-muted-foreground focus-visible:border-ring"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 text-muted-foreground hover:text-foreground"
                        onClick={() =>
                          setShowSignupPassword((current) => !current)
                        }
                      >
                        {showSignupPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      {PASSWORD_REQUIREMENTS_TEXT}
                    </p>
                  </div>
                  <Button
                    type="submit"
                    className="w-full h-9 text-sm font-medium mt-1 bg-secondary text-secondary-foreground hover:bg-secondary/85"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Creating Account...
                      </>
                    ) : (
                      "Create Account"
                    )}
                  </Button>
                </form>

              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <OTPVerificationModal
          isOpen={showOtpModal}
          onClose={handleOtpModalClose}
          email={otpEmail}
          onVerificationSuccess={handleOtpVerificationSuccess}
          expiryMinutes={10}
        />
      </div>
    </div>
  );
}

export default Auth;
