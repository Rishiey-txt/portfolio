export interface Social {
  platform: "github" | "linkedin" | "instagram" | "x";
  label: string;
  url: string;
}

export const profile = {
  name: "Maharishi M",
  firstName: "Maharishi",
  title: "Software Development Engineer",
  specialties: ["Computer Vision", "Robotics", "AI/ML", "Backend"],
  tagline:
    "CS undergraduate building real-time computer-vision and robotics pipelines, " +
    "AI systems, and the REST APIs behind them — in Python, C++ and JavaScript.",
  location: "Chennai, India",
  email: "maharishi6002@gmail.com",
  resumeUrl: "/resume/Maharishi_M_SDE1_Resume.pdf",
  avatarUrl: "/images/avatar.jpg",
  about: {
    lead: "Hi, I'm Maharishi — a Computer Science student who loves building software that interacts with the real world.",
    body: [
      "My work sits at the intersection of backend engineering, AI, and robotics. Whether I'm writing a computer-vision pipeline for an autonomous rover, building a privacy-first AI voice companion, or designing scalable REST APIs, I enjoy turning complex problems into working solutions.",
      "I spend most of my time in Python, C++, Node.js and FastAPI. I genuinely enjoy the gritty parts of engineering — optimising a lane-tracking system to run under 8 milliseconds, or debugging coordinate drift in a navigation stack. Ultimately I just like designing solid systems and tackling interesting technical problems.",
    ],
    facts: [
      { label: "Currently", value: "Software Subsystem Member, Ad Astra Rover Team" },
      { label: "Studying", value: "Integrated M.Tech CSE, Sri Sairam Engineering College" },
      { label: "Based in", value: "Chennai, India" },
      { label: "Focus", value: "Computer vision · Robotics · AI/ML" },
      { label: "Works in", value: "Python · C++ · ROS 2 · OpenCV · FastAPI" },
    ],
  },
  socials: [
    { platform: "github", label: "GitHub", url: "https://github.com/Rishiey-txt" },
    { platform: "linkedin", label: "LinkedIn", url: "https://linkedin.com/in/maharishi2006" },
    { platform: "instagram", label: "Instagram", url: "https://www.instagram.com/rishiii07_/" },
    { platform: "x", label: "X", url: "https://x.com/Rishiiiey" },
  ] satisfies Social[],
} as const;

export type Profile = typeof profile;
