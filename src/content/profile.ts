export const profile = {
  name: "Maharishi M",
  title: "Software Development Engineer",
  specialties: ["Backend", "Computer Vision", "Robotics"],
  tagline:
    "CS undergraduate building REST APIs, full-stack web applications, and real-time computer-vision and robotics pipelines in Python, C++ and JavaScript.",
  summary:
    "Skilled in backend development (FastAPI, Node.js/Express), DSA, Git/GitHub, Docker, CI/CD, and NoSQL data stores, with a strong foundation in OOP, debugging, and system integration.",
  location: "Chennai, India",
  email: "maharishi6002@gmail.com",
  resumeUrl: "/resume/Maharishi_M_SDE1_Resume.pdf",
  socials: [
    { platform: "github", handle: "Rishiey-txt", url: "https://github.com/Rishiey-txt" },
    { platform: "linkedin", handle: "maharishi2006", url: "https://linkedin.com/in/maharishi2006" },
  ],
  availability: { status: "seeking", note: "Open to SDE-1 roles · Graduating May 2029" },
} as const;

export const stats = [
  { value: "20", unit: "Hz", label: "Control loop frequency" },
  { value: "97.9", unit: "%", label: "Lane detection accuracy" },
  { value: "7.9", unit: "ms", label: "Mean frame time" },
  { value: "8.4", unit: "", label: "GPA" },
] as const;
