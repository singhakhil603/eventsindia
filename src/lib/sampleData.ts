// Sample hosts data
export interface Host {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatar_url: string | null;
  bio: string;
}

export const sampleHosts: Host[] = [
  {
    id: "host-1",
    name: "Arjun Mehta",
    email: "arjun@eventhub.in",
    phone: "+91 98765 43210",
    avatar_url: null,
    bio: "Event organizer specializing in tech conferences and startup meetups across India.",
  },
  {
    id: "host-2",
    name: "Priya Sharma",
    email: "priya@eventhub.in",
    phone: "+91 98765 43211",
    avatar_url: null,
    bio: "Music and arts curator bringing world-class performances to Indian audiences.",
  },
  {
    id: "host-3",
    name: "Rahul Kapoor",
    email: "rahul@eventhub.in",
    phone: "+91 98765 43212",
    avatar_url: null,
    bio: "Food and culinary expert organizing food festivals and cooking workshops.",
  },
  {
    id: "host-4",
    name: "Sneha Reddy",
    email: "sneha@eventhub.in",
    phone: "+91 98765 43213",
    avatar_url: null,
    bio: "Health and wellness coach hosting yoga retreats and wellness workshops.",
  },
];

// Sample events data
export interface SampleEvent {
  id: string;
  title: string;
  description: string;
  banner_url: string;
  start_date: string;
  end_date: string | null;
  location: string;
  location_type: "physical" | "virtual" | "hybrid";
  category: string;
  host_id: string;
  status: "published" | "draft";
  tickets: {
    id: string;
    name: string;
    price: number;
    description: string;
    ticket_type: "free" | "paid";
    quantity: number | null;
    sold_count: number;
  }[];
}

// Generate dates relative to current time
const now = new Date();
const addDays = (days: number) => {
  const d = new Date(now);
  d.setDate(d.getDate() + days);
  return d.toISOString();
};

