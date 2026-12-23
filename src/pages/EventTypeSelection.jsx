 import { useNavigate } from "react-router-dom";
import { /* Users, */ Lock, Globe, ArrowLeft } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const EventTypeSelection = () => {
  const navigate = useNavigate();

  const eventTypes = [
    /*
    {
      id: "guest-list",
      title: "Guest List Event",
      description:
        "Invite-only event with a curated guest list. Perfect for private gatherings and exclusive occasions.",
      icon: Users,
      color: "text-primary light:text-accent-foreground",
      bgColor: "bg-primary/10",
    },
    */
    {
      id: "exclusive",
      title: "Exclusive Event",
      description: "Keep it premium and private with promotion only on MapMyParty.",
      icon: Lock,
      color: "text-accent light:text-accent-foreground",
      bgColor: "bg-accent/10",
      fee: "5% platform fee",
      highlights: [
        "Promote only on this platform",
        "Curated, high-intent audience",
      ],
      cta: "Select Exclusive",
    },
    {
      id: "non-exclusive",
      title: "Non-Exclusive Event",
      description: "Reach everywhere: list here and across other platforms.",
      icon: Globe,
      color: "text-secondary",
      bgColor: "bg-secondary/10",
      fee: "10% platform fee",
      highlights: [
        "Multi-platform promotion allowed",
        "Visibility-first, broad audience",
      ],
      cta: "Select Non-Exclusive",
    },
  ];

  const handleSelectType = (typeId) => {
    navigate(`/organizer/create-event?type=${typeId}`);
  };

  return (
    <div className="min-h-screen bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] light:bg-[var(--color-bg-primaryCTA)] light:text-[var(--color-text-accent-foreground)]">
      <main className="px-[16px] py-[28px] min-[375px]:px-[20px] md:px-[32px] md:py-[44px]">
        <div className="mx-auto max-w-[864px] space-y-[24px] md:space-y-[32px]">
          <div className="relative">
            <button
              onClick={() => navigate(-1)}
              className="mb-[20px] md:mb-0 md:absolute md:left-0 md:top-0 flex h-[38px] items-center gap-[8px] px-[14px] rounded-lg bg-card/70 border border-border/60 text-[14px] text-foreground hover:bg-muted transition-colors"
            >
              <ArrowLeft size={16} />
              Back
            </button>
            <div className="text-center space-y-[10px] md:px-[100px]">
              <p className="text-[12px] leading-[18px] uppercase tracking-[0.2em] text-muted-foreground">Organizer Portal</p>
              <h1 className="text-[26px] md:text-[30px] leading-tight font-extrabold">Choose your event type</h1>
              <p className="text-muted-foreground text-[15px] md:text-[16px] leading-[24px]">
                Decide where you’ll promote, then pick the format that fits.
              </p>
            </div>
          </div>

          <div className="grid gap-[20px] md:gap-[24px] md:grid-cols-2 max-w-[440px] md:max-w-none mx-auto">
            {eventTypes.map((type) => {
              const Icon = type.icon;
              return (
                <Card
                  key={type.id}
                  className="relative flex flex-col gap-[20px] p-[16px] min-[375px]:p-[20px] lg:p-[24px] rounded-2xl overflow-hidden backdrop-blur hover:-translate-y-1 hover:border-primary/60 hover:shadow-[var(--shadow-accent)] transition cursor-pointer"
                  onClick={() => handleSelectType(type.id)}
                >
                  <CardHeader className="p-0 space-y-[18px]">
                    <div className="flex flex-wrap items-center justify-between gap-[8px] text-[12px] leading-[18px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5 rounded-full px-[10px] py-[5px] bg-muted/60 border border-border/50 text-foreground/80">
                        <span className="size-[6px] rounded-full bg-emerald-400 animate-pulse" />
                        {type.id === "exclusive" ? "Platform-only" : "Multi-platform"}
                      </span>
                      <span className="rounded-full px-[10px] py-[5px] bg-card/70 border border-border/40 text-muted-foreground">
                        {type.id === "exclusive" ? "Private focus" : "Public reach"}
                      </span>
                    </div>
                    <div className="text-center space-y-[10px]">
                      <div className="size-[56px] rounded-2xl bg-gradient-to-br from-primary/30 via-secondary/25 to-accent/15 border border-border/50 flex items-center justify-center mx-auto shadow-inner shadow-black/20 light:shadow-black/5">
                        <Icon size={28} className="text-foreground" />
                      </div>
                      <CardTitle className="text-[20px] font-semibold text-foreground">{type.title}</CardTitle>
                      <CardDescription className="mx-auto max-w-[320px] text-[14px] text-muted-foreground leading-[22px]">
                        {type.description}
                      </CardDescription>
                    </div>
                    {type.highlights && (
                      <div className="grid gap-[10px]">
                        {type.highlights.map((point) => (
                          <div
                            key={point}
                            className="flex items-center gap-[10px] text-[14px] leading-[20px] text-foreground/80 bg-muted/40 border border-border/40 rounded-lg px-[14px] py-[10px]"
                          >
                            <span className="size-[6px] shrink-0 rounded-full bg-secondary/80" />
                            <span>{point}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardHeader>
                  <CardContent className="mt-auto p-0 space-y-[16px]">
                    <div className="flex flex-wrap items-center justify-between gap-[8px] text-[13px] leading-[18px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="size-[6px] rounded-full bg-secondary/80" />
                        Platform fee
                      </span>
                      <span className="rounded-full px-[10px] py-[5px] bg-primary/20 border border-primary/40 text-foreground font-semibold">
                        {type.fee}
                      </span>
                    </div>
                    <Button
                      variant="primaryCTA"
                      className="w-full h-[44px] px-[16px] py-[10px] text-[15px] leading-[22px] rounded-xl font-semibold"
                    >
                      {type.cta || "Select"}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
};

export default EventTypeSelection;
