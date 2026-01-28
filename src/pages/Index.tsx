import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ArrowRight,
  Search,
  Calendar,
  Users,
  Ticket,
  QrCode,
  Mail,
  Music,
  Laptop,
  Utensils,
  Briefcase,
  Heart,
  Palette,
  Trophy,
  GraduationCap,
  Loader2,
} from "lucide-react";
import Layout from "@/components/layout/Layout";
import EventCard from "@/components/events/EventCard";
import CategoryCard from "@/components/events/CategoryCard";
import { categories } from "@/lib/categories";
import { useEvents } from "@/hooks/useEvents";
import heroImage from "@/assets/hero-events.jpg";

const iconMap: Record<string, typeof Music> = {
  music: Music,
  tech: Laptop,
  food: Utensils,
  business: Briefcase,
  health: Heart,
  arts: Palette,
  sports: Trophy,
  education: GraduationCap,
};

const colorMap: Record<string, string> = {
  music: "hsl(340, 75%, 45%)", // Darker Pinkish Red
  tech: "hsl(220, 80%, 45%)",  // Darker Blue
  food: "hsl(35, 90%, 40%)",   // Darker Orange/Brown
  business: "hsl(280, 60%, 45%)", // Darker Purple
  health: "hsl(160, 80%, 30%)", // Much Darker Green
  arts: "hsl(300, 70%, 40%)",   // Darker Magenta
  sports: "hsl(10, 80%, 45%)",  // Darker Red
  education: "hsl(190, 90%, 35%)", // Darker Cyan
};

const Index = () => {
  const { data: events, isLoading } = useEvents();

  const featuredEvents = (events || []).slice(0, 4);

  // Compute category counts
  const categoryCounts = (events || []).reduce((acc, event) => {
    if (event.category) {
      const slug = event.category.toLowerCase();
      acc[slug] = (acc[slug] || 0) + 1;
    }
    return acc;
  }, {} as Record<string, number>);

  return (
    <Layout>
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={heroImage}
            alt="Events background"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-background/95 via-background/80 to-background/60" />
        </div>

        <div className="container relative py-20 md:py-32">
          <div className="max-w-2xl">
            <Badge className="mb-4" variant="secondary">
              Trusted by 10,000+ Event Organizers
            </Badge>
            <h1 className="mb-6 font-serif text-4xl font-bold tracking-tight text-foreground md:text-5xl lg:text-6xl">
              Discover & Create
              <span className="text-primary"> Unforgettable</span> Events
            </h1>
            <p className="mb-8 text-lg text-muted-foreground md:text-xl">
              India's premier platform for discovering local events, concerts, workshops, and meetups. Find your next experience today.
            </p>

            <div className="flex flex-col gap-4 sm:flex-row">
              <Button size="lg" asChild className="text-base">
                <Link to="/events">
                  <Search className="mr-2 h-5 w-5" />
                  Explore Events
                </Link>
              </Button>
            </div>

            <div className="mt-10 flex items-center gap-6 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                <span><strong className="text-foreground">2M+</strong> Attendees</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-primary" />
                <span><strong className="text-foreground">50K+</strong> Events</span>
              </div>
              <div className="flex items-center gap-2">
                <Ticket className="h-5 w-5 text-primary" />
                <span><strong className="text-foreground">500+</strong> Cities</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Events */}
      <section className="py-16 md:py-20">
        <div className="container">
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h2 className="font-serif text-3xl font-bold text-foreground">Featured Events</h2>
              <p className="mt-2 text-muted-foreground">Discover trending events happening near you</p>
            </div>
            <Button variant="ghost" asChild className="hidden sm:flex">
              <Link to="/events">
                View All
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>

          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {featuredEvents.map((event) => {
                const lowestPrice = event.tickets.length > 0
                  ? Math.min(...event.tickets.map(t => t.price))
                  : 0;
                const isFree = lowestPrice === 0;
                const totalAttendees = event.tickets.reduce((sum, t) => sum + t.sold_count, 0);

                return (
                  <EventCard
                    key={event.id}
                    id={event.id}
                    title={event.title}
                    description={event.description || ""}
                    bannerUrl={event.banner_url || ""}
                    startDate={new Date(event.start_date)}
                    location={event.location || "TBA"}
                    locationType={event.location_type}
                    category={event.category || ""}
                    price={lowestPrice}
                    isFree={isFree}
                    attendeeCount={totalAttendees}
                    hostName={event.host?.name}
                  />
                );
              })}
            </div>
          )}

          <div className="mt-8 text-center sm:hidden">
            <Button variant="outline" asChild>
              <Link to="/events">
                View All Events
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="bg-card py-16 md:py-20">
        <div className="container">
          <div className="mb-8 text-center">
            <h2 className="font-serif text-3xl font-bold text-foreground">Browse by Category</h2>
            <p className="mt-2 text-muted-foreground">Find events that match your interests</p>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
            {categories.map((category) => (
              <CategoryCard
                key={category.slug}
                name={category.name}
                icon={iconMap[category.slug] || Calendar}
                eventCount={categoryCounts[category.slug] || 0}
                color={colorMap[category.slug] || "hsl(220, 15%, 50%)"}
                slug={category.slug}
              />
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 md:py-20">
        <div className="container">
          <div className="mb-12 text-center">
            <h2 className="font-serif text-3xl font-bold text-foreground">How It Works</h2>
            <p className="mt-2 text-muted-foreground">Find and register for events in minutes</p>
          </div>

          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Search,
                title: "Browse Events",
                description: "Explore our curated collection of events across various categories and locations.",
              },
              {
                icon: Ticket,
                title: "Register",
                description: "Sign up with just your email and phone. No account needed for free events.",
              },
              {
                icon: QrCode,
                title: "Get Your Ticket",
                description: "Receive your QR code ticket instantly via email for easy check-in.",
              },
              {
                icon: Calendar,
                title: "Attend & Enjoy",
                description: "Show your QR code at the venue and enjoy an unforgettable experience.",
              },
            ].map((step, index) => (
              <div key={index} className="relative text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                  <step.icon className="h-8 w-8 text-primary" />
                </div>
                <h3 className="mb-2 text-lg font-semibold text-foreground">{step.title}</h3>
                <p className="text-sm text-muted-foreground">{step.description}</p>
                {index < 3 && (
                  <ArrowRight className="absolute right-0 top-8 hidden h-6 w-6 text-border lg:block" style={{ transform: 'translateX(50%)' }} />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-primary py-16 md:py-20">
        <div className="container text-center">
          <Mail className="mx-auto mb-4 h-12 w-12 text-primary-foreground/80" />
          <h2 className="mb-4 font-serif text-3xl font-bold text-primary-foreground md:text-4xl">
            Ready to Find Your Next Event?
          </h2>
          <p className="mx-auto mb-8 max-w-2xl text-lg text-primary-foreground/80">
            Join thousands of event-goers discovering amazing experiences. Browse events, register in seconds, and make memories.
          </p>
          <Button size="lg" variant="secondary" asChild className="text-base">
            <Link to="/events">
              Browse Events
              <ArrowRight className="ml-2 h-5 w-5" />
            </Link>
          </Button>
        </div>
      </section>
    </Layout>
  );
};

export default Index;
