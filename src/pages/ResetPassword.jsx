import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff, KeyRound, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { resetPasswordWithToken } from "@/services/authService";
import { PASSWORD_REQUIREMENTS_TEXT, isStrongPassword } from "@/utils/passwordRules";
import Logo from "../assets/android-chrome-192x192.png";

const normalizeUserType = (value) => {
  if (value === "user" || value === "organizer" || value === "social_media_agent") {
    return value;
  }

  return null;
};

const ResetPassword = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = (searchParams.get("token") || "").trim();
  const userType = normalizeUserType(searchParams.get("type"));
  const loginPath = userType === "social_media_agent" ? "/team/login"
    : userType === "organizer" ? "/auth?type=organizer" : "/auth";
  const [form, setForm] = useState({ password: "", confirmPassword: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");

  if (!token && loginPath === "/auth") return <Navigate to="/auth" replace />;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError("");

    if (!token) {
      setServerError("This reset link is missing a token. Please request a new password reset email.");
      return;
    }

    if (!isStrongPassword(form.password)) {
      setServerError(PASSWORD_REQUIREMENTS_TEXT);
      return;
    }

    if (form.password !== form.confirmPassword) {
      setServerError("Passwords do not match.");
      return;
    }

    try {
      setIsSubmitting(true);
      await resetPasswordWithToken({
        token,
        newPassword: form.password,
      });

      navigate(
        userType === 'social_media_agent' ? '/team/login?reset=success' : userType
          ? `/auth?mode=login&reset=success&type=${userType}`
          : "/auth?mode=login&reset=success",
        { replace: true }
      );
    } catch (error) {
      const message = error?.message || "Unable to reset password. Please request a new link.";
      setServerError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4 light:bg-surface">
      <Button
        variant="ghost"
        className="absolute top-6 left-6 text-gray-400 hover:text-white hover:bg-gray-900 rounded-lg light:text-muted-foreground light:hover:text-foreground light:hover:bg-surface"
        onClick={() => navigate(loginPath)}
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back
      </Button>

      <div className="w-full max-w-md">
        <Card className="border border-gray-800 bg-gray-900 shadow-xl light:border-border light:bg-surface">
          <CardHeader className="text-center pb-5 pt-6">
            <div className="flex items-center justify-center gap-2 mb-4">
              <div className="w-14 h-14 bg-gray-800 rounded-xl flex items-center justify-center border border-gray-700 light:bg-surface light:border-border">
                <img src={Logo} alt="MapMyParty" className="w-9 h-9" />
              </div>
            </div>
            <CardTitle className="text-3xl font-bold text-white light:text-foreground">Reset Password</CardTitle>
            <CardDescription className="text-gray-400 text-sm mt-1 light:text-muted-foreground">
              Choose a new password for your MapMyParty account.
            </CardDescription>
          </CardHeader>
          <CardContent className="px-6 pb-6">
            {!token ? (
              <div className="space-y-4 rounded-xl border border-red-500/20 bg-red-500/10 p-5">
                <div className="flex items-center gap-3 text-red-200 light:text-destructive">
                  <ShieldCheck className="h-5 w-5" />
                  <p className="text-sm font-medium">This reset link is invalid or incomplete.</p>
                </div>
                <p className="text-sm text-gray-300 light:text-muted-foreground">
                  Request a fresh password reset email from the login page and use the newest link.
                </p>
                <Button asChild className="w-full">
                  <Link to={loginPath}>Go to Login</Link>
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="rounded-xl border border-gray-800 bg-gray-950/60 p-4 text-sm text-gray-300 light:border-border light:bg-surface light:text-muted-foreground">
                  <div className="flex items-center gap-2 text-white font-medium light:text-foreground">
                    <KeyRound className="h-4 w-4 text-red-400 light:text-destructive" />
                    Password requirements
                  </div>
                  <p className="mt-2 text-gray-400 light:text-muted-foreground">{PASSWORD_REQUIREMENTS_TEXT}</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="new-password" className="text-gray-300 text-sm font-medium light:text-muted-foreground">
                    New password
                  </Label>
                  <div className="relative">
                    <Input
                      id="new-password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Create a new password"
                      value={form.password}
                      onChange={(event) =>
                        setForm((current) => ({ ...current, password: event.target.value }))
                      }
                      className="border-gray-700 bg-gray-800 text-white placeholder:text-gray-500 focus:border-red-500 pr-10 h-10 text-sm light:border-border light:bg-surface light:text-foreground light:placeholder:text-muted-foreground"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 text-gray-500 hover:text-gray-300 light:text-muted-foreground light:hover:text-muted-foreground"
                      onClick={() => setShowPassword((current) => !current)}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirm-password" className="text-gray-300 text-sm font-medium light:text-muted-foreground">
                    Confirm password
                  </Label>
                  <div className="relative">
                    <Input
                      id="confirm-password"
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="Re-enter your new password"
                      value={form.confirmPassword}
                      onChange={(event) =>
                        setForm((current) => ({ ...current, confirmPassword: event.target.value }))
                      }
                      className="border-gray-700 bg-gray-800 text-white placeholder:text-gray-500 focus:border-red-500 pr-10 h-10 text-sm light:border-border light:bg-surface light:text-foreground light:placeholder:text-muted-foreground"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 text-gray-500 hover:text-gray-300 light:text-muted-foreground light:hover:text-muted-foreground"
                      onClick={() => setShowConfirmPassword((current) => !current)}
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </Button>
                  </div>
                </div>

                {serverError ? (
                  <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-200 light:text-destructive">
                    {serverError}
                  </div>
                ) : null}

                <Button
                  type="submit"
                  className="w-full h-10 text-sm font-medium"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Updating Password...
                    </>
                  ) : (
                    "Update Password"
                  )}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  className="w-full text-gray-300 hover:text-white hover:bg-gray-800 light:text-muted-foreground light:hover:text-foreground light:hover:bg-surface"
                  onClick={() => navigate(loginPath)}
                >
                  Back to login
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ResetPassword;
