import { MMPLogoLoader } from "@/components/loading/LoadingStates";
import OrganizerPageSkeleton from "@/components/loading/OrganizerPageSkeleton";
import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { fetchOrganizerOnboardingStatus } from "@/services/organizerOnboardingService";
import { useOrganizerCompact } from "@/hooks/useOrganizerCompact";
import OrganizerMobile from "@/components/organizer/OrganizerMobile";
import OrganizerAccessGate from "@/components/organizer/OrganizerAccessGate";

const ProtectedRoute = ({ children, requiredRole = null, skipOrganizerOnboarding = false }) => {
  const location = useLocation();
  const { isAuthenticated, user, loading } = useAuth();
  const redirectTarget = `${location.pathname}${location.search}${location.hash}`;
  const [onboardingLoading, setOnboardingLoading] = useState(false);
  const [onboardingStatus, setOnboardingStatus] = useState(null);

  const normalizedRequiredRole = requiredRole?.toUpperCase() || null;
  const compactOrganizer = useOrganizerCompact();

  useEffect(() => {
    const shouldCheckOnboarding =
      isAuthenticated &&
      normalizedRequiredRole === "ORGANIZER" && user?.sessionScope !== "ATTENDEE" &&
      !skipOrganizerOnboarding &&
      !location.pathname.startsWith("/organizer/onboarding");

    if (!shouldCheckOnboarding) {
      setOnboardingStatus(null);
      setOnboardingLoading(false);
      return;
    }

    let isMounted = true;
    setOnboardingStatus(null);
    setOnboardingLoading(true);

    (async () => {
      try {
        const status = await fetchOrganizerOnboardingStatus({ userId: user?.id });
        if (isMounted) {
          setOnboardingStatus(status);
        }
      } catch (error) {
        if (isMounted) {
          setOnboardingStatus({
            hasOrganizerProfile: true,
            hasBankDetails: true,
            completed: true,
            fallbackError: error?.message || "Failed to verify organizer onboarding",
          });
        }
      } finally {
        if (isMounted) {
          setOnboardingLoading(false);
        }
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [isAuthenticated, location.pathname, normalizedRequiredRole, skipOrganizerOnboarding, user?.id, user?.sessionScope]);

  if (loading) {
    return <MMPLogoLoader />;
  }

  if (!isAuthenticated) {
    // Use dedicated login page for promoter/admin class routes.
    if (normalizedRequiredRole === "PROMOTER" || normalizedRequiredRole === "ADMIN") {
      return (
        <Navigate
          to={`/promoter/login?redirect=${encodeURIComponent(redirectTarget)}`}
          replace
        />
      );
    }

    return (
      <Navigate
        to={`/auth?type=${normalizedRequiredRole === "ORGANIZER" ? "organizer" : "user"}&redirect=${encodeURIComponent(redirectTarget)}`}
        replace
      />
    );
  }

  if (normalizedRequiredRole) {
    const userRole = (user?.role || "").toString().toUpperCase();
    // Promoter routes are the frontend surface for backend admin roles.
    const roleAliases = {
      PROMOTER: ["PROMOTER", "ADMIN", "SUPER_ADMIN"],
      ADMIN: ["PROMOTER", "ADMIN", "SUPER_ADMIN"],
      SUPER_ADMIN: ["SUPER_ADMIN"],
      USER: ["USER"],
      ORGANIZER: ["ORGANIZER"],
    };
    const acceptedRoles = roleAliases[normalizedRequiredRole] || [normalizedRequiredRole];

    const assignedRoles = user?.roles || [userRole];
    const matches = assignedRoles.some(role => acceptedRoles.includes(role));
    if (!matches && user?.sessionScope === "ATTENDEE" && normalizedRequiredRole === "ORGANIZER") {
      return <Navigate to={`/auth?type=organizer&redirect=${encodeURIComponent(redirectTarget)}`} replace />;
    }
    if (!matches) {
      console.warn(
        `Role mismatch: required one of [${acceptedRoles.join(", ")}], got "${userRole}"`
      );
      return <Navigate to="/" replace />;
    }
  }

  const requiresOrganizerOnboarding =
    normalizedRequiredRole === "ORGANIZER" &&
    !skipOrganizerOnboarding &&
    !location.pathname.startsWith("/organizer/onboarding");

  if (requiresOrganizerOnboarding && (onboardingLoading || onboardingStatus === null)) {
    return <OrganizerPageSkeleton />;
  }

  if (requiresOrganizerOnboarding && onboardingStatus && !onboardingStatus.completed) {
    if (compactOrganizer) return <OrganizerMobile setupRequired />;
    return (
      <Navigate
        to={`/organizer/onboarding?redirect=${encodeURIComponent(redirectTarget)}`}
        replace
      />
    );
  }

  if (normalizedRequiredRole === "ORGANIZER" && compactOrganizer) {
    return <OrganizerMobile setupRequired={location.pathname.replace(/\/+$/, "").toLowerCase() === "/organizer/onboarding"} />;
  }

  return children;
};

const ProtectedRouteWithAccess = (props) => {
  const { isAuthenticated, user, loading } = useAuth();
  if (!loading && isAuthenticated && props.requiredRole?.toUpperCase() === 'ORGANIZER'
      && (user?.roles || [user?.role]).includes('ORGANIZER')) {
    return <OrganizerAccessGate><ProtectedRoute {...props} /></OrganizerAccessGate>;
  }
  return <ProtectedRoute {...props} />;
};

export default ProtectedRouteWithAccess;
