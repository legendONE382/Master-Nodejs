import { ex, mcq, order, predict, test, tf, topic, type ModuleSpec } from "./author.ts";

export const module05: ModuleSpec = {
  slug: "npm-and-project-management",
  title: "npm and Project Management",
  description:
    "Manage dependencies and project configuration: package.json, the lock file, semantic versioning, scripts, npx, environment files, .gitignore and security auditing.",
  order: 5,
  region: {
    slug: "package-market",
    name: "Package Market",
    tagline: "Everything you need, if you know what to ask for.",
    theme: { ground: "#8a6a4a", groundAlt: "#7a5c40", path: "#f0d9b5", accent: "#ff8a7a", water: "#2f6f8f", prop: "flags" },
    mentor: { name: "Mama Dep", role: "Market Trader", color: "#b3541e" },
    world: { x: 0.38, y: 0.24 },
  },
  topics: [
    topic("npm-in-depth", "npm in depth", "How npm resolves packages, where they are installed and what the registry does.", {
      objectives: ["Explain what the npm registry is", "Understand node_modules resolution", "Use npm ls, view and why"],
      text: [
        "npm is both a command-line tool and a registry of packages. When you run `npm install express`, npm downloads the package and its dependencies into `node_modules`, records the direct dependency in `package.json` and writes exact versions to `package-lock.json`. Node.js resolves `require('express')` by looking in `node_modules` folders, walking up the directory tree.",
        "Useful commands: `npm ls` shows the installed tree, `npm view express` shows registry metadata, `npm explain package` tells you why a package is installed, and `npm why` is an alias. A flat `node_modules` means most packages sit at the top level, with duplicates nested only when versions conflict.",
      ],
      code: { language: "bash", code: `$ npm view express version
$ npm ls --depth=0
$ npm explain cookie
$ npm config get registry`, explanation: ["view shows metadata from the registry.", "ls --depth=0 lists your direct dependencies.", "explain shows which package depends on another."], runnable: false },
      mistake: { title: "Deleting node_modules and reinstalling to fix every problem", body: "It works but is slow. Read the error first: npm explain and npm ls usually point to the cause." },
      checks: [mcq("Where does Node.js look for third-party modules?", ["The registry", "node_modules folders, walking up the directory tree", "The home directory", "The global folder only"], 1, "Node resolves packages by searching node_modules in the current directory and each parent.", "It searches the folder tree."), tf("npm view shows information from the registry.", true, "npm view fetches package metadata such as versions and dependencies.", "It queries the registry.")],
    }),
    topic("npm-init", "npm init", "Create a package.json for a new project.", {
      objectives: ["Create package.json", "Explain each default field", "Use the -y flag"],
      text: [
        "`npm init` asks a few questions and writes a `package.json`. `npm init -y` accepts the defaults. The generated file contains `name`, `version`, `description`, `main`, `scripts`, `keywords`, `author`, `license` and `type`. You can edit it afterwards; it is just JSON.",
        "Two fields matter immediately: `main` (or `exports`) tells Node which file to load when someone requires your package, and `type` decides whether `.js` files are CommonJS (default) or ES modules (`\"module\"`).",
      ],
      code: { language: "json", code: `{
  "name": "student-api",
  "version": "1.0.0",
  "description": "Student management REST API",
  "main": "src/index.js",
  "type": "module",
  "scripts": { "start": "node src/index.js", "test": "node --test" },
  "license": "MIT"
}`, explanation: ["name and version identify the package.", "main is the entry file.", "type: module enables ES module syntax.", "scripts define commands you can run with npm run."], runnable: false },
      mistake: { title: "Leaving the name as a placeholder", body: "A package name must be lowercase and URL-safe. Rename it before publishing or sharing." },
      checks: [mcq("Which field decides whether .js files are ES modules?", ["main", "type", "module", "exports"], 1, "type: \"module\" makes .js files ES modules; the default is CommonJS.", "It is called type."), tf("package.json can be edited by hand.", true, "It is a plain JSON file; npm reads it on the next command.", "It is just JSON.")],
    }),
    topic("package-json", "package.json", "The manifest of a Node.js project: metadata, scripts and dependencies.", {
      objectives: ["Describe the main fields", "Separate dependencies from devDependencies", "Use exports and engines"],
      text: [
        "`package.json` is the manifest of your project. It records the name, version, entry point, scripts, dependencies and engine requirements. `dependencies` are packages needed at runtime; `devDependencies` are needed only for development and testing (test runners, linters, bundlers) and are skipped in production installs.",
        "Two more fields are worth knowing. `engines` declares which Node.js versions your package supports. `exports` defines exactly which files consumers can import, which lets you change your internal structure without breaking them.",
      ],
      code: { language: "json", code: `{
  "name": "student-api",
  "version": "1.0.0",
  "type": "module",
  "engines": { "node": ">=20" },
  "scripts": { "start": "node src/index.js", "dev": "node --watch src/index.js", "test": "node --test" },
  "dependencies": { "express": "^4.21.0", "pg": "^8.13.0" },
  "devDependencies": { "vitest": "^2.1.0" }
}`, explanation: ["engines documents the supported Node.js versions.", "scripts are shortcuts for longer commands.", "Runtime packages are in dependencies; tools are in devDependencies."], runnable: false },
      mistake: { title: "Putting test tools in dependencies", body: "Test runners and linters are not needed in production. Put them in devDependencies so production images stay smaller." },
      checks: [mcq("Where should a test runner be listed?", ["dependencies", "devDependencies", "peerDependencies", "scripts"], 1, "Tools used only during development belong in devDependencies.", "They are not needed at runtime."), tf("The exports field controls which files consumers can import.", true, "exports defines the public entry points of a package.", "It limits the public surface.")],
    }),
    topic("package-lock-json", "package-lock.json", "The exact dependency tree, so every install is identical.", {
      objectives: ["Explain why the lock file exists", "Commit the lock file", "Use npm ci in CI"],
      text: [
        "`package.json` records version ranges (`^4.21.0`), so a fresh install months later could pick up a newer minor version. `package-lock.json` records the exact version of every package in the tree, including transitive dependencies, plus integrity hashes. With the lock file, `npm install` produces the same tree on every machine.",
        "Always commit the lock file. In CI and production use `npm ci`, which installs strictly from the lock file and fails if package.json and the lock are out of sync. That makes builds reproducible.",
      ],
      code: { language: "bash", code: `$ npm install          # updates the lock file if needed
$ npm ci               # clean, reproducible install from the lock file
$ git add package-lock.json`, explanation: ["npm install may update the lock file.", "npm ci deletes node_modules and installs exactly what the lock file says.", "The lock file belongs in version control."], runnable: false },
      mistake: { title: "Adding package-lock.json to .gitignore", body: "Without the lock file, every environment can install different versions and you lose reproducible builds." },
      checks: [mcq("What does package-lock.json guarantee?", ["Faster installs", "The same exact dependency versions on every install", "Fewer dependencies", "Automatic updates"], 1, "The lock file pins every version and integrity hash in the tree.", "Reproducibility."), mcq("Which command should CI use?", ["npm install", "npm ci", "npm update", "npm init"], 1, "npm ci installs strictly from the lock file and fails on mismatch.", "The command made for CI.")],
    }),
    topic("dependencies", "Dependencies", "Declare what your project needs at runtime.", {
      objectives: ["Add a runtime dependency", "Understand version ranges", "Check licences and maintenance"],
      text: [
        "A runtime dependency is a package your application needs to work. `npm install express` adds it to `dependencies`. Each dependency is a piece of code you did not write and must trust: it runs inside your process with full access to your files and network.",
        "Before adding a package, check that it is maintained, has a clear licence, has few dependencies of its own and solves a real problem. A small, well-understood function is often better written by you than pulled in as a dependency.",
      ],
      code: { language: "bash", code: `$ npm install express pg
$ npm ls --depth=0
student-api@1.0.0
├── express@4.21.2
└── pg@8.13.1`, explanation: ["Both packages are saved to dependencies.", "ls shows what was installed and at which version.", "Transitive dependencies are hidden by --depth=0."], runnable: false },
      mistake: { title: "Adding dependencies for trivial tasks", body: "Every dependency is a maintenance and security obligation. Use the platform when it is enough." },
      checks: [mcq("What does npm install express do by default?", ["Installs globally", "Adds express to dependencies and updates the lock file", "Only downloads the tarball", "Updates all packages"], 1, "A plain install saves the package to dependencies and records it in the lock file.", "It is saved to the manifest."), tf("Dependencies run inside your process with your privileges.", true, "npm packages execute as ordinary code in your application, so choose them carefully.", "They are not sandboxed.")],
    }),
    topic("development-dependencies", "Development dependencies", "Tools that help you build and test but never ship.", {
      objectives: ["Install with -D", "Know what belongs there", "Exclude them from production"],
      text: [
        "Development dependencies are packages used only while developing: test runners, linters, formatters, bundlers, type checkers. Install them with `npm install -D name`, which records them under `devDependencies`.",
        "Production installs skip them: `npm ci --omit=dev` or `NODE_ENV=production npm install`. This keeps images smaller and reduces the attack surface. If your application imports a package at runtime, it must be in `dependencies`, not `devDependencies`.",
      ],
      code: { language: "bash", code: `$ npm install -D vitest eslint prettier
$ npm ci --omit=dev        # production install without dev tools`, explanation: ["-D saves under devDependencies.", "Production installs omit them.", "If the app imports it at runtime, it is not a dev dependency."], runnable: false },
      mistake: { title: "Putting a runtime import in devDependencies", body: "The app crashes in production with 'Cannot find module'. Anything imported by the running app belongs in dependencies." },
      checks: [mcq("Which flag installs a development dependency?", ["-g", "-D", "-S", "-p"], 1, "-D (or --save-dev) records the package under devDependencies.", "It stands for dev."), tf("Production installs include devDependencies by default.", false, "They are omitted in production installs, for example with npm ci --omit=dev.", "The whole point is to skip them.")],
    }),
    topic("installing-and-uninstalling-packages", "Installing and uninstalling packages", "Add, remove and inspect packages, and install exact versions when you need to.", {
      objectives: ["Install specific versions", "Uninstall packages", "Install without saving"],
      text: [
        "Install the latest version with `npm install name`, a specific version with `npm install name@4.21.2`, or a range with `npm install name@^4`. `npm uninstall name` removes the package and updates both package.json and the lock file. `npm install name --no-save` installs for a quick experiment without touching the manifest.",
        "To see what would change before installing, use `npm install --dry-run`. To find out which versions are available, use `npm view name versions`.",
      ],
      code: { language: "bash", code: `$ npm install express@4.21.2
$ npm install --dry-run helmet
$ npm uninstall morgan
$ npm view express versions --json | tail -5`, explanation: ["name@version pins the exact version.", "--dry-run reports what would happen without changing anything.", "uninstall removes the package and updates the files."], runnable: false },
      mistake: { title: "Editing package.json by hand to remove a package", body: "The lock file and node_modules will be out of sync. Use npm uninstall." },
      checks: [mcq("Which command installs version 4.21.2 of express?", ["npm install express 4.21.2", "npm install express@4.21.2", "npm install express --version 4.21.2", "npm add express@4"], 1, "The @version suffix selects a version.", "The @ separates name and version."), tf("npm uninstall updates package.json and package-lock.json.", true, "The uninstall command removes the entry from both files and from node_modules.", "It keeps everything in sync.")],
    }),
    topic("updating-packages", "Updating packages", "Keep dependencies current without breaking your project.", {
      objectives: ["Check for outdated packages", "Update within ranges and beyond", "Read changelogs"],
      text: [
        "`npm outdated` lists packages with a newer version available, showing the current version, the latest version allowed by your range and the latest version overall. `npm update` installs the newest versions allowed by the ranges in package.json and updates the lock file. To move to a new major version, install it explicitly (`npm install name@latest`) and read the changelog for breaking changes.",
        "Update regularly in small steps rather than once a year. Small, frequent updates are easy to test; a huge jump is not. Automated tools such as Dependabot can propose updates as pull requests.",
      ],
      code: { language: "bash", code: `$ npm outdated
Package   Current  Wanted  Latest
express   4.19.2   4.21.2  5.1.0
$ npm update            # 4.19.2 -> 4.21.2 (within ^4.19.2)
$ npm install express@latest   # 5.1.0, a major upgrade`, explanation: ["Wanted is the newest version allowed by the range; Latest is the newest overall.", "npm update respects the ranges in package.json.", "A major upgrade must be requested explicitly."], runnable: false },
      mistake: { title: "Updating majors without reading the changelog", body: "Major versions change APIs. Read the migration guide and run your tests before deploying." },
      checks: [mcq("What does npm update do?", ["Installs the latest version of everything, ignoring ranges", "Updates packages to the newest versions allowed by the ranges in package.json", "Removes outdated packages", "Updates Node.js"], 1, "npm update respects the version ranges declared in package.json.", "It stays within the ranges."), tf("A major version bump can contain breaking changes.", true, "By convention major versions may change the public API.", "What does the major number signal?")],
    }),
    topic("semantic-versioning", "Semantic versioning", "Read and write version numbers: major, minor and patch.", {
      objectives: ["Explain MAJOR.MINOR.PATCH", "Use ^ and ~ ranges", "Understand pre-release versions"],
      text: [
        "**Semantic versioning** uses three numbers: `MAJOR.MINOR.PATCH`. A patch release fixes bugs, a minor release adds features without breaking existing code, and a major release changes the API in a way that can break callers. Version `2.4.1` is major 2, minor 4, patch 1.",
        "Ranges let you receive updates safely. `^2.4.1` allows any version from 2.4.1 up to but not including 3.0.0 (the default for npm). `~2.4.1` allows only patch updates up to 2.5.0. `2.4.1` pins the exact version. Pre-release versions such as `3.0.0-beta.1` are excluded from ranges unless requested.",
      ],
      diagram: { kind: "flow", title: "Semantic versioning", nodes: [{ label: "2", note: "major: breaking changes", tone: "warn" }, { label: "4", note: "minor: new features" }, { label: "1", note: "patch: bug fixes", tone: "good" }] },
      code: { code: `const semver = {
  "^2.4.1": ">=2.4.1 <3.0.0",
  "~2.4.1": ">=2.4.1 <2.5.0",
  "2.4.1": "exactly 2.4.1",
};
for (const [range, meaning] of Object.entries(semver)) console.log(range, "→", meaning);`, explanation: ["The caret allows minor and patch updates within the same major version.", "The tilde allows only patch updates.", "An exact version receives no automatic updates."] },
      mistake: { title: "Using ^ on a 0.x version", body: "For 0.x versions the caret behaves like a tilde, because anything may change before 1.0. Read the range carefully." },
      checks: [mcq("Which range allows only patch updates?", ["^2.4.1", "~2.4.1", ">=2.4.1", "*"], 1, "The tilde allows patch updates within the same minor version.", "The tilde is the conservative one."), mcq("What does a major version bump signal?", ["Bug fixes", "New backwards-compatible features", "Potentially breaking changes", "Documentation updates"], 2, "Major versions may change the public API in incompatible ways.", "The biggest number.")],
    }),
    topic("npm-scripts", "npm scripts", "Define and run project commands: start, dev, test, lint and build.", {
      objectives: ["Define scripts in package.json", "Run scripts with npm run", "Use pre and post hooks and lifecycle scripts"],
      text: [
        "The `scripts` field maps short names to commands: `\"start\": \"node src/index.js\"`. Run them with `npm run start` (or `npm start` for the common names start, test, stop and restart). Scripts run with `node_modules/.bin` on the PATH, so you can call locally installed tools by name.",
        "npm also runs lifecycle scripts automatically: `prestart` runs before `start`, `posttest` after `test`. Keep scripts small and composable; long shell pipelines belong in a script file so they work on every platform.",
      ],
      code: { language: "json", code: `{
  "scripts": {
    "start": "node src/index.js",
    "dev": "node --watch src/index.js",
    "test": "node --test",
    "lint": "eslint .",
    "build": "node scripts/build.js",
    "pretest": "npm run lint"
  }
}`, explanation: ["npm start is a shortcut for npm run start.", "dev uses the built-in watcher to restart on changes.", "pretest runs automatically before test."], runnable: false },
      mistake: { title: "Relying on shell-specific syntax in scripts", body: "Scripts run through the system shell, so syntax such as && is fine but Windows-specific commands are not. Keep scripts simple or use Node script files." },
      checks: [mcq("Which command runs the test script?", ["npm test or npm run test", "npm --test", "node test", "npm exec test"], 0, "npm test is a shortcut for npm run test.", "test is a lifecycle name."), tf("A script named prestart runs automatically before start.", true, "npm runs pre and post scripts around the matching script name.", "Lifecycle hooks.")],
    }),
    topic("npx", "npx", "Run a package without installing it, and run local tools easily.", {
      objectives: ["Run a package with npx", "Understand when npx downloads", "Use npx for one-off tools"],
      text: [
        "`npx name` runs a package. If the package is installed locally, npx uses that copy; otherwise it downloads a temporary copy, runs it and discards it. This is ideal for one-off commands such as scaffolding a project (`npx create-next-app`) or running a tool you do not want as a dependency.",
        "For tools your project uses regularly, install them as devDependencies and run them through npm scripts. That way the version is pinned by the lock file and every developer uses the same one.",
      ],
      code: { language: "bash", code: `$ npx create-next-app@latest my-app   # one-off scaffold
$ npx eslint .                          # runs the local eslint if installed
$ npm run lint                          # preferred for project tools`, explanation: ["npx downloads a temporary copy when the package is not installed.", "Local binaries are used when present.", "npm scripts are the reproducible way to run project tools."], runnable: false },
      mistake: { title: "Using npx for tools the project depends on", body: "npx may fetch the latest version, so different machines can run different versions. Install it locally instead." },
      checks: [mcq("What does npx do when the package is not installed?", ["Fails", "Downloads a temporary copy, runs it and discards it", "Installs it globally", "Opens the documentation"], 1, "npx fetches the package into a temporary cache, runs it and removes it afterwards.", "It is for one-off runs."), tf("npx prefers a locally installed version when one exists.", true, "If the package is in node_modules/.bin, npx runs that copy.", "Local first.")],
    }),
    topic("env-files", ".env files", "Keep configuration and secrets out of your code with environment files.", {
      objectives: ["Create a .env file", "Load it with dotenv or Node's --env-file", "Never commit .env"],
      text: [
        "A `.env` file holds `KEY=value` lines for local development. Node.js can load it directly with `node --env-file=.env src/index.js` (Node.js 20.6+), or you can use the `dotenv` package. The values become available on `process.env`.",
        "The rule that matters: never commit `.env`. Add it to `.gitignore` and commit a `.env.example` that lists the variable names with placeholder values, so new developers know what to set. In production, set the variables through the hosting platform's configuration.",
      ],
      code: { language: "bash", code: `# .env (never committed)
DATABASE_URL=postgres://localhost:5432/app_db
PORT=3000

# .env.example (committed)
DATABASE_URL=
PORT=3000

$ node --env-file=.env src/index.js`, explanation: [".env holds real local values.", ".env.example documents the variables without secrets.", "--env-file loads the file before the script starts."], runnable: false },
      mistake: { title: "Committing .env to Git", body: "Once a secret is in Git history it is compromised. Rotate the secret, then add .env to .gitignore." },
      checks: [mcq("Which file should be committed?", [".env", ".env.example", "Both", "Neither"], 1, ".env.example documents the variables; .env holds real values and stays out of version control.", "The one without secrets."), tf("Node.js can load a .env file with the --env-file flag.", true, "Since Node.js 20.6, node --env-file=.env loads variables into process.env.", "The built-in flag.")],
    }),
    topic("gitignore", ".gitignore", "Tell Git which files to leave out of version control.", {
      objectives: ["Create a .gitignore", "Know what to ignore in Node.js projects", "Understand that ignored files stay ignored once tracked"],
      text: [
        "`.gitignore` lists patterns of files Git should not track: `node_modules/`, `.env`, build output, log files, editor settings and OS files such as `.DS_Store`. Commit `.gitignore` itself so every clone uses the same rules.",
        "A file that is already tracked stays tracked even after you add it to `.gitignore`. Use `git rm --cached file` to stop tracking it while keeping it on disk. Use `git check-ignore -v path` to find out which rule ignores a file.",
      ],
      code: { language: "bash", code: `# dependencies
node_modules/

# environment
.env
.env.local

# build and logs
dist/
*.log

# editor and OS
.vscode/
.DS_Store`, explanation: ["node_modules is reproducible from the lock file.", "Environment files contain secrets.", "Build output and logs are regenerated."], runnable: false },
      mistake: { title: "Expecting .gitignore to untrack a committed secret", body: "It does not. Remove the file from the index and rotate the secret, because it is already in history." },
      checks: [mcq("What happens to a file already tracked when you add it to .gitignore?", ["It is untracked immediately", "It stays tracked", "It is deleted", "Git throws an error"], 1, "Ignore rules apply only to untracked files; use git rm --cached to stop tracking it.", "Ignore rules are not retroactive."), mcq("Which of these should be ignored?", ["package-lock.json", "node_modules/", "README.md", "src/"], 1, "node_modules is large and reproducible, so it must be ignored.", "It can always be reinstalled.")],
    }),
    topic("dependency-management", "Dependency management", "Keep the dependency tree healthy, small and reproducible.", {
      objectives: ["Keep dependencies few and current", "Understand transitive dependencies", "Use overrides and engines"],
      text: [
        "Every dependency brings its own dependencies. A project with ten direct dependencies may have hundreds of packages in `node_modules`, each of which can change or have a vulnerability. Good dependency management means adding packages deliberately, removing unused ones and updating regularly.",
        "Practical habits: run `npm ls` to see the tree, `npm prune` to remove packages no longer referenced, `npm dedupe` to flatten duplicates, and review pull requests from update bots promptly. When a transitive package is broken or vulnerable and cannot be fixed upstream, npm `overrides` lets you force a version.",
      ],
      code: { language: "json", code: `{
  "overrides": {
    "some-transitive-package": "1.2.3"
  }
}`, explanation: ["overrides forces a specific version of a transitive dependency.", "Use it as a temporary measure until the upstream package is fixed.", "It is recorded in package.json so every install behaves the same."], runnable: false },
      mistake: { title: "Installing packages and never looking again", body: "Unused and outdated packages are a security and maintenance cost. Review your dependencies at least once a quarter." },
      checks: [mcq("What is a transitive dependency?", ["A package you install directly", "A package that one of your dependencies depends on", "A devDependency", "A global package"], 1, "Transitive dependencies are pulled in by your direct dependencies.", "It comes through another package."), tf("npm overrides can force a version of a transitive dependency.", true, "The overrides field in package.json pins a nested package's version.", "It is a temporary fix.")],
    }),
    topic("security-auditing", "Security auditing", "Find and fix known vulnerabilities in your dependencies.", {
      objectives: ["Run npm audit", "Read and act on the report", "Understand that updates can break code"],
      text: [
        "`npm audit` compares your dependency tree against a database of known vulnerabilities and reports each issue with its severity and the fix available. `npm audit fix` applies the fixes that do not change your declared ranges; `npm audit fix --force` installs major upgrades too and can break your code, so review it like any other change.",
        "Run the audit in CI so a new vulnerability fails the build or opens a ticket. Not every advisory is exploitable in your usage, but high and critical findings should be fixed quickly. Keeping dependencies few makes this much easier.",
      ],
      code: { language: "bash", code: `$ npm audit
found 2 vulnerabilities (1 moderate, 1 high)
$ npm audit fix
$ npm audit --omit=dev     # production dependencies only`, explanation: ["audit reports severity and the recommended fix.", "audit fix applies safe updates.", "--omit=dev limits the report to runtime dependencies."], runnable: false },
      mistake: { title: "Running audit fix --force blindly", body: "It can install major versions with breaking changes. Run your tests and read the diff." },
      checks: [mcq("What does npm audit do?", ["Scans your source code for bugs", "Checks dependencies against a database of known vulnerabilities", "Checks code style", "Updates Node.js"], 1, "npm audit compares your dependency tree with published advisories.", "It looks at packages, not your code."), tf("npm audit fix --force can introduce breaking changes.", true, "It may install major version upgrades, so test the result.", "Force means unsafe.")],
    }),
  ],
  practical: topic("organised-nodejs-project", "Practical: Create a properly organised Node.js project", "Build and audit a package.json: scripts, dependencies, versions and security checks.", {
    objectives: ["Generate a correct package.json", "Validate dependency versions", "Report configuration problems"],
    text: [
      "In this practical you write the tooling that a team would use to check project configuration: a function that builds a package.json from a short description, and a function that audits an existing manifest for common mistakes.",
      "The audit checks the rules that matter most: a name and version must exist, a start script must be defined, every dependency must use a valid semantic version range, and secrets must not be stored in the manifest.",
    ],
    code: { code: `// A valid version range looks like 1.2.3, ^1.2.3, ~1.2.3, >=1.2.3 or 1.2.x
const RANGE = /^(\\^|~|>=|<=|>|<)?\\d+(\\.\\d+|\\.x|\\.\\*)?(\\.\\d+|\\.x|\\.\\*)?(-\\w+(\\.\\w+)*)?$/;`, explanation: ["The pattern accepts the common range forms.", "It rejects plain text such as 'latest'.", "Pre-release suffixes are allowed."] },
    steps: [
      { title: "Build the manifest", body: "createPackageJson produces a complete, normalised manifest with scripts and type." },
      { title: "Audit names and versions", body: "Report missing name, version and start script." },
      { title: "Audit dependencies", body: "Every dependency value must be a valid range." },
      { title: "Report secrets", body: "Flag any key that looks like a password or secret." },
    ],
    checks: [mcq("Why audit package.json in CI?", ["To make builds slower", "To catch misconfiguration and leaked secrets before release", "To replace npm", "To format JSON"], 1, "A small automated check catches missing scripts, invalid versions and secrets before they reach production.", "Cheap prevention.")],
    exercise: ex("m5-package-audit", "Project manifest builder and auditor", "build", "Implement two functions. `createPackageJson({ name, description, dependencies, devDependencies })` returns a manifest object with `name` lower-cased and spaces replaced by hyphens, `version: \"1.0.0\"`, `private: true`, `type: \"module\"`, the given `description`, a `scripts` object containing `start: \"node src/index.js\"` and `test: \"node --test\"`, and `dependencies` / `devDependencies` objects (empty objects when not provided). `auditPackage(pkg)` returns an array of problem strings: `\"missing name\"` when name is absent or empty, `\"missing version\"` when version is absent, `\"missing start script\"` when scripts.start is absent, `\"invalid version for <name>\"` for each dependency in dependencies or devDependencies whose value is not a valid range (a string starting with an optional ^, ~, >=, <=, > or < followed by a digit, or a bare digit), and `\"possible secret: <key>\"` for any top-level key whose name contains 'password', 'secret' or 'token' (case-insensitive). Return an empty array for a valid manifest.", `const RANGE = /^(\\^|~|>=|<=|>|<)?\\d/;

function createPackageJson({ name, description, dependencies, devDependencies }) {
  // Return a complete manifest
}

function auditPackage(pkg) {
  // Return an array of problem strings
}

const pkg = createPackageJson({ name: "Student API", description: "Demo", dependencies: { express: "^4.21.0" } });
console.log(JSON.stringify(pkg, null, 2));
console.log(auditPackage(pkg));`, `const RANGE = /^(\\^|~|>=|<=|>|<)?\\d/;

function createPackageJson({ name, description, dependencies, devDependencies }) {
  return {
    name: String(name).toLowerCase().replace(/\\s+/g, "-"),
    version: "1.0.0",
    private: true,
    type: "module",
    description,
    scripts: { start: "node src/index.js", test: "node --test" },
    dependencies: dependencies || {},
    devDependencies: devDependencies || {},
  };
}

function auditPackage(pkg) {
  const problems = [];
  if (!pkg || !pkg.name) problems.push("missing name");
  if (!pkg || !pkg.version) problems.push("missing version");
  if (!pkg || !pkg.scripts || !pkg.scripts.start) problems.push("missing start script");
  for (const group of ["dependencies", "devDependencies"]) {
    const deps = (pkg && pkg[group]) || {};
    for (const [name, range] of Object.entries(deps)) {
      if (typeof range !== "string" || !RANGE.test(range)) {
        problems.push("invalid version for " + name);
      }
    }
  }
  for (const key of Object.keys(pkg || {})) {
    if (/password|secret|token/i.test(key)) problems.push("possible secret: " + key);
  }
  return problems;
}

const pkg = createPackageJson({ name: "Student API", description: "Demo", dependencies: { express: "^4.21.0" } });
console.log(JSON.stringify(pkg, null, 2));
console.log(auditPackage(pkg));`, [
      test("normalises the name", "createPackageJson({ name: 'Student API', description: 'd' }).name", "student-api"),
      test("sets version and type", "(() => { const p = createPackageJson({ name: 'x', description: 'd' }); return [p.version, p.type]; })()", ["1.0.0", "module"]),
      test("includes the scripts", "createPackageJson({ name: 'x', description: 'd' }).scripts.start", "node src/index.js"),
      test("defaults dependencies to an empty object", "createPackageJson({ name: 'x', description: 'd' }).dependencies", {}),
      test("valid manifest has no problems", "auditPackage(createPackageJson({ name: 'x', description: 'd', dependencies: { express: '^4.21.0' } }))", []),
      test("reports missing start script", "auditPackage({ name: 'x', version: '1.0.0', scripts: {} }).includes('missing start script')", true),
      test("reports an invalid dependency version", "auditPackage({ name: 'x', version: '1.0.0', scripts: { start: 'node .' }, dependencies: { express: 'latest' } })", ["invalid version for express"]),
      test("reports a possible secret", "auditPackage({ name: 'x', version: '1.0.0', scripts: { start: 'node .' }, apiToken: 'abc' }).includes('possible secret: apiToken')", true),
    ], [
      "Normalise the name with toLowerCase() and a replace for spaces.",
      "Provide defaults with `dependencies || {}`.",
      "Loop over both dependency groups and test each range with the regex.",
      "Check top-level keys against /password|secret|token/i.",
    ], "A manifest builder plus an auditor is exactly the kind of small internal tool that keeps a team consistent. The same validation mindset applies to every configuration file you will meet.", 50),
    minutes: 40,
    quest: { title: "The Unlabelled Stalls", briefing: ["Half the market stalls have no label, no price and no record of who supplies them. Nobody can tell what depends on what.", "Write the tool that builds a proper manifest and audits the broken ones. Then the market can trade again."], success: "Every stall is labelled and every dependency is accounted for.", failHint: "Check the range pattern and remember both dependency groups." },
  }),
  assessment: {
    title: "npm and Project Management Assessment",
    passScore: 70,
    questions: [
      mcq("What does package-lock.json guarantee?", ["Faster installs", "Identical dependency versions on every install", "Fewer packages", "Automatic security fixes"], 1, "The lock file pins the exact tree and integrity hashes.", "Reproducibility."),
      mcq("Which range allows minor and patch updates but not major ones?", ["~1.2.3", "^1.2.3", "1.2.3", ">=1.2.3"], 1, "The caret allows updates below the next major version.", "The default range npm uses."),
      mcq("Where should a test runner be declared?", ["dependencies", "devDependencies", "scripts", "engines"], 1, "Tools used only during development belong in devDependencies.", "It is not needed at runtime."),
      mcq("Which command installs exactly what the lock file says and fails on mismatch?", ["npm install", "npm ci", "npm update", "npm audit fix"], 1, "npm ci is the reproducible install for CI and production.", "Made for pipelines."),
      mcq("Which file must never be committed?", [".env.example", ".env", "package.json", ".gitignore"], 1, ".env contains real secrets; .env.example is the documented placeholder.", "The one with real values."),
      predict("Which versions match ^2.4.1?", `const versions = ["2.4.1", "2.9.0", "3.0.0", "2.4.0"];\nconsole.log(versions.filter((v) => v.startsWith("2") && v >= "2.4.1").length);`, ["1", "2", "3", "4"], 1, "^2.4.1 allows 2.4.1 and 2.9.0 but not 3.0.0 or the older 2.4.0.", "Same major, at least 2.4.1."),
      mcq("What does npx do when a package is not installed?", ["Fails", "Downloads and runs a temporary copy", "Installs it globally", "Prints the version"], 1, "npx fetches the package into a temporary cache, runs it and discards it.", "One-off execution."),
      mcq("What does npm audit report?", ["Code style issues", "Known vulnerabilities in your dependency tree", "Unused variables", "Missing tests"], 1, "npm audit compares your tree against published security advisories.", "It looks at packages."),
      tf("Adding a tracked file to .gitignore stops Git from tracking it.", false, "Ignore rules apply only to untracked files. Use git rm --cached to stop tracking.", "Rules are not retroactive."),
      order("Arrange the files in a typical Node.js project from the top level inward.", ["package.json", "package-lock.json", "src/index.js", "src/services/studentService.js"], [0, 1, 2, 3], "The manifest and lock file sit at the root, the entry point in src, and modules in subfolders.", "Root first, deepest last."),
      mcq("Which field declares the supported Node.js versions?", ["engines", "exports", "main", "type"], 0, "engines documents the Node.js versions a package supports.", "It describes the engine."),
    ],
  },
};