export const sampleEvents: SampleEvent[] = [
  {
    id: "event-1",
    title: "Tech Startup Summit 2026",
    description: "Join us for India's largest startup and technology summit featuring keynotes from industry leaders, investor panels, and networking sessions. Learn about the latest trends in AI, blockchain, and fintech.\n\nHighlights:\n- Keynote by leading tech entrepreneurs\n- Investor pitch sessions\n- Networking lunch with 500+ founders\n- Startup showcase exhibition",
    banner_url: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&q=80",
    start_date: addDays(15),
    end_date: addDays(16),
    location: "Bangalore International Exhibition Centre, Bangalore",
    location_type: "physical",
    category: "tech",
    host_id: "host-1",
    status: "published",
    tickets: [
      {
        id: "ticket-1-1",
        name: "Early Bird",
        price: 2999,
        description: "Early bird access with all sessions included",
        ticket_type: "paid",
        quantity: 200,
        sold_count: 145,
      },
      {
        id: "ticket-1-2",
        name: "VIP Pass",
        price: 9999,
        description: "VIP access with exclusive networking dinner",
        ticket_type: "paid",
        quantity: 50,
        sold_count: 32,
      },
    ],
  },
  {
    id: "event-2",
    title: "Indie Music Festival - Mumbai",
    description: "Experience the best of independent music from across India and the world. Three stages, 20+ artists, food stalls, and an unforgettable weekend under the stars.\n\nFeaturing:\n- Prateek Kuhad\n- The Local Train\n- When Chai Met Toast\n- Anuv Jain\n- And many more!",
    banner_url: "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=800&q=80",
    start_date: addDays(30),
    end_date: addDays(31),
    location: "Mahalaxmi Race Course, Mumbai",
    location_type: "physical",
    category: "music",
    host_id: "host-2",
    status: "published",
    tickets: [
      {
        id: "ticket-2-1",
        name: "General Admission",
        price: 1499,
        description: "Access to all general areas",
        ticket_type: "paid",
        quantity: 5000,
        sold_count: 3200,
      },
      {
        id: "ticket-2-2",
        name: "VIP Lounge",
        price: 4999,
        description: "VIP lounge access with premium views",
        ticket_type: "paid",
        quantity: 500,
        sold_count: 280,
      },
    ],
  },
  {
    id: "event-3",
    title: "Street Food Festival Delhi",
    description: "Taste the authentic flavors of Delhi's street food culture! From chaat to kebabs, paranthas to sweets - this festival brings together the best street food vendors from across Old Delhi.\n\nWhat to expect:\n- 50+ food stalls\n- Live cooking demonstrations\n- Food walk experiences\n- Photo opportunities",
    banner_url: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&q=80",
    start_date: addDays(7),
    end_date: addDays(8),
    location: "JLN Stadium Grounds, New Delhi",
    location_type: "physical",
    category: "food",
    host_id: "host-3",
    status: "published",
    tickets: [
      {
        id: "ticket-3-1",
        name: "Entry Pass",
        price: 0,
        description: "Free entry to the festival",
        ticket_type: "free",
        quantity: null,
        sold_count: 850,
      },
    ],
  },
  {
    id: "event-4",
    title: "Morning Yoga & Meditation Retreat",
    description: "Start your wellness journey with our weekend yoga and meditation retreat in the serene hills of Lonavala. Disconnect from the digital world and reconnect with yourself.\n\nIncludes:\n- Sunrise yoga sessions\n- Guided meditation\n- Organic vegetarian meals\n- Nature walks\n- Ayurvedic wellness consultation",
    banner_url: "https://images.unsplash.com/photo-1545205597-3d9d02c29597?w=800&q=80",
    start_date: addDays(21),
    end_date: addDays(22),
    location: "Wellness Retreat Center, Lonavala",
    location_type: "physical",
    category: "health",
    host_id: "host-4",
    status: "published",
    tickets: [
      {
        id: "ticket-4-1",
        name: "Day Pass",
        price: 2500,
        description: "Single day access to all sessions",
        ticket_type: "paid",
        quantity: 30,
        sold_count: 18,
      },
      {
        id: "ticket-4-2",
        name: "Full Retreat (2 Days)",
        price: 7500,
        description: "Full 2-day retreat with accommodation",
        ticket_type: "paid",
        quantity: 20,
        sold_count: 15,
      },
    ],
  },
  {
    id: "event-5",
    title: "React & Next.js Masterclass",
    description: "Level up your frontend development skills with this intensive online masterclass. Learn React 19, Next.js 15, and modern web development best practices from industry experts.\n\nTopics covered:\n- React Server Components\n- App Router deep dive\n- State management patterns\n- Performance optimization\n- Deployment strategies",
    banner_url: "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&q=80",
    start_date: addDays(10),
    end_date: null,
    location: "Online (Zoom)",
    location_type: "virtual",
    category: "tech",
    host_id: "host-1",
    status: "published",
    tickets: [
      {
        id: "ticket-5-1",
        name: "Workshop Access",
        price: 999,
        description: "Live workshop access with recordings",
        ticket_type: "paid",
        quantity: null,
        sold_count: 245,
      },
    ],
  },
  {
    id: "event-6",
    title: "Business Networking Brunch",
    description: "Connect with entrepreneurs, investors, and business leaders over a curated brunch experience. Build meaningful connections and explore collaboration opportunities.\n\nAgenda:\n- Welcome drinks & networking\n- Gourmet brunch\n- Panel discussion: Scaling in 2026\n- 1-on-1 networking sessions",
    banner_url: "https://images.unsplash.com/photo-1515187029135-18ee286d815b?w=800&q=80",
    start_date: addDays(5),
    end_date: null,
    location: "The Leela Palace, Bangalore",
    location_type: "physical",
    category: "business",
    host_id: "host-1",
    status: "published",
    tickets: [
      {
        id: "ticket-6-1",
        name: "Brunch Pass",
        price: 3500,
        description: "Full brunch with networking access",
        ticket_type: "paid",
        quantity: 80,
        sold_count: 62,
      },
    ],
  },
  {
    id: "event-7",
    title: "Art Exhibition: Colors of India",
    description: "Immerse yourself in a stunning collection of contemporary Indian art. This exhibition features works from 30+ emerging artists exploring themes of identity, tradition, and modernity.\n\nThe exhibition is free and open to all art enthusiasts.",
    banner_url: "https://images.unsplash.com/photo-1531243269054-5ebf6f34081e?w=800&q=80",
    start_date: addDays(3),
    end_date: addDays(17),
    location: "National Gallery of Modern Art, Delhi",
    location_type: "physical",
    category: "arts",
    host_id: "host-2",
    status: "published",
    tickets: [
      {
        id: "ticket-7-1",
        name: "Free Entry",
        price: 0,
        description: "Free admission to the exhibition",
        ticket_type: "free",
        quantity: null,
        sold_count: 1200,
      },
    ],
  },
  {
    id: "event-8",
    title: "Marathon for a Cause",
    description: "Run for fitness, run for a cause! Join thousands of runners in this annual marathon supporting education for underprivileged children.\n\nCategories:\n- 5K Fun Run\n- 10K Run\n- Half Marathon (21K)\n- Full Marathon (42K)\n\nAll participants receive a medal, t-shirt, and refreshments.",
    banner_url: "https://images.unsplash.com/photo-1452626038306-9aae5e071dd3?w=800&q=80",
    start_date: addDays(45),
    end_date: null,
    location: "Marine Drive, Mumbai",
    location_type: "physical",
    category: "sports",
    host_id: "host-4",
    status: "published",
    tickets: [
      {
        id: "ticket-8-1",
        name: "5K Fun Run",
        price: 500,
        description: "5K category registration",
        ticket_type: "paid",
        quantity: 2000,
        sold_count: 1450,
      },
      {
        id: "ticket-8-2",
        name: "10K Run",
        price: 800,
        description: "10K category registration",
        ticket_type: "paid",
        quantity: 1000,
        sold_count: 720,
      },
      {
        id: "ticket-8-3",
        name: "Half Marathon",
        price: 1200,
        description: "21K category registration",
        ticket_type: "paid",
        quantity: 500,
        sold_count: 380,
      },
    ],
  },
];

// Helper to get host by id
export const getHostById = (hostId: string): Host | undefined => {
  return sampleHosts.find(h => h.id === hostId);
};

// Helper to get event by id
export const getEventById = (eventId: string): SampleEvent | undefined => {
  return sampleEvents.find(e => e.id === eventId);
};

// Helper to get events by host
export const getEventsByHost = (hostId: string): SampleEvent[] => {
  return sampleEvents.filter(e => e.host_id === hostId);
};
