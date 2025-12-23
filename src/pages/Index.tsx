import { useState, useEffect } from "react";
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
  BarChart3,
  Mail,
  Music,
  Laptop,
  Utensils,
  Briefcase,
  Heart,
  Palette,
  Trophy,
  GraduationCap,
  Loader2
} from "lucide-react";
import Layout from "@/components/layout/Layout";
import EventCard from "@/components/events/EventCard";
import CategoryCard from "@/components/events/CategoryCard";
import { categories } from "@/lib/categories";
import { supabase } from "@/integrations/supabase/client";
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
  music: "hsl(20, 90%, 48%)",
  tech: "hsl(200, 70%, 50%)",
  food: "hsl(45, 90%, 50%)",
  business: "hsl(260, 60%, 55%)",
  health: "hsl(140, 60%, 45%)",
  arts: "hsl(320, 70%, 55%)",
  sports: "hsl(10, 80%, 55%)",
  education: "hsl(180, 60%, 45%)",
};

interface FeaturedEvent {
  id: string;
  title: string;
  description: string | null;
  banner_url: string | null;
  start_date: string;
  location: string | null;
  location_type: string;
  category: string | null;
}

const Index = () => {
  const [featuredEvents, setFeaturedEvents] = useState<FeaturedEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [ticketPrices, setTicketPrices] = useState<Record<string, number>>({});
  const [attendeeCounts, setAttendeeCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    const fetchFeaturedEvents = async () => {
      setIsLoading(true);
      
      const { data: eventsData, error } = await supabase
        .from("events")
        .select("id, title, description, banner_url, start_date, location, location_type, category")
        .eq("status", "published")
        .order("start_date", { ascending: true })
        .limit(4);
      
      if (error) {
        console.error("Error fetching events:", error);
        setIsLoading(false);
        return;
      }
      
      setFeaturedEvents(eventsData || []);
      
      // Fetch ticket prices
      if (eventsData && eventsData.length > 0) {
        const eventIds = eventsData.map(e => e.id);
        const { data: ticketsData } = await supabase
          .from("tickets")
          .select("event_id, price")
          .in("event_id", eventIds);
        
        if (ticketsData) {
          const priceMap: Record<string, number> = {};
          ticketsData.forEach(ticket => {
            if (!priceMap[ticket.event_id] || ticket.price < priceMap[ticket.event_id]) {
              priceMap[ticket.event_id] = ticket.price;
            }
          });
          setTicketPrices(priceMap);
        }
        
        // Fetch attendee counts (only completed registrations)
        const { data: registrationsData } = await supabase
          .from("registrations")
          .select("event_id")
          .in("event_id", eventIds)
          .eq("payment_status", "completed");
        
        if (registrationsData) {
          const countMap: Record<string, number> = {};
          registrationsData.forEach(reg => {
            countMap[reg.event_id] = (countMap[reg.event_id] || 0) + 1;
          });
          setAttendeeCounts(countMap);
        }
      }
      
      setIsLoading(false);
    };
    
    fetchFeaturedEvents();
  }, []);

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
              India's premier platform for discovering local events, concerts, workshops, and meetups. Create, manage, and grow your events with powerful tools.
            </p>
            
            <div className="flex flex-col gap-4 sm:flex-row">
              <Button size="lg" asChild className="text-base">
                <Link to="/events">
                  <Search className="mr-2 h-5 w-5" />
                  Explore Events
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild className="text-base">
                <Link to="/create-event">
                  <Calendar className="mr-2 h-5 w-5" />
                  Host an Event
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
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : featuredEvents.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {featuredEvents.map((event) => {
                const price = ticketPrices[event.id] || 0;
                const isFree = price === 0;
                return (
                  <EventCard
                    key={event.id}
                    id={event.id}
                    title={event.title}
                    description={event.description || ""}
                    bannerUrl={event.banner_url || "https://images.unsplash.com/photo-1640158615573-cd28feb1bf4e?w=800&q=80"}
                    startDate={new Date(event.start_date)}
                    location={event.location || "TBA"}
                    locationType={event.location_type as "physical" | "virtual" | "hybrid"}
                    category={event.category || "General"}
                    price={price}
                    isFree={isFree}
                    attendeeCount={attendeeCounts[event.id] || 0}
                  />
                );
              })}
            </div>
          ) : (
            <div className="py-12 text-center">
              <p className="text-muted-foreground">No events published yet. Be the first to create one!</p>
              <Button asChild className="mt-4">
                <Link to="/create-event">Create Event</Link>
              </Button>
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
                eventCount={category.eventCount}
                color={colorMap[category.slug] || "hsl(20, 90%, 48%)"}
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
            <p className="mt-2 text-muted-foreground">Create and manage events in minutes</p>
          </div>
          
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Calendar,
                title: "Create Your Event",
                description: "Set up your event with our easy-to-use form. Add details, tickets, and customize registration.",
              },
              {
                icon: Ticket,
                title: "Sell Tickets",
                description: "Accept payments via UPI, cards, and netbanking. Support for free, paid, and subscription events.",
              },
              {
                icon: QrCode,
                title: "QR Check-ins",
                description: "Generate unique QR codes for each attendee. Scan and verify at the venue in seconds.",
              },
              {
                icon: BarChart3,
                title: "Track Analytics",
                description: "Monitor registrations, revenue, and attendance with real-time analytics dashboard.",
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
            Ready to Host Your Next Event?
          </h2>
          <p className="mx-auto mb-8 max-w-2xl text-lg text-primary-foreground/80">
            Join thousands of event organizers who trust EventHub India for their events. Free to get started, no hidden fees.
          </p>
          <div className="flex flex-col justify-center gap-4 sm:flex-row">
            <Button size="lg" variant="secondary" asChild className="text-base">
              <Link to="/create-event">
                Get Started Free
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild className="border-primary-foreground/30 text-base text-primary-foreground hover:bg-primary-foreground/10">
              <Link to="/events">Browse Events</Link>
            </Button>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default Index;
