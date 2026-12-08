import type { AchievementCriteria } from "../lib/types.ts";
import { module01 } from "./module-01.ts";
import { module02 } from "./module-02.ts";
import { module03 } from "./module-03.ts";
import { module04 } from "./module-04.ts";
import { module05 } from "./module-05.ts";
import { module06 } from "./module-06.ts";
import { module07 } from "./module-07.ts";
import { module08 } from "./module-08.ts";
import { module09 } from "./module-09.ts";
import { module10 } from "./module-10.ts";
import { module11 } from "./module-11.ts";
import { module12 } from "./module-12.ts";
import { module13 } from "./module-13.ts";
import { module14 } from "./module-14.ts";
import type { ModuleSpec } from "./author.ts";

export const COURSE = {
  slug: "come-and-master-nodejs",
  title: "Come & Master Node.js",
  description:
    "A complete, practical path from your first line of JavaScript to deploying a tested, secure full-stack application with Node.js, Express, PostgreSQL and React.",
};

/** Bump when seeded content changes so that it is re-applied on the next boot. */
export const CONTENT_VERSION = "2026.05.3";

export const MODULES: ModuleSpec[] = [
  module01,
  module02,
  module03,
  module04,
  module05,
  module06,
  module07,
  module08,
  module09,
  module10,
  module11,
  module12,
  module13,
  module14,
];

export interface AchievementSpec {
  slug: string;
  title: string;
  description: string;
  icon: string;
  xpReward: number;
  coinsReward: number;
  criteria: AchievementCriteria;
}

const BASE_ACHIEVEMENTS: AchievementSpec[] = [
  {
    slug: "first-boot",
    title: "First Boot",
    description: "Complete your first lesson assessment.",
    icon: "spark",
    xpReward: 50,
    coinsReward: 10,
    criteria: { type: "first_lesson" },
  },
  {
    slug: "hello-runtime",
    title: "Hello, Runtime",
    description: "Pass your first practical coding exercise.",
    icon: "code",
    xpReward: 50,
    coinsReward: 10,
    criteria: { type: "first_exercise" },
  },
  {
    slug: "apprentice-engineer",
    title: "Apprentice Engineer",
    description: "Complete 10 lessons.",
    icon: "wrench",
    xpReward: 120,
    coinsReward: 30,
    criteria: { type: "lessons_completed", count: 10 },
  },
  {
    slug: "journeyman",
    title: "Journeyman",
    description: "Complete 50 lessons.",
    icon: "compass",
    xpReward: 300,
    coinsReward: 80,
    criteria: { type: "lessons_completed", count: 50 },
  },
  {
    slug: "senior-engineer",
    title: "Senior Engineer",
    description: "Complete 150 lessons.",
    icon: "crown",
    xpReward: 800,
    coinsReward: 200,
    criteria: { type: "lessons_completed", count: 150 },
  },
  {
    slug: "fixer",
    title: "Fixer",
    description: "Pass 10 coding exercises.",
    icon: "bug",
    xpReward: 150,
    coinsReward: 40,
    criteria: { type: "exercises_passed", count: 10 },
  },
  {
    slug: "master-mechanic",
    title: "Master Mechanic",
    description: "Pass 50 coding exercises.",
    icon: "gear",
    xpReward: 500,
    coinsReward: 120,
    criteria: { type: "exercises_passed", count: 50 },
  },
  {
    slug: "flawless",
    title: "Flawless",
    description: "Score 100% on a module assessment.",
    icon: "target",
    xpReward: 150,
    coinsReward: 40,
    criteria: { type: "perfect_assessment" },
  },
  {
    slug: "three-days-running",
    title: "Three Days Running",
    description: "Learn on three consecutive days.",
    icon: "flame",
    xpReward: 100,
    coinsReward: 25,
    criteria: { type: "streak", count: 3 },
  },
  {
    slug: "week-of-runtime",
    title: "Week of Runtime",
    description: "Learn on seven consecutive days.",
    icon: "flame",
    xpReward: 250,
    coinsReward: 60,
    criteria: { type: "streak", count: 7 },
  },
  {
    slug: "boss-defeated",
    title: "Boss Defeated",
    description: "Pass your first module assessment.",
    icon: "shield",
    xpReward: 200,
    coinsReward: 50,
    criteria: { type: "boss", count: 1 },
  },
  {
    slug: "rising-level",
    title: "Rising Engineer",
    description: "Reach level 5.",
    icon: "star",
    xpReward: 200,
    coinsReward: 50,
    criteria: { type: "level", count: 5 },
  },
  {
    slug: "certified-builder",
    title: "Certified Builder",
    description: "Complete every capstone milestone.",
    icon: "award",
    xpReward: 1000,
    coinsReward: 300,
    criteria: { type: "capstone" },
  },
];

