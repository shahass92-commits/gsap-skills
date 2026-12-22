/**
 * The one place to change what the page offers.
 *
 * - Edit names and text freely; the navigation, sections, planets' labels and
 *   footer are all generated from this list.
 * - `featured: true` gives a service its own full-screen scene. Every other
 *   service shares the "four in one view" scene, which is laid out for four.
 * - Array order is page order. `n` is only the printed number.
 */
export interface Item {
  name: string;
  text: string;
}

export interface Service {
  /** Section anchor and the key that ties a service to its planet. */
  id: ServiceId;
  n: string;
  name: string;
  /** Short form for navigation and planet labels. */
  short: string;
  /** Heading of the scene, when it should differ from `name`. */
  title?: string;
  lead: string;
  items: Item[];
  featured: boolean;
}

export type ServiceId =
  | "ai-agents"
  | "saas"
  | "mobile"
  | "immersive"
  | "web"
  | "design"
  | "data"
  | "cloud";

export const services: Service[] = [
  {
    id: "ai-agents",
    n: "01",
    name: "AI Agents & Automation",
    short: "AI agents",
    title: "Custom AI Agents & Agentic Engineering",
    lead: "Software that takes a goal, works out the steps and carries them through, inside the tools your team already uses.",
    featured: true,
    items: [
      {
        name: "Custom AI Agents",
        text: "One agent built around one job, with your data, your rules and a clear point where a person signs off.",
      },
      {
        name: "Autonomous Agents",
        text: "Agents that keep watch, decide when to act and log what they did, without waiting for a prompt.",
      },
      {
        name: "Multi-Agent Systems",
        text: "A planner, a researcher, a builder and a reviewer passing work between them and checking each other.",
      },
      {
        name: "Intelligent Workflow Automation",
        text: "Whole processes, from the incoming request to the finished record, running end to end.",
      },
    ],
  },
  {
    id: "saas",
    n: "02",
    name: "SaaS & Product Engineering",
    short: "SaaS",
    lead: "Products people log in to every day: one core, with each module in its own orbit around it.",
    featured: true,
    items: [
      { name: "Custom SaaS Platforms", text: "Multi-tenant products, from first release to scale." },
      { name: "Enterprise Software", text: "Built around how your organisation already works." },
      { name: "ERP", text: "Finance, stock, people and operations on one record." },
      { name: "CRM", text: "Every customer conversation, in order and in one place." },
      { name: "Subscription-based Products", text: "Plans, billing, trials and renewals, built in." },
    ],
  },
  {
    id: "mobile",
    n: "03",
    name: "Mobile App Development",
    short: "Mobile",
    lead: "Apps that feel at home on the phone they run on, and keep working when the signal does not.",
    featured: true,
    items: [
      { name: "Native iOS", text: "Swift and SwiftUI, for iPhone and iPad." },
      { name: "Android", text: "Kotlin and Jetpack Compose, across screen sizes." },
      { name: "Cross-platform Apps", text: "One codebase where that is the better trade." },
      { name: "Enterprise Mobility", text: "Field, fleet and staff apps with managed access." },
    ],
  },
  {
    id: "immersive",
    n: "05",
    name: "3D & Immersive Technologies",
    short: "3D",
    lead: "Real things, rebuilt as models you can open, turn and test. Scroll to take this planet apart.",
    featured: true,
    items: [
      { name: "3D Modelling", text: "Clean geometry, ready for screen or production." },
      { name: "Photorealistic Rendering", text: "Light and materials that hold up close." },
      { name: "Digital Twins", text: "A live model that mirrors the real asset." },
      { name: "AR/VR", text: "Walk around it before it exists." },
      { name: "Cinematic Visualisation", text: "The film of the thing, before the thing." },
    ],
  },
  {
    id: "web",
    n: "04",
    name: "Web & Digital Experiences",
    short: "Web",
    lead: "Sites and web apps people remember, like the one you are scrolling.",
    featured: false,
    items: [
      { name: "Premium Websites", text: "" },
      { name: "Web Applications", text: "" },
      { name: "Interactive Landing Pages", text: "" },
      { name: "WebGL", text: "" },
      { name: "Three.js", text: "" },
    ],
  },
  {
    id: "design",
    n: "06",
    name: "Design & Creative Intelligence",
    short: "Design",
    lead: "How it looks, how it moves and how it explains itself.",
    featured: false,
    items: [
      { name: "UI/UX Design", text: "" },
      { name: "Brand Identity", text: "" },
      { name: "Motion Graphics", text: "" },
      { name: "Generative Design", text: "" },
      { name: "Design Systems", text: "" },
    ],
  },
  {
    id: "data",
    n: "07",
    name: "Data & AI Intelligence",
    short: "Data",
    lead: "Your own data, turned into answers your team can act on.",
    featured: false,
    items: [
      { name: "Predictive Analytics", text: "" },
      { name: "AI-powered Dashboards", text: "" },
      { name: "Machine Learning", text: "" },
      { name: "RAG Systems", text: "" },
      { name: "Business Intelligence", text: "" },
    ],
  },
  {
    id: "cloud",
    n: "08",
    name: "Cloud & System Integration",
    short: "Cloud",
    lead: "The ground everything else stands on, connected and guarded.",
    featured: false,
    items: [
      { name: "Cloud Infrastructure", text: "" },
      { name: "API Development", text: "" },
      { name: "DevOps", text: "" },
      { name: "Custom Plugins", text: "" },
      { name: "MCP Servers", text: "" },
      { name: "Cybersecurity", text: "" },
    ],
  },
];

export const featured = services.filter((s) => s.featured);
export const shared = services.filter((s) => !s.featured);

export const site = {
  name: "Compass Nexus iQ",
  title: "Compass Nexus iQ | AI & Digital Engineering",
  description:
    "Engineering the next dimension of intelligence. From autonomous AI agents to immersive digital experiences, we design, build and deploy intelligent technology.",
  email: "access@compassnexusiq.com",
  place: "Technopark, Thiruvananthapuram, Kerala",
};
