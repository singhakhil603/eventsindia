import { Link } from "react-router-dom";
import { LucideIcon } from "lucide-react";

interface CategoryCardProps {
  name: string;
  icon: LucideIcon;
  eventCount: number;
  color: string;
  slug: string;
}

const CategoryCard = ({ name, icon: Icon, eventCount, color, slug }: CategoryCardProps) => {
  return (
    <Link to={`/events?category=${slug}`}>
      <div className="group flex flex-col items-center gap-3 rounded-xl border border-border bg-card p-6 transition-all duration-300 hover:border-primary hover:shadow-md">
        <div
          className="flex h-14 w-14 items-center justify-center rounded-full transition-transform duration-300 group-hover:scale-110"
          style={{ backgroundColor: color }}
        >
          <Icon className="h-7 w-7 text-primary-foreground" />
        </div>
        <div className="text-center">
          <h3 className="font-semibold text-foreground">{name}</h3>
          <p className="text-sm text-muted-foreground">{eventCount} events</p>
        </div>
      </div>
    </Link>
  );
};

export default CategoryCard;
