import { useState, useEffect } from "react";
import { Search, Filter, X, MapPin, Calendar as CalendarIcon, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Checkbox } from "@/components/ui/checkbox";
import Layout from "@/components/layout/Layout";
import EventCard from "@/components/events/EventCard";
import { categories } from "@/lib/categories";
import { supabase } from "@/integrations/supabase/client";

interface EventWithTickets {
  id: string;
  title: string;
  description: string | null;
  banner_url: string | null;
  start_date: string;
  location: string | null;
  location_type: string;
  category: string | null;
  status: string;
}

const Events = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedLocation, setSelectedLocation] = useState<string>("all");
  const [showFreeOnly, setShowFreeOnly] = useState(false);
  const [selectedType, setSelectedType] = useState<string>("all");
  const [events, setEvents] = useState<EventWithTickets[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [ticketPrices, setTicketPrices] = useState<Record<string, number>>({});
  const [attendeeCounts, setAttendeeCounts] = useState<Record<string, number>>({});

  const locations = ["Mumbai", "Delhi NCR", "Bangalore", "Goa", "Online"];

  useEffect(() => {
    const fetchEvents = async () => {
      setIsLoading(true);
      
      const { data: eventsData, error } = await supabase
        .from("events")
        .select("id, title, description, banner_url, start_date, location, location_type, category, status")
        .eq("status", "published")
        .order("start_date", { ascending: true });
      
      if (error) {
        console.error("Error fetching events:", error);
        setIsLoading(false);
        return;
      }
      
      setEvents(eventsData || []);
      
      // Fetch ticket prices for each event
      if (eventsData && eventsData.length > 0) {
        const eventIds = eventsData.map(e => e.id);
        const { data: ticketsData } = await supabase
          .from("tickets")
          .select("event_id, price, ticket_type")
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
    
    fetchEvents();
  }, []);

  const filteredEvents = events.filter((event) => {
    const matchesSearch = event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (event.description || "").toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "all" || 
      (event.category || "").toLowerCase() === selectedCategory.toLowerCase();
    const isFree = !ticketPrices[event.id] || ticketPrices[event.id] === 0;
    const matchesFree = !showFreeOnly || isFree;
    const matchesType = selectedType === "all" || event.location_type === selectedType;
    const matchesLocation = selectedLocation === "all" || 
      (event.location || "").toLowerCase().includes(selectedLocation.toLowerCase()) ||
      (selectedLocation === "Online" && event.location_type === "virtual");
    
    return matchesSearch && matchesCategory && matchesFree && matchesType && matchesLocation;
  });

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedCategory("all");
    setSelectedLocation("all");
    setShowFreeOnly(false);
    setSelectedType("all");
  };

  const hasActiveFilters = searchQuery || selectedCategory !== "all" || 
    selectedLocation !== "all" || showFreeOnly || selectedType !== "all";

  return (
    <Layout>
      <div className="bg-card border-b border-border">
        <div className="container py-8">
          <h1 className="font-serif text-3xl font-bold text-foreground md:text-4xl">
            Explore Events
          </h1>
          <p className="mt-2 text-muted-foreground">
            Discover amazing events happening across India
          </p>
        </div>
      </div>

      <div className="container py-8">
        {/* Search and Filters */}
        <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Search Bar */}
          <div className="relative flex-1 lg:max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search events..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Desktop Filters */}
          <div className="hidden items-center gap-3 lg:flex">
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.slug} value={cat.name.toLowerCase()}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedLocation} onValueChange={setSelectedLocation}>
              <SelectTrigger className="w-[140px]">
                <MapPin className="mr-2 h-4 w-4" />
                <SelectValue placeholder="Location" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Locations</SelectItem>
                {locations.map((loc) => (
                  <SelectItem key={loc} value={loc}>
                    {loc}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedType} onValueChange={setSelectedType}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Event Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="physical">In-Person</SelectItem>
                <SelectItem value="virtual">Online</SelectItem>
                <SelectItem value="hybrid">Hybrid</SelectItem>
              </SelectContent>
            </Select>

            <div className="flex items-center gap-2 rounded-md border border-input bg-background px-3 py-2">
              <Checkbox
                id="free-only"
                checked={showFreeOnly}
                onCheckedChange={(checked) => setShowFreeOnly(checked === true)}
              />
              <label htmlFor="free-only" className="text-sm font-medium cursor-pointer">
                Free Only
              </label>
            </div>

            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <X className="mr-1 h-4 w-4" />
                Clear
              </Button>
            )}
          </div>

          {/* Mobile Filters */}
          <div className="flex items-center gap-2 lg:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" className="flex-1">
                  <Filter className="mr-2 h-4 w-4" />
                  Filters
                  {hasActiveFilters && (
                    <Badge variant="secondary" className="ml-2">
                      Active
                    </Badge>
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent side="bottom" className="h-[80vh]">
                <SheetHeader>
                  <SheetTitle>Filter Events</SheetTitle>
                </SheetHeader>
                <div className="mt-6 space-y-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Category</label>
                    <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                      <SelectTrigger>
                        <SelectValue placeholder="All Categories" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Categories</SelectItem>
                        {categories.map((cat) => (
                          <SelectItem key={cat.slug} value={cat.name.toLowerCase()}>
                            {cat.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Location</label>
                    <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                      <SelectTrigger>
                        <SelectValue placeholder="All Locations" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Locations</SelectItem>
                        {locations.map((loc) => (
                          <SelectItem key={loc} value={loc}>
                            {loc}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Event Type</label>
                    <Select value={selectedType} onValueChange={setSelectedType}>
                      <SelectTrigger>
                        <SelectValue placeholder="All Types" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Types</SelectItem>
                        <SelectItem value="physical">In-Person</SelectItem>
                        <SelectItem value="virtual">Online</SelectItem>
                        <SelectItem value="hybrid">Hybrid</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="free-only-mobile"
                      checked={showFreeOnly}
                      onCheckedChange={(checked) => setShowFreeOnly(checked === true)}
                    />
                    <label htmlFor="free-only-mobile" className="text-sm font-medium cursor-pointer">
                      Show Free Events Only
                    </label>
                  </div>

                  {hasActiveFilters && (
                    <Button variant="outline" className="w-full" onClick={clearFilters}>
                      Clear All Filters
                    </Button>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>

        {/* Active Filters Display */}
        {hasActiveFilters && (
          <div className="mb-6 flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground">Active filters:</span>
            {searchQuery && (
              <Badge variant="secondary" className="gap-1">
                Search: {searchQuery}
                <X
                  className="h-3 w-3 cursor-pointer"
                  onClick={() => setSearchQuery("")}
                />
              </Badge>
            )}
            {selectedCategory !== "all" && (
              <Badge variant="secondary" className="gap-1">
                {selectedCategory}
                <X
                  className="h-3 w-3 cursor-pointer"
                  onClick={() => setSelectedCategory("all")}
                />
              </Badge>
            )}
            {selectedLocation !== "all" && (
              <Badge variant="secondary" className="gap-1">
                {selectedLocation}
                <X
                  className="h-3 w-3 cursor-pointer"
                  onClick={() => setSelectedLocation("all")}
                />
              </Badge>
            )}
            {selectedType !== "all" && (
              <Badge variant="secondary" className="gap-1">
                {selectedType}
                <X
                  className="h-3 w-3 cursor-pointer"
                  onClick={() => setSelectedType("all")}
                />
              </Badge>
            )}
            {showFreeOnly && (
              <Badge variant="secondary" className="gap-1">
                Free Only
                <X
                  className="h-3 w-3 cursor-pointer"
                  onClick={() => setShowFreeOnly(false)}
                />
              </Badge>
            )}
          </div>
        )}

        {/* Results Count */}
        <div className="mb-6">
          <p className="text-sm text-muted-foreground">
            Showing <strong className="text-foreground">{filteredEvents.length}</strong> events
          </p>
        </div>

        {/* Loading State */}
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : filteredEvents.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredEvents.map((event) => {
              const price = ticketPrices[event.id] || 0;
              const isFree = price === 0;
              return (
                <EventCard
                  key={event.id}
                  id={event.id}
                  title={event.title}
                  description={event.description || ""}
                  bannerUrl={event.banner_url || "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&q=80"}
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
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <CalendarIcon className="mb-4 h-16 w-16 text-muted-foreground/50" />
            <h3 className="mb-2 text-lg font-semibold text-foreground">No events found</h3>
            <p className="mb-4 text-muted-foreground">
              {events.length === 0 ? "No events have been published yet." : "Try adjusting your filters or search query"}
            </p>
            {hasActiveFilters && (
              <Button onClick={clearFilters}>Clear All Filters</Button>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Events;
