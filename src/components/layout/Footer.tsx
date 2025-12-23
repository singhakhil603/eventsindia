import { Link } from "react-router-dom";
import { Calendar, Facebook, Twitter, Instagram, Linkedin, Mail } from "lucide-react";

const Footer = () => {
  return (
    <footer className="border-t border-border bg-card">
      <div className="container py-12">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
            <Link to="/" className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
                <Calendar className="h-5 w-5 text-primary-foreground" />
              </div>
              <span className="text-xl font-bold text-foreground">EventHub</span>
              <span className="text-xl font-bold text-primary">India</span>
            </Link>
            <p className="text-sm text-muted-foreground">
              India's leading event management platform. Discover, create, and manage unforgettable experiences.
            </p>
            <div className="flex gap-4">
              <a href="#" className="text-muted-foreground transition-colors hover:text-primary">
                <Facebook className="h-5 w-5" />
              </a>
              <a href="#" className="text-muted-foreground transition-colors hover:text-primary">
                <Twitter className="h-5 w-5" />
              </a>
              <a href="#" className="text-muted-foreground transition-colors hover:text-primary">
                <Instagram className="h-5 w-5" />
              </a>
              <a href="#" className="text-muted-foreground transition-colors hover:text-primary">
                <Linkedin className="h-5 w-5" />
              </a>
            </div>
          </div>

          {/* Discover */}
          <div className="space-y-4">
            <h4 className="font-semibold text-foreground">Discover</h4>
            <nav className="flex flex-col gap-2">
              <Link to="/events" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                Browse Events
              </Link>
              <Link to="/events?category=music" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                Music & Concerts
              </Link>
              <Link to="/events?category=tech" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                Tech & Startups
              </Link>
              <Link to="/events?category=food" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                Food & Drinks
              </Link>
            </nav>
          </div>

          {/* For Organizers */}
          <div className="space-y-4">
            <h4 className="font-semibold text-foreground">For Organizers</h4>
            <nav className="flex flex-col gap-2">
              <Link to="/create-event" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                Create Event
              </Link>
              <Link to="/dashboard" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                Host Dashboard
              </Link>
              <a href="#" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                Pricing
              </a>
              <a href="#" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                Resources
              </a>
            </nav>
          </div>

          {/* Support */}
          <div className="space-y-4">
            <h4 className="font-semibold text-foreground">Support</h4>
            <nav className="flex flex-col gap-2">
              <a href="#" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                Help Center
              </a>
              <a href="#" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                Contact Us
              </a>
              <a href="#" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                Privacy Policy
              </a>
              <a href="#" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                Terms of Service
              </a>
            </nav>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Mail className="h-4 w-4" />
              support@eventhubindia.com
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-border pt-8 text-center">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} EventHub India. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