export const ACHIEVEMENTS: AchievementSpec[] = [
  ...BASE_ACHIEVEMENTS,
  ...MODULES.map((m) => ({
    slug: `${m.slug}-cleared`,
    title: `${m.region.name} Cleared`,
    description: `Pass the ${m.title} assessment.`,
    icon: "map",
    xpReward: 120,
    coinsReward: 30,
    criteria: { type: "module_completed" as const, moduleSlug: m.slug },
  })),
];

export const CAPSTONE_MILESTONES = [
  {
    key: "design",
    title: "Design the application",
    moduleSlug: "javascript-fundamentals",
    requirements: [
      "A one-page design document describing the users (admin, teacher), the main screens and the data each screen needs.",
      "An entity list for students, classes, subjects and grades with the relationships between them drawn as a diagram.",
      "A list of at least 8 API endpoints with their HTTP method and purpose.",
    ],
  },
  {
    key: "backend",
    title: "Create the backend",
    moduleSlug: "nodejs-fundamentals",
    requirements: [
      "A Node.js project with a clear folder structure (routes, controllers, services, middleware).",
      "npm scripts for start, dev and test.",
      "The server starts and responds to GET /health with status 200.",
    ],
  },
  {
    key: "endpoints",
    title: "Build REST endpoints",
    moduleSlug: "expressjs",
    requirements: [
      "CRUD endpoints for students, classes, subjects and grades using the correct HTTP methods and status codes.",
      "Route parameters and query parameters used for filtering and pagination.",
      "A 404 handler and a central error-handling middleware.",
    ],
  },
  {
    key: "database",
    title: "Connect PostgreSQL",
    moduleSlug: "databases-and-postgresql",
    requirements: [
      "Tables with primary keys, foreign keys and constraints created through migrations.",
      "All queries parameterised; no string concatenation of user input.",
      "A connection pool configured from environment variables.",
    ],
  },
  {
    key: "authentication",
    title: "Implement authentication",
    moduleSlug: "authentication-and-authorisation",
    requirements: [
      "Registration and login with passwords hashed using bcrypt or Argon2.",
      "Sessions or tokens issued in HTTP-only cookies and verified by middleware.",
      "Password reset flow that does not reveal whether an email exists.",
    ],
  },
  {
    key: "authorisation",
    title: "Add authorisation",
    moduleSlug: "authentication-and-authorisation",
    requirements: [
      "Admin and teacher roles enforced on the server for every protected endpoint.",
      "A teacher can only see and edit their own classes.",
      "Unauthorised requests return 401 or 403 with a JSON error body.",
    ],
  },
  {
    key: "react",
    title: "Build the React interface",
    moduleSlug: "frontend-integration-and-react",
    requirements: [
      "Pages for login, dashboard, students, classes, subjects and grades built from reusable components.",
      "Client-side routing with protected routes for authenticated users.",
      "Loading, empty and error states for every data view.",
    ],
  },
  {
    key: "integration",
    title: "Integrate frontend and backend",
    moduleSlug: "frontend-integration-and-react",
    requirements: [
      "All data loaded from and saved to the API; no data hard-coded in the interface.",
      "Search, filtering and pagination work end to end.",
      "Form validation on the client and on the server with matching rules.",
    ],
  },
  {
    key: "test-secure",
    title: "Test and secure the application",
    moduleSlug: "testing-and-debugging",
    requirements: [
      "Automated tests for at least 10 API endpoints, including authentication and authorisation cases.",
      "Input validation on every endpoint and security headers enabled.",
      "Rate limiting on login and no secrets committed to the repository.",
    ],
  },
  {
    key: "deploy",
    title: "Deploy the finished product",
    moduleSlug: "deployment-and-production",
    requirements: [
      "The application runs in production with environment variables, HTTPS and a production database.",
      "A /health endpoint and structured logging are in place.",
      "A README explains how to install, run, test and deploy the project.",
    ],
  },
];

export const CAPSTONE_RUBRIC = [
  { criterion: "Data model and migrations", weight: 15, excellent: "Normalised schema with constraints, foreign keys and repeatable migrations.", acceptable: "Tables work but constraints or migrations are incomplete." },
  { criterion: "REST API design", weight: 15, excellent: "Consistent resource naming, correct methods and status codes, predictable JSON errors.", acceptable: "Endpoints work but naming or status codes are inconsistent." },
  { criterion: "Authentication and authorisation", weight: 20, excellent: "Hashed passwords, secure cookies, role checks on every protected route.", acceptable: "Login works but some routes are missing role checks." },
  { criterion: "Validation and security", weight: 15, excellent: "Every input validated, parameterised queries, headers, rate limiting, no leaked secrets.", acceptable: "Basic validation only; some gaps remain." },
  { criterion: "Frontend quality", weight: 15, excellent: "Responsive, accessible, with loading, empty and error states.", acceptable: "Functional but missing states or responsiveness." },
  { criterion: "Testing", weight: 10, excellent: "Unit and integration tests cover happy paths, validation and permissions.", acceptable: "A few happy-path tests only." },
  { criterion: "Deployment and documentation", weight: 10, excellent: "Deployed with HTTPS, health check and a clear README.", acceptable: "Runs locally with partial documentation." },
];
