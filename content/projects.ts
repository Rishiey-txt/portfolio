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

export interface Budget {
  title: string;
  caption: string;
  used: number;
  budget: number;
  unit: string;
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
  budget?: Budget;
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
    repo: "https://github.com/Rishiey-txt/Advanced-lane-follower",
    featured: true,
    role: "Solo — perception, control, embedded integration",
    period: "Aug — Dec 2025",
    domain: "Robotics · Computer Vision",
    metrics: [
      { value: "97.9", unit: "%", label: "Detection accuracy", context: "1,900-frame benchmark" },
      { value: "20", unit: "Hz", label: "Control loop", context: "sustained, 0 overruns" },
      { value: "7.9", unit: "ms", label: "Mean frame time", context: "against a 50 ms budget" },
    ],
    budget: {
      title: "Frame time against budget",
      caption: "A 20 Hz loop allows 50 ms per frame. Mean processing took 7.9 ms.",
      used: 7.9,
      budget: 50,
      unit: "ms",
    },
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
    stack: ["ROS 2 Humble", "Python", "YOLO", "OpenCV", "Label Studio", "Google Colab"],
    repo: "https://github.com/Rishiey-txt/rover_vision",
    role: "Software Subsystem Member — perception and integration",
    period: "Aug 2025 — Present",
    domain: "Robotics · Computer Vision",
    sections: [
      {
        id: "problem",
        index: "01",
        title: "Problem",
        body: [
          "An autonomous rover needed to detect and track objects reliably enough for the ROS 2 navigation stack to act on, using a camera and a 3D depth sensor that did not agree with each other about where anything was.",
        ],
        todo: "What was the rover being built for — a competition, a field task? State what the perception stack had to deliver for the mission to succeed.",
      },
      {
        id: "constraints",
        index: "02",
        title: "Constraints",
        bullets: [
          { term: "Coordinate frame drift", text: "camera and depth sensor reported different positions for the same object, so detections could not be trusted downstream." },
          { term: "ROS 2 Humble contract", text: "output had to fit the existing nav stack's topics and message types rather than define its own." },
          { term: "Hand-labelled data", text: "the training set was annotated in Label Studio and trained in Colab, so dataset size was bounded by available labelling time." },
        ],
        todo: "Add the hardware — which camera, which depth sensor, what compute is on the rover — and the real-time rate the nav stack expected.",
      },
      {
        id: "architecture",
        index: "03",
        title: "Architecture",
        body: [
          "ArUco markers provide a shared reference both sensors can see, letting the camera and depth streams be resolved into one coordinate frame before detections are published to the nav stack.",
        ],
        todo: "Draw the ROS 2 node graph — nodes, topics and message types. This is the diagram an interviewer will ask you to walk through.",
      },
      {
        id: "decisions",
        index: "04",
        title: "Key Decisions",
        todo: "Why ArUco markers for the sync rather than extrinsic calibration or an ICP-style alignment? Why YOLO over a classical detector, given the compute budget? Name what you rejected.",
      },
      {
        id: "outcome",
        index: "05",
        title: "Measured Outcome",
        body: [
          "Multi-sensor sync via ArUco markers and 3D depth eliminated the coordinate frame drift, and the detector was integrated with the ROS 2 Humble navigation stack.",
        ],
        todo: "This is the one section holding the project back — it currently has no numbers. Detection mAP, tracking rate in Hz, drift before and after in centimetres: any one measured figure here would put this project on the same footing as the lane follower.",
      },
      {
        id: "improve",
        index: "06",
        title: "What I'd Improve Next",
        todo: "What breaks first — lighting, distance, motion blur, marker occlusion? Naming a known limitation reads as engineering judgement, not weakness.",
      },
    ],
  },
  {
    slug: "call-center-compliance-api",
    title: "Call Center Compliance API",
    tagline: "Real-time compliance and analytics over call audio",
    summary: "Base64 audio → STT/NLP → SOP evaluation, sentiment scoring and vector-indexed semantic search.",
    stack: ["Python", "NLP", "LLMs", "Vector Databases", "REST APIs"],
    repo: "https://github.com/Rishiey-txt/call-center-api",
    role: "Solo — API design, NLP pipeline, retrieval",
    domain: "Backend · AI",
    sections: [
      {
        id: "problem",
        index: "01",
        title: "Problem",
        body: [
          "Call centre conversations have to be checked against standard operating procedures, but reviewing them by hand does not scale, and the calls themselves mix languages mid-sentence.",
        ],
        todo: "Who was this built for, and what was the manual process it replaced? One line on the review volume makes the case immediately.",
      },
      {
        id: "constraints",
        index: "02",
        title: "Constraints",
        bullets: [
          { term: "Mixed-language audio", text: "calls switch between Tamil/English and Hindi/English mid-sentence, which off-the-shelf monolingual models handle badly." },
          { term: "Audio over REST", text: "clients submit base64-encoded audio to an HTTP endpoint, so payload size and request duration both bound the design." },
          { term: "Custom authentication", text: "the API is exposed to external clients and had to carry its own auth rather than sit behind someone else's gateway." },
        ],
        todo: "Add the real numbers: typical call length, payload size ceiling, and the latency you targeted per request.",
      },
      {
        id: "architecture",
        index: "03",
        title: "Architecture",
        body: [
          "Base64 audio is decoded and passed through speech-to-text, then an NLP and LLM layer evaluates the transcript against SOP rules, scores sentiment, and classifies mixed-language segments. Transcripts are embedded into a vector index so past calls can be searched semantically.",
        ],
        todo: "Name the actual components — which STT model, which LLM, which vector database — and show the request path as a diagram.",
      },
      {
        id: "decisions",
        index: "04",
        title: "Key Decisions",
        todo: "Why a vector index rather than keyword search over transcripts? Why LLM evaluation rather than a rules engine for SOP checks? Each answer with the alternative you rejected.",
      },
      {
        id: "outcome",
        index: "05",
        title: "Measured Outcome",
        todo: "No measured figures exist for this project yet. Even one — SOP classification accuracy on a labelled sample, or median end-to-end latency per call — would change how this page reads.",
      },
      {
        id: "improve",
        index: "06",
        title: "What I'd Improve Next",
        todo: "Where does the mixed-language classifier fail? What happens on long calls or poor audio quality?",
      },
    ],
  },
  {
    slug: "aura-voice-companion",
    title: "AURA — Local Voice Companion",
    tagline: "Offline, privacy-first AI voice assistant",
    summary: "Offline, privacy-first assistant running entirely on Apple Silicon.",
    stack: ["FastAPI", "Next.js", "Ollama", "Kokoro-82M", "Apple Silicon"],
    repo: "https://github.com/Rishiey-txt/AI-voice-companion",
    role: "Solo — backend, model integration, interface",
    domain: "AI · Backend",
    metrics: [
      { value: "90", unit: "%", label: "Less external transmission", context: "against a cloud-assistant baseline" },
      { value: "1", unit: "s", label: "Local TTS response", context: "sub-second, measured on Apple Silicon" },
    ],
    sections: [
      {
        id: "problem",
        index: "01",
        title: "Problem",
        body: [
          "Mainstream voice assistants send everything you say to someone else's servers. AURA answers the same kinds of questions with the language model and the speech synthesis both running on the user's own machine.",
        ],
        todo: "What made you build this — a specific privacy concern, or curiosity about what local models could do? The honest answer is more interesting than the generic one.",
      },
      {
        id: "constraints",
        index: "02",
        title: "Constraints",
        bullets: [
          { term: "Everything runs locally", text: "no cloud inference, so model size is bounded by what Apple Silicon can hold and run at conversational speed." },
          { term: "Sub-second speech", text: "a voice assistant that pauses before speaking stops feeling like a conversation." },
          { term: "Two runtimes to bridge", text: "a FastAPI backend serving models and a Next.js interface, which have to stay in step during streaming responses." },
        ],
        todo: "Which Mac, how much unified memory, and which Ollama model size? Local-inference claims live or die on the hardware you state.",
      },
      {
        id: "architecture",
        index: "03",
        title: "Architecture",
        body: [
          "A Next.js interface talks to a FastAPI service that runs the language model through Ollama and synthesises speech with Kokoro-82M — the full loop from speech in to speech out stays on the machine.",
        ],
        todo: "Show the request path including where streaming starts, and say how speech-to-text is handled on the way in.",
      },
      {
        id: "decisions",
        index: "04",
        title: "Key Decisions",
        todo: "Why Kokoro-82M for TTS specifically? Why Ollama rather than running the model directly? Both are real choices with alternatives worth naming.",
      },
      {
        id: "outcome",
        index: "05",
        title: "Measured Outcome",
        body: [
          "External data transmission dropped by 90% against a cloud-assistant baseline, with local text-to-speech responding in under a second.",
        ],
        todo: "State how the 90% was measured — traffic captured over a fixed set of interactions, compared against which assistant? A measured number needs its method to survive scrutiny.",
      },
      {
        id: "improve",
        index: "06",
        title: "What I'd Improve Next",
        todo: "What can't it do that a cloud assistant can? Where does the local model's quality show its limits?",
      },
    ],
  },
];

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);
export const caseStudies = projects.filter((p) => p.sections?.length);
