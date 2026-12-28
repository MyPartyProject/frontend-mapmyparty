import { useAuth } from "@/contexts/AuthContext";
import { fetchSession, resetSessionCache } from "@/utils/auth";
import { avatarOptions } from "@/utils/avatarOptions";
import { Input } from "@/components/ui/input";
import { ProfileSkeleton } from "@/components/loading/LoadingStates";
import { getInitials } from "@/utils/userInitials";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertCircle, Building2, Calendar, LifeBuoy, Mail, Phone, ShieldCheck, User } from "lucide-react";
import { apiFetch } from "@/config/api";
import { toast } from "sonner";

const formatDate = (value) => {
  if (!value) return "N/A";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "N/A";
  return date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
};



const roleLabel = (roles = []) => {
  if (!Array.isArray(roles) || roles.length === 0) return "Attendee";
  const first = roles[0]?.roles?.name || "USER";
  return first.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (m) => m.toUpperCase());
};

export default function AttendeeProfile() {
  const { login, user } = useAuth();
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [savingWhatsApp, setSavingWhatsApp] = useState(false);

  async function saveDetails(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const changes = {};
    for (const [key, raw] of fields) {
      const value = raw.trim();
      if (value !== (profile[key] || "") && (value || !["name", "phone"].includes(key))) changes[key] = value;
    }
    if (!Object.keys(changes).length) return;
    setSaving(true);
    try {
      const { data } = await apiFetch("user/profile", { method: "PUT", body: JSON.stringify(changes) });
      setProfile(data);
      resetSessionCache();
      await login(await fetchSession(true));
      toast.success("Profile saved");
    } catch (err) {
      toast.error(err.data?.errorMessage || err.message);
    } finally {
      setSaving(false);
    }
  }

  const saveWhatsAppPreference = async (enabled) => {
    setSavingWhatsApp(true);
    try {
      await apiFetch("/api/user/profile", { method: "PUT", body: JSON.stringify({ whatsAppNotification: enabled }) });
      setProfile((current) => ({ ...current, whatsAppNotification: enabled }));
      toast.success(enabled ? "WhatsApp alerts enabled" : "WhatsApp alerts disabled");
    } catch (err) {
      toast.error(err?.message || "Unable to update WhatsApp alerts");
    } finally {
      setSavingWhatsApp(false);
    }
  };

  const fetchProfile = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await apiFetch("/api/user/profile", { method: "GET" });
      const profileData = response?.data || response;

      if (!profileData || typeof profileData !== "object") {
        throw new Error("Invalid profile data");
      }

      setProfile(profileData);
    } catch (err) {
      console.error("Failed to fetch attendee profile:", err);
      setError(err?.message || "Failed to load profile");
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile, user?.id]);

  const organizers = useMemo(() => {
    const owned = Array.isArray(profile?.ownedOrganizers) ? profile.ownedOrganizers : [];
    const managed = profile?.managerOfOrganizer ? [profile.managerOfOrganizer] : [];
    const map = new Map();
    [...owned, ...managed].forEach((org) => {
      if (org?.id && !map.has(org.id)) map.set(org.id, org);
    });
    return Array.from(map.values());
  }, [profile]);

  if (loading) {
    return (
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <ProfileSkeleton />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-8 text-center">
          <AlertCircle className="h-8 w-8 text-red-300 mx-auto mb-3 light:text-destructive" />
          <p className="text-sm text-red-200 mb-4 light:text-destructive">{error || "Profile not found"}</p>
          <Button onClick={fetchProfile}>
            Retry
          </Button>
        </div>
      </div>
    );
  }

  const fullName = profile.name || "Attendee";
  const email = profile.email || "N/A";
  const phone = profile.phone || "N/A";
  const isVerified = Boolean(profile.isVerified);
  const attendeeRole = roleLabel(profile.user_roles);

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 text-white light:text-foreground">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">My Profile</h1>
        <p className="text-sm text-white/45 mt-1 light:text-muted-foreground">Attendee profile information</p>
      </div>

      <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5 sm:p-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between light:border-border light:bg-muted">
        <div>
          <p className="text-sm font-semibold text-white light:text-foreground">Account issue or profile access problem?</p>
          <p className="text-xs text-white/40 mt-1 light:text-muted-foreground">
            Open a support ticket for login, profile, technical, or account access issues.
          </p>
        </div>
        <Link to="/dashboard/support?sourceSurface=ATTENDEE_PROFILE&category=ACCOUNT_ACCESS">
          <Button className="h-9 text-sm">
            <LifeBuoy className="h-4 w-4" />
            Get support
          </Button>
        </Link>
      </div>

      <section className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5 sm:p-6 light:border-border light:bg-muted">
        <div className="flex flex-col sm:flex-row sm:items-start gap-5">
          <Avatar className="h-20 w-20 border border-white/20 light:border-border">
            <AvatarImage src={profile.avatar || undefined} alt={fullName} />
            <AvatarFallback className="profile-initials">
              {getInitials(fullName, email)}
            </AvatarFallback>
          </Avatar>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <h2 className="text-xl font-semibold truncate">{fullName}</h2>
              <Badge className="bg-white/10 text-white border border-white/15 light:bg-muted light:text-foreground light:border-border">{attendeeRole}</Badge>
              {isVerified && (
                <Badge className="bg-emerald-500/15 text-emerald-300 border border-emerald-500/20 light:text-success">
                  <ShieldCheck className="h-3 w-3 mr-1" />
                  Verified
                </Badge>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 text-sm">
              <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3 flex items-center gap-2 light:border-border light:bg-muted">
                <Mail className="h-4 w-4 text-white/50 light:text-muted-foreground" />
                <span className="text-white/80 truncate light:text-muted-foreground">{email}</span>
              </div>
              <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3 flex items-center gap-2 light:border-border light:bg-muted">
                <Phone className="h-4 w-4 text-white/50 light:text-muted-foreground" />
                <span className="text-white/80 light:text-muted-foreground">{phone}</span>
              </div>
              <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3 flex items-center gap-2 light:border-border light:bg-muted">
                <Calendar className="h-4 w-4 text-white/50 light:text-muted-foreground" />
                <span className="text-white/80 light:text-muted-foreground">Joined {formatDate(profile.createdAt)}</span>
              </div>
              <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3 flex items-center gap-2 light:border-border light:bg-muted">
                <User className="h-4 w-4 text-white/50 light:text-muted-foreground" />
                <label className="flex flex-1 items-start justify-between gap-3 text-white/80 light:text-muted-foreground">
                  <span>WhatsApp alerts<span className="block text-xs text-white/50 mt-1 light:text-muted-foreground">Booking details, event updates, reminders and refunds. Turn off anytime.</span></span>
                  <input type="checkbox" className="mt-1 h-4 w-4 accent-purple-500" checked={Boolean(profile.whatsAppNotification)} disabled={savingWhatsApp || !profile.phone} onChange={(event) => saveWhatsAppPreference(event.target.checked)} />
                </label>
              </div>
            </div>
          </div>
        </div>
      </section>

      <form key={profile.id + ":" + profile.updatedAt} onSubmit={saveDetails} className="space-y-4 rounded-2xl border border-border bg-card p-5 text-card-foreground">
        <h2 className="text-lg font-semibold">Contact and billing details</h2>
        <p className="text-sm text-muted-foreground">Save details for faster checkout. Your sign-in email stays the same.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {Object.entries({ name: "Full name", phone: "Phone", addressLine1: "Address", addressLine2: "Address line 2", city: "City", state: "State", pincode: "Pincode" }).map(([key, label]) =>
            <label className="text-sm" key={key}>{label}
              <Input name={key} className="mt-1" defaultValue={profile[key] || ""}
                minLength={key === "name" ? 2 : undefined}
                maxLength={key === "name" ? 120 : key === "phone" ? 10 : key === "pincode" ? 6 : undefined}
                inputMode={["phone","pincode"].includes(key) ? "numeric" : "text"}
                pattern={key === "phone" ? "[0-9]{10}" : key === "pincode" ? "[1-9][0-9]{5}" : undefined} />
            </label>)}
        </div>
        <fieldset className="flex flex-wrap gap-3">
          <legend className="mb-2 text-sm">Avatar</legend>
          {avatarOptions.map(option => <label key={option.id} className="cursor-pointer">
            <input type="radio" className="peer sr-only" name="avatar" value={option.url} defaultChecked={option.url === profile.avatar}/>
            <img src={option.url} alt={option.label} className="h-12 w-12 rounded-full peer-checked:ring-2 peer-checked:ring-primary peer-focus-visible:outline"/>
          </label>)}
        </fieldset>
        <Button disabled={saving}>{saving ? "Saving…" : "Save changes"}</Button>
      </form>
      {organizers.length > 0 && <section className="rounded-2xl border border-border p-5">
        <div className="flex items-center gap-2 mb-4">
          <Building2 className="h-4 w-4 text-white/60 light:text-muted-foreground" />
          <h3 className="text-base font-semibold">Organizer Associations</h3>
        </div>
        {organizers.length === 0 ? (
          <p className="text-sm text-white/50 light:text-muted-foreground">No organizer association found.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {organizers.map((org) => (
              <div key={org.id} className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-4 light:border-border light:bg-muted">
                <p className="font-medium text-white light:text-foreground">{org.name || "Unnamed Organizer"}</p>
                <p className="text-xs text-white/50 mt-1 light:text-muted-foreground">
                  {[org.address, org.state].filter(Boolean).join(", ") || "Location not available"}
                </p>
                <div className="mt-2">
                  <Badge
                    className={
                      org.isVerified
                        ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/20 light:text-success"
                        : "bg-amber-500/15 text-amber-300 border border-amber-500/20 light:text-warning"
                    }
                  >
                    {org.isVerified ? "Verified" : "Unverified"}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>}
    </div>
  );
}
