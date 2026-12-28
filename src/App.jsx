import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from "react-router-dom";
import Index from "./pages/Index";
import Events from "./pages/Events";
import EventDetail from "./pages/EventDetailNew";
import PaymentCheckout from "./pages/PaymentCheckout";
import BookingSuccess from "./pages/BookingSuccess";
import Auth from "./pages/Auth";
import Venues from './pages/Venues';
import VenuePage from './pages/VenuePage';
import { GuestVenueReservation } from './components/venues/VenueBooking';
import GoogleCallback from "./pages/GoogleCallback";
import ResetPassword from "./pages/ResetPassword";
import UserDashboard from "./pages/NewUserDashboard";
import Dashboard from "./components/dashboard/Dashboard";
import BrowseEvents from "./components/dashboard/BrowseEvents";
import MyBookings from "./pages/MyBookings";
import AttendeeProfile from "./pages/AttendeeProfile";
import DashboardSupport from "./pages/DashboardSupport";
import PromoterDashboard from "./pages/PromoterDashboard";
import TeamLogin from './pages/TeamLogin';
import TeamEvents from './pages/TeamEvents';
import MyTeams from './pages/MyTeams';
import TeamAccess from './components/team/TeamAccess';
import PromoterEventDetail from "./pages/PromoterEventDetail";
import PromoterOverview from "./components/promoter/PromoterOverview";
import PromoterOrganizers from "./components/promoter/PromoterOrganizers";
import PromoterOrganizerDetail from "./components/promoter/PromoterOrganizerDetail";
import PromoterEvents from "./components/promoter/PromoterEvents";
import PromoterAnalytics from "./components/promoter/PromoterAnalytics";
import PromoterLiveEvents from "./components/promoter/PromoterLiveEvents";
import PromoterLiveEventDetail from "./components/promoter/PromoterLiveEventDetail";
import PromoterUsers from "./components/promoter/PromoterUsers";
import PromoterUserDetail from "./components/promoter/PromoterUserDetail";
import PromoterBookings from "./components/promoter/PromoterBookings";
import PromoterPayouts from "./components/promoter/PromoterPayouts";
import PromoterReports from "./components/promoter/PromoterReports";
import PromoterBilling from "./components/promoter/PromoterBilling";
import PromoterBillingDetail from "./components/promoter/PromoterBillingDetail";
import PromoterPlatformConfig from "./components/promoter/PromoterPlatformConfig";
import CreateEvent from "./pages/CreateEvent.jsx";
import EventTypeSelection from "./pages/EventTypeSelection";
import NotFound from "./pages/NotFound";
import Profile from "./pages/Profile";
import PromoterProfile from "./pages/PromoterProfile";
import PromoterLogin from "./pages/PromoterLogin";
import OrganizerDashboard from "./pages/OrganizerDashboard";
import OrganizerSupport from "./pages/OrganizerSupport";
import EventAnalyticsPage from "./pages/EventAnalyticsPage";
import ProtectedRoute from "./components/ProtectedRoute";
import EventOverviewPage from "./pages/EventOverviewPage";
import ReceptionDetail from "./pages/ReceptionDetail";
import EntryAgent, { EntryAgentLogin } from './pages/EntryAgent';
import About from "./pages/About";
import HostEvents from "./pages/HostEvents";
import Contact from "./pages/Contact";
import Policies from "./pages/Policies";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsConditions from "./pages/TermsConditions";
import CookiePolicy from "./pages/CookiePolicy";
import RefundPolicy from "./pages/RefundPolicy";
import Footer from "./components/Footer";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import AttendeeAuthModal from "./components/AttendeeAuthModal";
import OrganizerOnboarding from "./pages/OrganizerOnboarding";
import PromoterSupport from "./pages/PromoterSupport";
import IntroLoader from "./components/IntroLoader/IntroLoader";

function AccountProfile() {
  const { user } = useAuth();
  if (user?.sessionScope === "ATTENDEE" || user?.role === "USER") {
    return <Navigate to="/dashboard/profile" replace />;
  }
  return <Profile />;
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      refetchOnWindowFocus: false,
      refetchOnMount: false,
    },
  },
});

const LANDING_PATHS = new Set(["/", "/landing/homepage"]);

const shouldOfferLandingIntro = () => {
  if (typeof window === "undefined") return false;

  const normalizedPath =
    window.location.pathname.replace(/\/+$/, "") || "/";
  return LANDING_PATHS.has(normalizedPath);
};

const PublicShell = ({ showLandingIntro, onIntroConsumed }) => (
  <IntroLoader enabled={showLandingIntro} onIntroConsumed={onIntroConsumed}>
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <div className="flex-1">
        <Outlet />
      </div>
      <Footer />
    </div>
  </IntroLoader>
);

