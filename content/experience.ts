export interface TimelineEntry {
  when: string;
  role: string;
  org: string;
  orgLogo?: string;
  current?: boolean;
  points?: string[];
}

export const timeline: TimelineEntry[] = [
  {
    when: "Aug 2025 — Present",
    role: "Software Subsystem Member",
    org: "Ad Astra Rover Team · Sri Sairam Techno Incubation Center",
    orgLogo: "/images/adastra-logo.png",
    current: true,
    points: [
      "Authored the Software Test Plan covering perception, navigation and telemetry subsystems.",
      "Automated telemetry collection and dashboard reporting.",
      "Set up and documented reproducible ROS 2 Humble environments.",
    ],
  },
  {
    when: "May 2026",
    role: "Team Leader",
    org: "National-Level Competitive Programming Contest",
  },
  {
    when: "2024 — May 2029 (expected)",
    role: "Integrated M.Tech, Computer Science & Engineering",
    org: "Sri Sairam Engineering College, Chennai",
  },
];

export const certifications = [
  "LeetCode 50 Days Badge (2025)",
  "CrewAI Certification — multi-agent systems",
  "Internshala Web Development Certified Training",
];
