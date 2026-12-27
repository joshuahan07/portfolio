export type Decision = {
  decision: string;
  reasoning: string;
};

export type Project = {
  slug: string;
  number: string;
  title: string;
  tagline: string;
  role: string;
  year: string;
  stack: string[];
  liveUrl: string;
  cover: string;
  /** Silent recording in `public/demos`, played when the card is hovered. */
  demo?: string;
  problem: string[];
  built: string[];
  decisions: Decision[];
  outcome: string;
};

export const projects: Project[] = [
  {
    slug: "paralume",
    number: "01",
    title: "Paralume",
    tagline: "An AI writing coach that guides you on what to write sentence by sentence.",
    role: "Co-founder & COO",
    year: "Nov 2025 – present",
    stack: ["Next.js", "TipTap", "Gemini API", "Supabase", "PostHog"],
    liveUrl: "https://paralume.ai",
    cover: "/projects/paralume.jpg",
    demo: "demos/paralume.mp4",
    problem: [],
    built: [],
    decisions: [],
    outcome: "",
  },
  {
    slug: "taste-labs",
    number: "02",
    title: "Taste Labs UX Probe",
    tagline: "An AI agent that uses websites the way a person would and logs the UX problems it finds. It caught 11 defects our team had missed across 12 sites.",
    role: "Project lead, Google Developer Group x Taste Labs",
    year: "2026",
    stack: ["Python", "Playwright", "Gemini API", "Computer use"],
    liveUrl: "https://github.com/joshuahan07/tastelabsuxprobe",
    cover: "/projects/taste-labs.jpg",
    demo: "demos/taste-labs.mp4",
    problem: [],
    built: [],
    decisions: [],
    outcome: "",
  },
  {
    slug: "great-rivers-demo",
    number: "03",
    title: "Great Rivers Finance Sync",
    tagline: "Matches a nonprofit's records across two finance systems and has staff approve each change before it goes through.",
    role: "Consultant, Great Rivers Environmental Law Center",
    year: "2026",
    stack: ["React (single-file demo)"],
    liveUrl: "https://grc-demo.vercel.app/",
    cover: "/projects/great-rivers.jpg",
    demo: "demos/great-rivers.mp4",
    problem: [],
    built: [],
    decisions: [],
    outcome: "",
  },
  {
    slug: "thurtene",
    number: "04",
    title: "ThurtenE Carnival App",
    tagline: "Event-day web app with an interactive map, schedule, and QR scavenger hunt. 650+ visits during the carnival.",
    role: "Project lead, Google Developer Group",
    year: "2026",
    stack: ["Vite", "React", "Tailwind v4", "shadcn/ui", "Supabase"],
    liveUrl: "https://thurten-e.vercel.app/",
    cover: "/projects/thurtene.jpg",
    demo: "demos/thurtene.mp4",
    problem: [],
    built: [],
    decisions: [],
    outcome: "",
  },
  {
    slug: "ontrack",
    number: "05",
    title: "OnTrack",
    tagline: "Drafts and compares every possible class schedule before registration.",
    role: "Founder and solo builder",
    year: "2025",
    stack: ["Next.js 14", "TypeScript", "Supabase"],
    liveUrl: "https://ontrack-flame.vercel.app/",
    cover: "/projects/ontrack.jpg",
    demo: "demos/ontrack.mp4",
    problem: [],
    built: [],
    decisions: [],
    outcome: "",
  },
  {
    slug: "outrank",
    number: "06",
    title: "Outrank",
    tagline: "Real-time multiplayer strategy game based on Stratego, with swappable themes.",
    role: "Solo builder, for fun",
    year: "2025",
    stack: ["Next.js", "Socket.IO", "Custom game engine"],
    liveUrl: "https://outrank-two.vercel.app/",
    cover: "/projects/outrank.jpg",
    demo: "demos/outrank.mp4",
    problem: [],
    built: [],
    decisions: [],
    outcome: "",
  },
];
