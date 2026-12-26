import { EventCardSkeleton } from "@/components/loading/LoadingStates";
import { useEffect, useRef, useState } from "react";
import { Search, MapPin, Store, X, ArrowUpRight } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Link } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { venueRequest, venuePath } from "@/services/venueService";
import Header from "@/components/Header";
import "@/styles/venue-discovery.css";

const quickTypes = ["Bar", "Rooftop", "Lounge", "Club"];
const majorCities = ["Mumbai", "Delhi", "Bengaluru", "Hyderabad", "Chennai", "Kolkata"];
const emptyFilters = { q: "", city: "", type: "" };

function FilterSelect({ label, icon: Icon, allLabel, value, options, onChange, className }) {
  return (
    <div className={`discovery-field discovery-select ${className}`}>
      <Select value={value ? `option:${value}` : "all"} onValueChange={key => onChange(key === "all" ? "" : key.slice(7))}>
        <SelectTrigger aria-label={label} className="discovery-trigger [&>span]:line-clamp-none">
          <Icon size={16} aria-hidden="true" />
          <span className="min-w-0 flex-1 text-left">
            <span className="discovery-label">{label}</span>
            <SelectValue className="block truncate" />
          </span>
        </SelectTrigger>
        <SelectContent align="start" sideOffset={4} collisionPadding={12} className="discovery-menu">
          <SelectItem value="all">{allLabel}</SelectItem>
          {options.map(option => <SelectItem key={option} value={`option:${option}`}>{option}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}

export default function Venues() {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(emptyFilters);
  const [page, setPage] = useState(1);
  const searchInput = useRef(null);
  useEffect(() => {
    if (search === filters.q) return;
    const timer = setTimeout(() => {
      setFilters(current => ({ ...current, q: search }));
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, filters.q]);

  const { data, error, isFetching, isPlaceholderData } = useQuery({
    queryKey: ["venue-directory", filters, page],
    queryFn: ({ signal }) => venueRequest(`public/venues?${new URLSearchParams({
      ...filters, page, limit: 6, includeFilters: true,
    })}`, "GET", undefined, undefined, { signal }),
    placeholderData: keepPreviousData,
    retry: false,
  });
  const cityOptions = new Map(majorCities.map(city => [city.toLowerCase(), city]));
  for (const city of data?.filterOptions?.cities ?? []) {
    const key = city.toLowerCase();
    if (!cityOptions.has(key)) cityOptions.set(key, city);
  }
  const types = [...new Map([...(data?.filterOptions?.types ?? []), ...quickTypes].map(type => [type.toLowerCase(), type])).values()]
    .sort((a, b) => a.localeCompare(b));
  const changeFilter = (key, value) => {
    setFilters(current => ({ ...current, [key]: value, q: search }));
    setPage(1);
  };
  const changePage = next => {
    setPage(next);
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  const results = isPlaceholderData ? undefined : data;
  return (
    <>
      <Header forceMainHeader />
      <div className="venue-page min-h-screen bg-background text-foreground">
      <main className="venue-discovery">
        <div className="mx-auto max-w-[1280px] px-[20px] pb-[80px] pt-[32px] sm:px-[32px] sm:pt-[56px] lg:px-[40px]">
          <header className="mx-auto mb-[40px] max-w-[896px] text-center sm:mb-[48px]">
            <h1 className="text-[37.6px] font-bold leading-[1.08] tracking-[-0.02em] sm:text-[48px] lg:text-[56px]">Find your next favourite place.</h1>
            <p className="mt-[14px] text-[14px]/[20px] text-[var(--muted-ink)] sm:mt-[16px] sm:text-[16px]/6">Explore local venues. Request a table with no booking fee.</p>
          </header>
          <section aria-label="Search and filter venues" className="mx-auto mb-[40px] max-w-[896px] sm:mb-[48px]">
            <div className="discovery-search flex flex-col rounded-2xl p-[8px] md:flex-row md:items-center md:rounded-full md:p-[6px]">
              <div className="discovery-field flex-1">
                <Search size={16} aria-hidden="true" />
                <label className="min-w-0 flex-1">
                  <span className="discovery-label">Search venue or area</span>
                  <input ref={searchInput} className="w-full truncate bg-transparent text-[14px]/[20px]" placeholder="Delhi..." autoComplete="off" value={search} onChange={e => setSearch(e.target.value)} />
                </label>
                {search && <button type="button" aria-label="Clear search" className="rounded-full p-[4px]" onClick={() => { setSearch(""); searchInput.current?.focus(); }}><X size={14} /></button>}
              </div>
              <FilterSelect icon={MapPin} label="City" allLabel="All Cities" value={filters.city} options={[...cityOptions.values()]} onChange={value => changeFilter("city", value)} className="md:w-[192px] lg:w-[208px]" />
              <FilterSelect icon={Store} label="Venue type" allLabel="All Types" value={filters.type} options={types} onChange={value => changeFilter("type", value)} className="md:w-[208px] lg:w-[224px]" />
            </div>
            <div role="group" aria-label="Quick category filter" className="mt-[16px] flex gap-[8px] overflow-x-auto pb-[4px] sm:justify-center [scrollbar-width:none]">
              {["", ...quickTypes].map(type => (
                <button key={type} type="button" className="discovery-pill shrink-0 rounded-full px-[14px] py-[6px] text-[12px]/[16px] font-medium" aria-pressed={filters.type === type} onClick={() => changeFilter("type", type)}>{type || "All"}</button>
              ))}
            </div>
          </section>
          <section aria-label="Venues list" aria-busy={isFetching} className="mx-auto max-w-[1152px]">
            {isFetching && !results && <EventCardSkeleton />}
            {error && <p role="alert" className="py-[40px] text-center">{error.message}</p>}
            <div className="grid grid-cols-1 gap-[24px] md:grid-cols-2 lg:grid-cols-3">
              {results?.items.map(venue => {
                const cover = venue.media.find(m => m.kind === "DESKTOP") || venue.media.find(m => ["MOBILE", "TABLET"].includes(m.kind));
                return (
                  <Link key={venue.id} to={venuePath(venue)} className="discovery-card flex min-w-0 flex-col overflow-hidden rounded-[20px]">
                    <div className="discovery-cover aspect-[16/10] overflow-hidden">
                      {cover?.url && <img src={cover.url} alt="" loading="lazy" className="h-full w-full object-cover" />}
                    </div>
                    <div className="flex-1 break-words px-[24px] pb-[16px] pt-[12px]">
                      <span className="block text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--category)]">{venue.type}</span>
                      <h2 className="mt-[4px] text-[22.72px] font-bold leading-snug tracking-[-0.01em] sm:text-[24px]">{venue.name}</h2>
                      <p className="mt-[4px] text-[13px] text-[var(--muted-ink)]">{[venue.area, venue.city].filter(Boolean).join(", ")}</p>
                    </div>
                    <div className="mx-[24px] mb-[20px] mt-[4px] flex items-center justify-between border-t border-[var(--line)] pt-[14px] text-[12px]/[16px] font-medium tracking-wide">
                      ₹0 booking fee <span className="discovery-arrow grid size-[32px] place-items-center rounded-full"><ArrowUpRight size={14} aria-hidden="true" /></span>
                    </div>
                  </Link>
                );
              })}
            </div>
            {results?.total === 0 && <div className="mx-auto max-w-[448px] py-[80px] text-center">
              <h2 className="mb-[8px] text-[24px]">No matching venues</h2>
              <p className="mb-[24px] text-[14px]/[20px] text-[var(--muted-ink)]">Try clearing your search or switching city and venue filters.</p>
              <button type="button" className="discovery-control rounded-full px-[20px] py-[10px] text-[12px]/[16px]" onClick={() => { setSearch(""); setFilters(emptyFilters); setPage(1); }}>Reset filters</button>
            </div>}
          </section>
          {results?.total > 0 && <nav aria-label="Venue pagination" className="mt-[56px] flex items-center justify-center gap-[16px]">
            <button type="button" className="discovery-control" disabled={page <= 1} onClick={() => changePage(page - 1)}>Previous</button>
            <span className="px-[8px] text-[14px]/[20px] font-medium tracking-wide">Page {page}</span>
            <button type="button" className="discovery-control" disabled={page * results.limit >= results.total} onClick={() => changePage(page + 1)}>Next</button>
          </nav>}
        </div>
      </main>
      </div>
    </>
  );
}
