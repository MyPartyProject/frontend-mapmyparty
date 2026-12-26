import { EventCardSkeleton } from "@/components/loading/LoadingStates";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import EventCard from "@/components/EventCard";
import { Button } from "@/components/ui/button";
import { venueRequest } from "@/services/venueService";

const formatDate = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });

function EventGroup({ title, events, organizerSlug }) {
  const [limit, setLimit] = useState(4);
  if (!events.length) return null;
  return (
    <div className="space-y-4">
      <h3 className="text-xl font-semibold tracking-tight">{title}</h3>
      <div className="venue-events-grid">
        {events.slice(0, limit).map(event => (
          <EventCard key={event.id} organizerSlug={organizerSlug} eventSlug={event.slug}
            title={event.title} date={event.startDate ? formatDate.format(new Date(event.startDate)) : "Date to be announced"}
            location={event.location || "Location to be announced"} image={event.flyerImage} category={event.category} />
        ))}
      </div>
      {events.length > limit && <Button variant="outline" aria-label={`Show more events: ${title}`} onClick={() => setLimit(count => count + 4)}>Show more events</Button>}
    </div>
  );
}

export default function VenueEvents({ venue }) {
  const { data, error, refetch, isLoading } = useQuery({
    queryKey: ["venue-events", venue.id],
    queryFn: () => venueRequest(`public/venues/${venue.id}/events`),
  });
  if (isLoading) return <EventCardSkeleton count={3} />;
  if (!error && !data?.atVenue.length && !data?.otherEvents.length) return null;
  return (
    <section id="venue-events" aria-labelledby="venue-events-title" className="space-y-6">
      <h2 id="venue-events-title" className="text-2xl font-semibold tracking-tight">Events</h2>
      {error && <div role="alert">Unable to load events. <Button variant="outline" onClick={() => refetch()}>Retry</Button></div>}
      {data && (
        <div className="space-y-10">
          <EventGroup title="At this venue" events={data.atVenue} organizerSlug={venue.organizer.slug} />
          <EventGroup title={`More from ${venue.organizer.name}`} events={data.otherEvents} organizerSlug={venue.organizer.slug} />
        </div>
      )}
    </section>
  );
}
