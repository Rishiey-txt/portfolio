/** `icon` is a simple-icons slug, a `g:` generic glyph key, or null for typographic chips. */
export interface Skill {
  name: string;
  icon: string | null;
  usedIn?: string[];
}
export interface SkillCategory {
  label: string;
  items: Skill[];
}

export const skills: SkillCategory[] = [
  {
    label: "Robotics & Computer Vision",
    items: [
      { name: "ROS 2 (Humble)", icon: "ros", usedIn: ["rover-perception-pipeline"] },
      { name: "YOLO", icon: "ultralytics", usedIn: ["rover-perception-pipeline"] },
      { name: "OpenCV", icon: "opencv", usedIn: ["advanced-lane-follower", "rover-perception-pipeline"] },
      { name: "NumPy", icon: "numpy", usedIn: ["advanced-lane-follower"] },
      { name: "Label Studio", icon: null, usedIn: ["rover-perception-pipeline"] },
      { name: "Google Colab", icon: "googlecolab", usedIn: ["rover-perception-pipeline"] },
      { name: "Serial / Embedded", icon: "g:serial", usedIn: ["advanced-lane-follower"] },
    ],
  },
  {
    label: "AI & Machine Learning",
    items: [
      { name: "Ollama", icon: "ollama", usedIn: ["aura-voice-companion"] },
      { name: "CrewAI", icon: "crewai" },
      { name: "LLMs", icon: "g:llm", usedIn: ["call-center-compliance-api", "aura-voice-companion"] },
      { name: "NLP", icon: "g:nlp", usedIn: ["call-center-compliance-api"] },
      { name: "Vector Databases", icon: "g:vectordb", usedIn: ["call-center-compliance-api"] },
    ],
  },
  {
    label: "Backend & APIs",
    items: [
      { name: "FastAPI", icon: "fastapi", usedIn: ["aura-voice-companion", "call-center-compliance-api"] },
      { name: "Node.js", icon: "nodedotjs" },
      { name: "Express.js", icon: "express" },
      { name: "REST APIs", icon: "g:rest", usedIn: ["call-center-compliance-api"] },
      { name: "MongoDB Atlas", icon: "mongodb" },
      { name: "Postman", icon: "postman" },
      { name: "Railway", icon: "railway" },
    ],
  },
  {
    label: "Languages",
    items: [
      { name: "Python", icon: "python", usedIn: ["advanced-lane-follower", "rover-perception-pipeline", "call-center-compliance-api", "aura-voice-companion"] },
      { name: "C++", icon: "cplusplus" },
      { name: "SQL", icon: "g:sql" },
      { name: "JavaScript", icon: "javascript", usedIn: ["aura-voice-companion"] },
      { name: "PHP", icon: "php" },
      { name: "HTML/CSS", icon: "html5", usedIn: ["aura-voice-companion"] },
    ],
  },
  {
    label: "Tooling",
    items: [
      { name: "Git", icon: "git" },
      { name: "GitHub", icon: "github" },
      { name: "Docker", icon: "docker" },
      { name: "CI/CD", icon: "githubactions" },
      { name: "Next.js", icon: "nextdotjs", usedIn: ["aura-voice-companion"] },
      { name: "React", icon: "react", usedIn: ["aura-voice-companion"] },
      { name: "DBMS", icon: "g:dbms" },
    ],
  },
  {
    label: "Concepts",
    items: [
      { name: "OOP", icon: null },
      { name: "Data Structures & Algorithms", icon: null },
      { name: "System Design", icon: null },
      { name: "Multithreading", icon: "g:thread" },
    ],
  },
];
