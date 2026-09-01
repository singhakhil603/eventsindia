import { Link } from "react-router-dom";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, MapPin, Users, IndianRupee } from "lucide-react";
import { format } from "date-fns";
import { track } from "@/lib/mixpanel";

const DEFAULT_BANNER = "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=800&q=80";

export interface EventCardProps {
  id: string;
  title: string;
  description: string;
  bannerUrl: string;
  startDate: Date;
  location: string;
  locationType: "physical" | "virtual" | "hybrid";
  category: string;
  price: number;
  isFree: boolean;
  attendeeCount?: number;
  hostName?: string;
}

const EventCard = ({
  id,
  title,
  description,
  bannerUrl,
  startDate,
  location,
  locationType,
  category,
  price,
  isFree,
  attendeeCount = 0,
  hostName,
}: EventCardProps) => {
  const handleClick = () => {
    track("Event Card Clicked", {
      event_id: id,
      event_title: title,
      category,
      is_free: isFree,
      price,
      host_name: hostName,
    });
  };

  return (
    <Link to={`/events/${id}`} onClick={handleClick}>
      <Card className="group h-full overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
        <div className="relative aspect-[16/10] overflow-hidden bg-muted">
          <img
            src={bannerUrl || DEFAULT_BANNER}
            alt={title}
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.src = DEFAULT_BANNER;
            }}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
          <div className="absolute left-3 top-3 flex gap-2">
            <Badge
              variant="secondary"
              className="bg-black/60 text-white backdrop-blur-md border-none hover:bg-black/70"
            >
              {category}
            </Badge>
            {isFree ? (
              <Badge className="bg-green-600 text-white hover:bg-green-700 border-none">
                Free
              </Badge>
            ) : (
              <Badge className="bg-primary text-primary-foreground">
                <IndianRupee className="mr-0.5 h-3 w-3" />
                {price}
              </Badge>
            )}
          </div>
          <div className="absolute bottom-3 right-3">
            <Badge
              variant="outline"
              className="border-card/50 bg-card/90 text-foreground backdrop-blur-sm"
            >
              {locationType === "virtual"
                ? "Online"
                : locationType === "hybrid"
                  ? "Hybrid"
                  : "In-Person"}
            </Badge>
          </div>
        </div>
        <CardContent className="p-4">
          <h3 className="mb-2 line-clamp-2 text-lg font-semibold text-foreground transition-colors group-hover:text-primary">
            {title}
          </h3>
          <p className="mb-3 line-clamp-2 text-sm text-muted-foreground">
            {description}
          </p>
          <div className="flex flex-col gap-2 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-primary" />
              <span>{format(startDate, "EEE, MMM d · h:mm a")}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-primary" />
              <span className="truncate">{location}</span>
            </div>
          </div>
        </CardContent>
        <CardFooter className="border-t border-border px-4 py-3">
          <div className="flex items-center justify-between w-full text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              <span>{attendeeCount} attending</span>
            </div>
            {hostName && (
              <span className="truncate text-xs">by {hostName}</span>
            )}
          </div>
        </CardFooter>
      </Card>
    </Link>
  );
};

export default EventCard;
