export interface Metric {
  value: string;
  unit: string;
  label: string;
  /** Provenance is required — P2: no number without stated context. */
  context: string;
}

export interface CaseSection {
  id: string;
  index: string;
  title: string;
  /** Paragraphs / list items the owner has written. Empty = not yet written. */
  body?: string[];
  bullets?: { term?: string; text: string }[];
  /** Shown as a visible "needs input" panel until `body` is filled in. */
  todo?: string;
}

export interface Project {
  slug: string;
  title: string;
  tagline: string;
  summary: string;
  stack: string[];
  repo: string;
  featured?: boolean;
  role?: string;
  period?: string;
  domain?: string;
  metrics?: Metric[];
  /** Present = the project has a case study route. */
  sections?: CaseSection[];
}

export const projects: Project[] = [
  {
    slug: "advanced-lane-follower",
    title: "Advanced Lane Follower",
    tagline: "Real-time vision and control for an Ackermann-steered vehicle",
    summary: "Real-time vision and control for an Ackermann-steered vehicle.",
    stack: ["Python", "OpenCV", "NumPy", "PySerial", "Pure Pursuit"],
    repo: "https://github.com/Rishiey-txt/advanced-lane-follower",
    featured: true,
    role: "Solo — perception, control, embedded integration",
    period: "Aug — Dec 2025",
    domain: "Robotics · Computer Vision",
    metrics: [
      { value: "97.9", unit: "%", label: "Detection accuracy", context: "1,900-frame benchmark" },
      { value: "20", unit: "Hz", label: "Control loop", context: "sustained, 0 overruns" },
      { value: "7.9", unit: "ms", label: "Mean frame time", context: "against a 50 ms budget" },
    ],
    sections: [
      {
        id: "problem",
        index: "01",
        title: "Problem",
        body: [
          "An Ackermann-steered vehicle had to hold a lane from a single forward camera, with steering commands issued over a serial link to the microcontroller — no LiDAR, no GPS, no prior map.",
        ],
        todo: "What was the vehicle for, and what failed before this system existed? One paragraph on why lane-holding was the bottleneck.",
      },
      {
        id: "constraints",
        index: "02",
        title: "Constraints",
        bullets: [
          { term: "50 ms per frame", text: "the control loop runs at 20 Hz, and a late frame is a missed actuation, not a slow one." },
          { term: "One camera", text: "no depth, no redundancy — every geometric estimate comes from a single monocular view." },
          { term: "Serial actuation", text: "steering goes out over PySerial, so loop timing is bounded by the link, not just by vision." },
          { term: "Commodity compute", text: "no GPU inference budget, so the pipeline is classical CV by necessity rather than preference." },
        ],
        todo: "Add the hardware: which board, which camera, what serial baud rate? Those specifics are what make constraints credible.",
      },
      {
        id: "architecture",
        index: "03",
        title: "Architecture",
        todo: "Replace the stage sketch with the real pipeline — ideally a Mermaid diagram rendered to static SVG. Name each stage as it exists in your code.",
      },
      {
        id: "decisions",
        index: "04",
        title: "Key Decisions",
        todo: "Two or three decisions, each naming the alternative you rejected — e.g. pure pursuit over Stanley control, and why. This section is what separates a writeup from a README.",
      },
      {
        id: "outcome",
        index: "05",
        title: "Measured Outcome",
        todo: "The numbers are already provenance-tagged. Add how the benchmark was captured: one run or many, which track, and what counted as a detection.",
      },
      {
        id: "improve",
        index: "06",
        title: "What I'd Improve Next",
        todo: "The highest-value section on the page. What breaks first — night, rain, sharp curvature, occlusion? Name the failure mode you already know about.",
      },
    ],
  },
  {
    slug: "rover-perception-pipeline",
    title: "Rover Perception & Tracking",
    tagline: "YOLO detection wired into the ROS 2 Humble nav stack",
    summary: "YOLO detection wired into the ROS 2 Humble nav stack for the Ad Astra Rover Team.",
    stack: ["ROS 2", "YOLO", "OpenCV", "Label Studio"],
    repo: "https://github.com/Rishiey-txt",
    domain: "Robotics · Computer Vision",
  },
  {
    slug: "call-center-compliance-api",
    title: "Call Center Compliance API",
    tagline: "Real-time compliance and analytics over call audio",
    summary: "Base64 audio → STT/NLP → SOP evaluation, sentiment scoring and vector-indexed semantic search.",
    stack: ["Python", "NLP", "LLMs", "Vector DBs"],
    repo: "https://github.com/Rishiey-txt",
    domain: "Backend · AI",
  },
  {
    slug: "aura-voice-companion",
    title: "AURA — Local Voice Companion",
    tagline: "Offline, privacy-first AI voice assistant",
    summary: "Offline, privacy-first assistant running entirely on Apple Silicon.",
    stack: ["FastAPI", "Next.js", "Ollama", "Kokoro-82M"],
    repo: "https://github.com/Rishiey-txt",
    domain: "AI · Backend",
  },
];

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);
export const caseStudies = projects.filter((p) => p.sections?.length);