const ScrollToTop = () => {
  const { pathname, hash } = useLocation();

  // Root scope includes portalled dialogs, but excludes the public event preview.
  useLayoutEffect(() => {
    const organizer = pathname.startsWith("/organizer/") && !/\/preview\/?$/.test(pathname);
    document.documentElement.toggleAttribute("data-organizer-ui", organizer);
    return () => document.documentElement.removeAttribute("data-organizer-ui");
  }, [pathname]);

  useEffect(() => {
    if (hash) return;

    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [pathname, hash]);

  return null;
};

const App = () => {
  const [landingIntroAvailable, setLandingIntroAvailable] = useState(
    shouldOfferLandingIntro,
  );
  const consumeLandingIntro = useCallback(() => {
    setLandingIntroAvailable(false);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <div className="app-theme promoter-theme min-h-screen bg-background text-foreground">
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <AuthProvider>
              <ScrollToTop />
              <Routes>
              <Route path="/venues" element={<Venues />} />
              <Route path="/venues/:organizerSlug/:venueSlug" element={<VenuePage />} />
              <Route path="/venue-reservations/:reference" element={<GuestVenueReservation />} />
              <Route path="/organizer/venues" element={<ProtectedRoute requiredRole="organizer"><OrganizerDashboard /></ProtectedRoute>} />
              <Route path="/organizer/venue-reservations" element={<ProtectedRoute requiredRole="organizer"><OrganizerDashboard /></ProtectedRoute>} />
              <Route path="/entry-agent/login" element={<EntryAgentLogin />} />
              <Route path="/entry-agent" element={<Navigate to="/entry-agent/events" replace />} />
              <Route path="/entry-agent/events" element={<EntryAgent />} />
              <Route path="/entry-agent/events/:eventId" element={<EntryAgent />} />
              <Route path="/organizer/entry-agents" element={<ProtectedRoute requiredRole="organizer"><OrganizerDashboard /></ProtectedRoute>} />
              <Route
                element={
                  <PublicShell
                    showLandingIntro={landingIntroAvailable}
                    onIntroConsumed={consumeLandingIntro}
                  />
                }
              >
                <Route path="/" element={<Index />} />
                <Route path="/landing/homepage" element={<Index />} />
                <Route path="/my-bookings" element={<Navigate to="/dashboard/bookings" replace />} />
                {/* <Route path="/events" element={<Events />} /> */}
                <Route path="/browse-events" element={<BrowseEvents showPublicHeader />} />
                <Route path="/events/:organizerSlug/:eventSlug" element={<EventDetail />} />
                <Route path="/events/:organizerSlug/:eventSlug/checkout" element={<PaymentCheckout />} />
                <Route path="/events/:organizerSlug/:eventSlug/overview" element={<EventOverviewPage />} />
                <Route path="/booking-success" element={
                  <ProtectedRoute>
                    <BookingSuccess />
                  </ProtectedRoute>
                } />
                <Route path="/about" element={<About />} />
                <Route path="/host-events" element={<HostEvents />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/policies" element={<Policies />} />
                <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                <Route path="/terms-conditions" element={<TermsConditions />} />
                <Route path="/cookie-policy" element={<CookiePolicy />} />
                <Route path="/refund-policy" element={<RefundPolicy />} />
                <Route path="/auth" element={<Auth />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/auth/google/callback" element={<GoogleCallback />} />
                <Route path="/organizer/dashboard/auth/google/callback" element={<GoogleCallback />} />
                <Route path="/promoter/login" element={<PromoterLogin />} />
              </Route>
              
              {/* Protected User Dashboard Routes */}
              <Route path="/dashboard" element={
                <ProtectedRoute requiredRole="user">
                  <UserDashboard />
                </ProtectedRoute>
              }>
                <Route index element={<Dashboard />} />
                <Route path="browse-events" element={<BrowseEvents />} />
                <Route path="bookings" element={<MyBookings />} />
                <Route path="profile" element={<AttendeeProfile />} />
                <Route path="support" element={<DashboardSupport />} />
                <Route path="*" element={<Dashboard />} />
              </Route>
              
              {/* Protected Organizer Routes */}
              <Route path="/organizer/dashboard" element={
                <ProtectedRoute requiredRole="organizer">
                  <OrganizerDashboard />
                </ProtectedRoute>
              } />

               <Route path="/organizer/profile" element={
                <ProtectedRoute requiredRole="organizer">
                  <OrganizerDashboard />
                </ProtectedRoute>
              } />

              <Route path="/organizer/myevents" element={
                <ProtectedRoute requiredRole="organizer">
                  <OrganizerDashboard />
                </ProtectedRoute>
              } />
              <Route path="/organizer/bookings" element={
                <ProtectedRoute requiredRole="organizer">
                  <OrganizerDashboard />
                </ProtectedRoute>
              } />
              <Route path="/organizer/analytics" element={
                <ProtectedRoute requiredRole="organizer">
                  <OrganizerDashboard />
                </ProtectedRoute>
              } />
              <Route path="/organizer/live" element={
                <ProtectedRoute requiredRole="organizer">
                  <OrganizerDashboard />
                </ProtectedRoute>
              } />
              <Route path="/organizer/reception" element={
                <ProtectedRoute requiredRole="organizer">
                  <OrganizerDashboard />
                </ProtectedRoute>
              } />
              <Route path="/organizer/food-beverages" element={
                <ProtectedRoute requiredRole="organizer">
                  <OrganizerDashboard />
                </ProtectedRoute>
              } />
              <Route path="/organizer/payouts" element={
                <ProtectedRoute requiredRole="organizer">
                  <OrganizerDashboard />
                </ProtectedRoute>
              } />
              <Route path="/organizer/payouts/:id" element={
                <ProtectedRoute requiredRole="organizer">
                  <OrganizerDashboard />
                </ProtectedRoute>
              } />
              <Route path="/organizer/support" element={
                <ProtectedRoute requiredRole="organizer">
                  <OrganizerSupport />
                </ProtectedRoute>
              } />
              <Route path="/organizer/events/:eventId/attendees" element={
                <ProtectedRoute requiredRole="organizer">
                  <OrganizerDashboard />
                </ProtectedRoute>
              } />
              <Route path="/organizer/events/:eventId/preview" element={
                <ProtectedRoute requiredRole="organizer">
                  <EventDetail />
                </ProtectedRoute>
              } />
              <Route path="/organizer/events/:eventId/refunds" element={
                <ProtectedRoute requiredRole="organizer">
                  <OrganizerDashboard />
                </ProtectedRoute>
              } />
              <Route path="/organizer/:organizerSlug/events/:eventSlug/analytics" element={
                <ProtectedRoute requiredRole="organizer">
                  <EventAnalyticsPage />
                </ProtectedRoute>
              } />
              {/* <Route path="/organizer/financial" element={
                <ProtectedRoute requiredRole="organizer">
                  <OrganizerDashboard />
                </ProtectedRoute>
              } /> */}
              <Route path="/organizer/reception/:id" element={
                <ProtectedRoute requiredRole="organizer">
                  <ReceptionDetail />
                </ProtectedRoute>
              } />
              <Route path="/organizer/live/:id" element={
                <ProtectedRoute requiredRole="organizer">
                  <OrganizerDashboard />
                </ProtectedRoute>
              } />
              <Route path="/organizer/dashboard-v2" element={<Navigate to="/organizer/dashboard" replace />} />
              <Route path="/organizer/onboarding" element={
                <ProtectedRoute requiredRole="organizer" skipOrganizerOnboarding>
                  <OrganizerOnboarding />
                </ProtectedRoute>
              } />
              <Route path="/organizer/select-event-type" element={
                <ProtectedRoute requiredRole="organizer" skipOrganizerOnboarding>
                  <EventTypeSelection />
                </ProtectedRoute>
              } />
              <Route path="/organizer/create-event" element={
                <ProtectedRoute requiredRole="organizer" skipOrganizerOnboarding>
                  <CreateEvent />
                </ProtectedRoute>
              } />
              
              <Route path="/team/login" element={<TeamLogin />} />
              <Route path="/team/events" element={<TeamAccess><TeamEvents /></TeamAccess>} />
              <Route path="/team/events/:eventId" element={<TeamAccess><TeamEvents /></TeamAccess>} />
              {/* Protected Promoter Routes */}
              <Route path="/promoter" element={
                <ProtectedRoute requiredRole="promoter">
                  <PromoterDashboard />
                </ProtectedRoute>
              }>
                <Route index element={<Navigate to="/promoter/overview" replace />} />
                <Route path="overview" element={<PromoterOverview />} />
                <Route path="my-teams" element={<TeamAccess owner><MyTeams /></TeamAccess>} />
                <Route path="organizers" element={<PromoterOrganizers />} />
                <Route path="organizers/:id" element={<PromoterOrganizerDetail />} />
                <Route path="events" element={<PromoterEvents />} />
                <Route path="events/:id" element={<PromoterEventDetail />} />
                <Route path="users" element={<PromoterUsers />} />
                <Route path="users/:id" element={<PromoterUserDetail />} />
                <Route path="bookings" element={<PromoterBookings />} />
                <Route path="payouts" element={<PromoterPayouts />} />
                <Route path="live" element={<PromoterLiveEvents />} />
                <Route path="live/:id" element={<PromoterLiveEventDetail />} />
                <Route path="analytics" element={<PromoterAnalytics />} />
                <Route path="reports" element={<PromoterReports />} />
                <Route path="billing" element={<PromoterBilling />} />
                <Route path="billing/:slug" element={<PromoterBillingDetail />} />
                <Route path="support" element={<PromoterSupport />} />
                <Route path="platform-config" element={<PromoterPlatformConfig />} />
                <Route path="profile" element={<PromoterProfile />} />
              </Route>
              <Route path="/promoter/dashboard" element={
                <ProtectedRoute requiredRole="promoter">
                  <Navigate to="/promoter/overview" replace />
                </ProtectedRoute>
              } />
              <Route path="/promoter/event/:id" element={
                <ProtectedRoute requiredRole="promoter">
                  <PromoterEventDetail />
                </ProtectedRoute>
              } />
              {/* Protected Profile Routes */}
              <Route path="/profile" element={
                <ProtectedRoute>
                  <AccountProfile />
                </ProtectedRoute>
              } />
              
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
              <AttendeeAuthModal />
            </AuthProvider>
          </BrowserRouter>
        </TooltipProvider>
      </div>
    </QueryClientProvider>
  );
};

export default App;
