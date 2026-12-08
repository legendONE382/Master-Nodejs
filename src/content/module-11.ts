import { ex, mcq, order, predict, test, tf, topic, type ModuleSpec } from "./author.ts";

export const module11: ModuleSpec = {
  slug: "frontend-integration-and-react",
  title: "Frontend Integration and React",
  description:
    "Build the client side: HTML, CSS, responsive layout, browser JavaScript, the DOM, events, forms, fetch, loading and error states, validation, and then React with components, JSX, props, state, effects, routing, authentication state and full integration with a Node.js API.",
  order: 11,
  region: {
    slug: "frontend-workshop",
    name: "Frontend Workshop",
    tagline: "Where the API becomes something people can use.",
    theme: { ground: "#7a5a6b", groundAlt: "#6a4e5d", path: "#f0dfe6", accent: "#ff9ecb", water: "#2f6f8f", prop: "screens" },
    mentor: { name: "Mina Pixel", role: "Lead Designer-Engineer", color: "#c0508a" },
    world: { x: 0.5, y: 0.52 },
  },
  topics: [
    topic("frontend-backend-architecture", "Frontend-backend architecture", "How the browser, the API and the database fit together.", {
      objectives: ["Describe the tiers", "Explain why the API is a contract", "Plan a feature end to end"],
      text: [
        "A modern web application has a **frontend** (what the user sees and interacts with), a **backend** (the API that applies rules and talks to the database) and a **database** (the stored data). The frontend and backend communicate over HTTP using JSON, which makes the API a contract that both sides can develop against independently.",
        "When planning a feature, start at the data: which endpoint returns what, what the request needs, and which states the interface must show. A clear API contract prevents the two halves from drifting apart.",
      ],
      diagram: { kind: "flow", title: "End to end", nodes: [{ label: "React UI", note: "state, forms, routing", tone: "accent" }, { label: "HTTP + JSON", note: "the contract" }, { label: "Express API", note: "validation, rules", tone: "good" }, { label: "PostgreSQL", tone: "warn" }] },
      code: { code: `// The contract between frontend and backend
const contract = {
  "GET /api/students?page=1&limit=20": { status: 200, body: { data: [], page: 1, total: 0 } },
  "POST /api/students": { status: 201, body: { data: { id: 1, name: "Ada" } } },
  "POST /api/students (invalid)": { status: 400, body: { error: { code: "VALIDATION_ERROR" } } },
};
console.log(Object.keys(contract).join("\\n"));`, explanation: ["Each endpoint has a defined success and failure shape.", "The frontend can be built against the contract before the backend exists.", "Changes to the contract are breaking changes."] },
      mistake: { title: "Designing the API around the UI", body: "The API should model resources. A UI-specific endpoint for every screen becomes impossible to maintain." },
      checks: [mcq("What is the API in a full-stack application?", ["The database", "The contract between frontend and backend", "The CSS", "The browser"], 1, "The API defines what each side can expect from the other.", "A contract."), tf("The frontend should enforce business rules on its own.", false, "The backend enforces rules; the frontend validates for convenience.", "Rules live on the server.")],
    }),
    topic("html", "HTML", "The structure and meaning of a web page.", {
      objectives: ["Use semantic elements", "Write accessible markup", "Understand the document structure"],
      text: [
        "**HTML** describes the structure and meaning of content. Semantic elements (`header`, `nav`, `main`, `article`, `section`, `footer`, `button`, `label`) tell browsers, screen readers and search engines what each part is. A page starts with `<!DOCTYPE html>`, then `html` with `head` (metadata, title, links) and `body` (visible content).",
        "Accessibility starts here: use a `button` for actions and an `a` for navigation, label every form field, keep heading levels in order and give images meaningful `alt` text. Correct HTML solves many accessibility problems for free.",
      ],
      code: { language: "html", code: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Students</title>
  </head>
  <body>
    <main>
      <h1>Students</h1>
      <ul id="list"></ul>
    </main>
    <script src="app.js" defer></script>
  </body>
</html>`, explanation: ["The viewport meta tag makes the page responsive on phones.", "Semantic elements describe the page structure.", "defer loads the script after the HTML is parsed."] },
      mistake: { title: "Using div for everything", body: "A div with an onclick handler is not a button: it is not focusable, not announced as a button and not activated by the keyboard." },
      checks: [mcq("Which element should trigger an action?", ["<div onclick>", "<button>", "<a href='#'>", "<span>"], 1, "A button is focusable, keyboard-activatable and announced correctly.", "Use the semantic element."), mcq("Why include the viewport meta tag?", ["For SEO", "So the page scales correctly on mobile devices", "To load CSS", "To enable JavaScript"], 1, "Without it, phones render the page at a desktop width and shrink it.", "Mobile scaling.")],
    }),
    topic("css", "CSS", "Control layout, colour and typography.", {
      objectives: ["Use the box model", "Lay out with flexbox and grid", "Keep styles maintainable"],
      text: [
        "**CSS** describes presentation. Every element is a box with content, padding, border and margin. **Flexbox** lays items out in a row or column and distributes space; **Grid** places items in two dimensions. Use custom properties (variables) for colours and spacing so a theme change is one edit.",
        "Keep selectors simple, prefer classes over ids and element selectors, and avoid `!important`. A small design system (spacing scale, type scale, colour tokens, a few components) keeps a large interface consistent.",
      ],
      code: { language: "html", code: `<style>
  :root { --gap: 1rem; --accent: #1c7a55; }
  .cards { display: grid; gap: var(--gap); grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); }
  .card { padding: var(--gap); border: 1px solid #ddd; border-radius: 6px; }
  .card h3 { margin: 0 0 0.5rem; color: var(--accent); }
</style>`, explanation: ["Custom properties define reusable values.", "auto-fit with minmax makes the grid responsive without media queries.", "Class selectors keep specificity low."] },
      mistake: { title: "Writing styles directly on elements", body: "Inline styles cannot be themed or reused. Use classes and custom properties." },
      checks: [mcq("Which layout system places items in rows and columns?", ["Float", "Grid", "Position", "Z-index"], 1, "CSS Grid lays items out in two dimensions.", "Two-dimensional layout."), mcq("What are CSS custom properties for?", ["Speeding up rendering", "Reusable values that can be themed", "Replacing HTML", "Server-side styling"], 1, "Variables such as --accent make themes and consistent spacing possible.", "Reusable tokens.")],
    }),
    topic("responsive-design", "Responsive design", "Make one interface work on phones, tablets, laptops and classroom screens.", {
      objectives: ["Design mobile-first", "Use fluid layout and media queries", "Respect user preferences"],
      text: [
        "**Responsive design** adapts the layout to the viewport. Start with the smallest screen (mobile-first), use fluid widths and `minmax()` grids, then add breakpoints only where the content needs them. Touch targets should be at least 44 by 44 pixels, and text should remain readable without zooming.",
        "Respect user preferences: `prefers-reduced-motion` disables animations, `prefers-color-scheme` selects a theme. Test on real devices or with the browser's device toolbar, and check that tables, forms and navigation work at 320 pixels wide.",
      ],
      code: { language: "html", code: `<style>
  .layout { display: grid; gap: 1rem; grid-template-columns: 1fr; }
  @media (min-width: 768px) { .layout { grid-template-columns: 220px 1fr; } }
  @media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }
</style>`, explanation: ["The base layout is a single column for phones.", "A breakpoint adds the sidebar when there is room.", "The reduced-motion query respects the user's system setting."] },
      mistake: { title: "Designing for desktop and shrinking it", body: "Mobile-first layouts are easier to extend and perform better on small screens." },
      checks: [mcq("What does mobile-first mean?", ["Only supporting phones", "Designing the base layout for small screens and adding breakpoints for larger ones", "Using a separate mobile site", "Disabling JavaScript on phones"], 1, "The base styles target small screens; media queries add complexity as space grows.", "Small first."), mcq("What is the minimum comfortable touch target size?", ["16px", "24px", "44px", "120px"], 2, "Around 44 by 44 pixels is the widely recommended minimum for touch targets.", "Large enough for a finger.")],
    }),
    topic("browser-javascript", "Browser JavaScript", "How JavaScript runs in the page and how it differs from Node.js.", {
      objectives: ["Load scripts correctly", "Use the browser globals", "Understand the event loop in the page"],
      text: [
        "In the browser, JavaScript has access to `window`, `document`, `navigator`, `localStorage`, `fetch` and the DOM. Scripts are loaded with `<script src>` (use `defer` so the HTML is parsed first, or `type=\"module\"` for ES modules) and run in the page's single thread. Long synchronous work freezes the interface, so use async APIs and keep handlers short.",
        "Browser JavaScript cannot read files or open arbitrary network connections; those are the server's job. The same language, with different capabilities, runs on both sides.",
      ],
      code: { code: `// Runs in a browser
console.log(typeof window, typeof document, typeof fetch);
console.log(typeof process); // undefined in the browser`, explanation: ["window, document and fetch exist in the browser.", "process is undefined here.", "The language is the same; the host differs."], runnable: false },
      mistake: { title: "Blocking the main thread", body: "A long loop or a synchronous calculation makes the page unresponsive. Yield with setTimeout or use a worker." },
      checks: [mcq("What does the defer attribute do on a script tag?", ["Loads the script asynchronously and runs it after parsing", "Prevents the script from running", "Runs the script in a worker", "Defers errors"], 0, "defer downloads the script in parallel and executes it after the document is parsed.", "Runs after parsing."), tf("Browser JavaScript can read files from the user's disk at will.", false, "Browsers restrict file access; file selection happens through a picker the user controls.", "Restricted by the browser.")],
    }),
    topic("dom-manipulation", "DOM manipulation", "Read and change the page from JavaScript.", {
      objectives: ["Select elements", "Change text, attributes and classes", "Create and remove elements"],
      text: [
        "The **DOM** is a tree of objects representing the page. Select elements with `querySelector` and `querySelectorAll`, read and change text with `textContent` (safe) rather than `innerHTML` (parses HTML), set attributes with `setAttribute`, toggle classes with `classList` and create elements with `document.createElement` followed by `appendChild`.",
        "Prefer `textContent` for user data: it inserts text, never markup, so it cannot introduce XSS. Change classes rather than inline styles so that CSS stays in charge of appearance.",
      ],
      code: { code: `// Browser-only example
const list = document.querySelector("#list");
const item = document.createElement("li");
item.textContent = "Ada";
item.classList.add("student");
list.appendChild(item);
item.remove();`, explanation: ["querySelector finds an element by CSS selector.", "createElement and textContent build a node safely.", "classList toggles classes; remove() detaches the node."], runnable: false },
      mistake: { title: "Using innerHTML with user data", body: "innerHTML parses the string as HTML, so a script tag in the data runs. Use textContent." },
      checks: [mcq("Which property inserts text without parsing HTML?", ["innerHTML", "textContent", "outerHTML", "insertAdjacentHTML"], 1, "textContent inserts text only, which is safe for user data.", "Text, not markup."), mcq("Which method selects the first matching element?", ["getElementById", "querySelector", "querySelectorAll", "getElementsByClassName"], 1, "querySelector returns the first element matching a CSS selector.", "First match.")],
    }),
    topic("dom-events", "Events", "Respond to clicks, input, keyboard and form submissions.", {
      objectives: ["Add event listeners", "Use the event object", "Understand bubbling and delegation"],
      text: [
        "An **event listener** runs a function when something happens: `element.addEventListener('click', handler)`. The handler receives an event object with `target`, `currentTarget`, `preventDefault()` (stop the default action, such as a form submitting) and `stopPropagation()` (stop the event bubbling to ancestors).",
        "Events bubble from the target up through its ancestors, which enables **delegation**: attach one listener to a container and use `event.target.closest('.item')` to find which child was clicked. This works for elements added later and uses less memory.",
      ],
      code: { code: `// Browser-only example
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(form);
  console.log(data.get("name"));
});

list.addEventListener("click", (event) => {
  const item = event.target.closest(".student");
  if (!item) return;
  console.log("Clicked", item.dataset.id);
});`, explanation: ["preventDefault stops the form from reloading the page.", "FormData reads the form fields.", "Delegation handles clicks on children added later."], runnable: false },
      mistake: { title: "Forgetting preventDefault on a form", body: "The browser submits the form and reloads the page, so your handler's work is lost." },
      checks: [mcq("What does event.preventDefault() do on a form submit?", ["Stops propagation", "Prevents the page from reloading", "Removes the form", "Clears the fields"], 1, "It stops the browser's default action, which is to submit and navigate.", "Cancel the default."), mcq("Why use event delegation?", ["It is required", "One listener handles many elements, including ones added later", "It is faster than CSS", "It prevents XSS"], 1, "A single listener on a container handles all matching descendants, present and future.", "One listener for many.")],
    }),
    topic("forms", "Forms", "Collect user input and submit it to an API.", {
      objectives: ["Build accessible forms", "Read values with FormData", "Submit with fetch"],
      text: [
        "A form has a `form` element with labelled inputs (`label` with `for`, `name` attributes) and a submit button. Read values with `new FormData(form)` or from the input elements directly. Set `type` appropriately (`email`, `number`, `password`, `search`) so mobile keyboards and validation help the user.",
        "Handle `submit` with `preventDefault()`, validate, send the data as JSON with `fetch`, then show a result. Disable the submit button while the request is in flight to prevent double submissions.",
      ],
      code: { code: `// Browser-only example
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  const response = await fetch("/api/students", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: data.name, score: Number(data.score) }),
  });
  console.log(response.status);
});`, explanation: ["Object.fromEntries converts FormData into a plain object.", "The body is sent as a JSON string with the correct content type.", "The score is converted to a number before sending."], runnable: false },
      mistake: { title: "Leaving the button enabled during a request", body: "Users double-click and create duplicates. Disable it while the request is pending." },
      checks: [mcq("Why pair a label with every input?", ["For styling", "So screen readers and users know what the field is for, and clicking the label focuses it", "To validate", "To submit"], 1, "Labels provide the accessible name and a larger touch target.", "Accessibility."), tf("The submit button should be disabled while a request is in flight.", true, "It prevents duplicate submissions.", "Avoid double submits.")],
    }),
    topic("fetch-in-the-browser", "Fetch API in the browser", "Make requests from the page and handle the response.", {
      objectives: ["Call fetch with options", "Check response.ok", "Handle network and HTTP errors"],
      text: [
        "`fetch(url, options)` returns a promise for a Response. Pass `method`, `headers` and `body` for writes; send JSON as a string with `content-type: application/json`. A rejected promise means the network failed; a 404 or 500 response resolves normally, so check `response.ok` or `response.status` before using the data.",
        "Use `AbortController` to cancel requests when a component unmounts or a new search starts, which avoids race conditions and wasted work.",
      ],
      code: { code: `// Browser-only example
async function loadStudents(signal) {
  const response = await fetch("/api/students", { signal });
  if (!response.ok) throw new Error(\`Request failed: \${response.status}\`);
  const { data } = await response.json();
  return data;
}

const controller = new AbortController();
loadStudents(controller.signal).then(console.log).catch((e) => console.log(e.name));`, explanation: ["The signal lets the caller cancel the request.", "response.ok is checked before parsing.", "An aborted request rejects with an AbortError."], runnable: false },
      mistake: { title: "Assuming fetch rejects on 404", body: "It does not. Check response.ok and throw your own error for HTTP failures." },
      checks: [mcq("What does an AbortController do?", ["Retries requests", "Cancels an in-flight request", "Caches responses", "Adds headers"], 1, "Its signal lets you abort a fetch.", "Cancellation."), mcq("When does fetch reject?", ["On a 404", "On a 500", "On a network failure", "On a slow response"], 2, "fetch rejects only when the request cannot complete, such as a network failure or an abort.", "Network failure only.")],
    }),
    topic("get-and-post-requests", "GET and POST requests", "Read and create data from the client.", {
      objectives: ["Send GET requests with query parameters", "Send POST requests with a JSON body", "Handle both outcomes"],
      text: [
        "A GET request reads data; pass filters as query parameters built with `URLSearchParams`. A POST request creates data; send a JSON body with the correct content type. Include credentials only when needed (`credentials: 'include'`), and remember that cookies are sent automatically to the same origin.",
        "Both return a response whose status tells you what happened: 200 for a read, 201 for a created record, 400 for invalid input, 401 when not signed in. Handle each case explicitly in the interface.",
      ],
      code: { code: `// Browser-only example
const params = new URLSearchParams({ city: "Lagos", page: "1" });
const list = await fetch(\`/api/students?\${params}\`);

const created = await fetch("/api/students", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ name: "Ada", score: 92 }),
});
console.log(list.status, created.status);`, explanation: ["URLSearchParams builds a safe query string.", "POST sends a JSON body with the right header.", "Each response is checked by status."], runnable: false },
      mistake: { title: "Putting a JSON body on a GET request", body: "GET requests have no body. Use query parameters for filters." },
      checks: [mcq("Which class builds a query string safely?", ["JSON", "URLSearchParams", "FormData", "Headers"], 1, "URLSearchParams encodes keys and values correctly.", "It encodes for you."), mcq("What status code should a successful create return?", ["200", "201", "204", "302"], 1, "201 Created.", "Created.")],
    }),
    topic("api-responses", "API responses", "Shape responses so clients can consume them reliably.", {
      objectives: ["Design a consistent response envelope", "Handle pagination metadata", "Parse errors consistently"],
      text: [
        "A consistent response shape makes client code simple. A common envelope is `{ data, meta }` for success and `{ error: { code, message, details } }` for failure. Collections include pagination metadata (`page`, `limit`, `total`) so the interface can show page controls.",
        "On the client, write one small helper that fetches, checks `ok`, parses JSON and throws a typed error. Every component then handles the same error shape.",
      ],
      code: { code: `// A shared client helper
async function request(url, options) {
  const response = await fetch(url, options);
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(body?.error?.message ?? "Request failed");
    error.code = body?.error?.code ?? "HTTP_ERROR";
    error.status = response.status;
    throw error;
  }
  return body;
}
console.log(typeof request);`, explanation: ["The helper centralises status checking and parsing.", "Errors carry a code and status for the caller.", "Every component uses the same behaviour."] },
      mistake: { title: "Handling errors differently in every component", body: "Users see inconsistent messages and bugs hide. Use one helper." },
      checks: [mcq("Why include pagination metadata in a collection response?", ["For caching", "So the interface can show page controls and totals", "To satisfy CORS", "To validate input"], 1, "The client needs page, limit and total to render pagination.", "Page controls need data."), tf("A shared request helper reduces duplicated error handling.", true, "One helper means one place to check status, parse JSON and build errors.", "Centralise the logic.")],
    }),
    topic("loading-and-error-states", "Loading and error states", "Show what is happening while data is fetched.", {
      objectives: ["Model loading, error and data states", "Avoid layout shift", "Handle empty results"],
      text: [
        "Every asynchronous view has at least three states: **loading** (a skeleton or spinner), **error** (a message with a retry action) and **data** (including an **empty** state when the list has no items). Model them explicitly, for example `status: 'loading' | 'error' | 'success'` plus `data` and `error` fields, so no state is forgotten.",
        "A good loading state reserves the space the content will occupy to avoid layout shift. Error messages should say what went wrong and what the user can do. Never show a blank page while loading.",
      ],
      code: { code: `function viewModel(status, data, error) {
  if (status === "loading") return { show: "skeleton" };
  if (status === "error") return { show: "error", message: error?.message ?? "Something went wrong", retry: true };
  if (!data || data.length === 0) return { show: "empty", message: "No students yet" };
  return { show: "list", items: data };
}

console.log(viewModel("loading"));
console.log(viewModel("success", []));
console.log(viewModel("success", [{ id: 1 }]));`, explanation: ["Each state maps to a specific view.", "An empty list is a state of its own.", "The retry flag tells the view to offer a retry."] },
      mistake: { title: "Only handling the success state", body: "Users see a blank page while loading and nothing when an error occurs. Model every state." },
      checks: [mcq("Which states should a data view handle?", ["Loading only", "Loading, error, data and empty", "Success only", "Error only"], 1, "A complete view handles loading, error, data and the empty case.", "Four states."), mcq("Why reserve space while loading?", ["To save memory", "To avoid layout shift when the content arrives", "To improve SEO", "To cache"], 1, "Reserving the space prevents the page from jumping when data arrives.", "No jumping.")],
    }),
    topic("form-validation", "Form validation", "Help users submit correct data, and never trust the client.", {
      objectives: ["Validate on the client for feedback", "Validate on the server for safety", "Show field-level errors"],
      text: [
        "Validate in the browser to give immediate feedback: required fields, formats, ranges and matching fields. HTML attributes (`required`, `type`, `min`, `max`, `pattern`) give basic validation, and JavaScript handles the rest. Show errors next to the field and keep the user's input.",
        "Repeat every rule on the server, because the client can be bypassed. Map server validation errors back to the fields so the user sees them in the same place as client-side errors.",
      ],
      code: { code: `function validateForm(values) {
  const errors = {};
  if (!values.name || values.name.trim().length < 2) errors.name = "Enter a name of at least 2 characters";
  const score = Number(values.score);
  if (!Number.isFinite(score) || score < 0 || score > 100) errors.score = "Score must be between 0 and 100";
  return { valid: Object.keys(errors).length === 0, errors };
}

console.log(validateForm({ name: "Ada", score: "92" }));
console.log(validateForm({ name: "A", score: "200" }).errors);`, explanation: ["Errors are keyed by field name so the view can place them.", "The same rules will be repeated on the server.", "Valid input returns an empty errors object."] },
      mistake: { title: "Relying on client validation alone", body: "It can be bypassed with a direct request. The server must validate too." },
      checks: [mcq("Why validate on both client and server?", ["For speed", "The client gives fast feedback; the server guarantees correctness", "Because of CORS", "To avoid tests"], 1, "Client validation is for user experience; server validation is for safety.", "Feedback plus safety."), mcq("Where should field errors be shown?", ["In the browser console", "Next to the field they belong to", "In the URL", "In a toast only"], 1, "Errors belong next to the field so the user can fix them.", "Next to the field.")],
    }),
    topic("react-introduction", "React introduction", "A library for building user interfaces from components.", {
      objectives: ["Describe the component model", "Explain declarative rendering", "Know what React does not do"],
      text: [
        "**React** is a library for building user interfaces from components. You describe what the interface should look like for a given state, and React works out which parts of the DOM to update. This **declarative** approach replaces manual DOM manipulation: you change state, and the view follows.",
        "React handles rendering and state; routing, data fetching patterns, forms and styling are provided by other libraries or your own code. React can render on the server too (as in Next.js), which improves first load and SEO.",
      ],
      code: { code: `// A component is a function that returns JSX
function Greeting({ name }) {
  return <p>Hello, {name}</p>;
}

console.log(typeof Greeting);`, explanation: ["A component is a plain function.", "It receives props and returns JSX.", "React calls it whenever its inputs change."] },
      mistake: { title: "Thinking React is a framework", body: "React is a library for rendering. Routing, data fetching and styling come from elsewhere." },
      checks: [mcq("What does declarative rendering mean?", ["Writing HTML by hand", "Describing what the UI should look like for a state, and letting React update the DOM", "Rendering on the server only", "Using templates"], 1, "You describe the desired output; React performs the minimal DOM updates.", "Describe the result."), tf("React includes a router and a data fetching library by default.", false, "React is a rendering library; routing and data fetching are separate packages or your own code.", "It is a library.")],
    }),
    topic("components", "Components", "Build the interface from small, reusable pieces.", {
      objectives: ["Write function components", "Compose components", "Keep components focused"],
      text: [
        "A **component** is a function that returns JSX describing part of the interface. Components are composed: a page is made of sections, which are made of cards, which are made of buttons. Each component should do one thing and be named after what it shows (`StudentCard`, `GradeTable`).",
        "Components must start with a capital letter so JSX can distinguish them from HTML tags. Keep them small: if a component is hard to name or does several unrelated things, split it.",
      ],
      code: { code: `function Button({ children, onClick }) {
  return (
    <button className="btn" onClick={onClick}>
      {children}
    </button>
  );
}

function Toolbar() {
  return (
    <div className="toolbar">
      <Button onClick={() => console.log("save")}>Save</Button>
      <Button onClick={() => console.log("cancel")}>Cancel</Button>
    </div>
  );
}
console.log(typeof Toolbar);`, explanation: ["Button is a reusable component that renders children.", "Toolbar composes two Buttons.", "Each component has a single responsibility."] },
      mistake: { title: "Naming a component with a lowercase letter", body: "JSX treats lowercase names as HTML tags, so the component will not render." },
      checks: [mcq("Why must component names start with a capital letter?", ["Convention only", "So JSX can distinguish components from HTML tags", "To enable hooks", "For CSS"], 1, "JSX treats lowercase names as built-in HTML elements.", "JSX distinguishes them."), tf("Small, focused components are easier to test and reuse.", true, "A component that does one thing is easier to name, test and reuse.", "Single responsibility.")],
    }),
    topic("jsx", "JSX", "Write markup inside JavaScript with JSX.", {
      objectives: ["Understand JSX syntax", "Embed expressions", "Avoid common JSX mistakes"],
      text: [
        "**JSX** is a syntax extension that lets you write markup inside JavaScript. It compiles to function calls that create elements. Expressions go inside curly braces: `{user.name}`. Attributes use camelCase (`className`, `onClick`, `htmlFor`), and every element must be closed.",
        "JSX must return a single root element (use a fragment `<>...</>` when you do not want an extra wrapper). Comments go inside braces: `{/* like this */}`.",
      ],
      code: { code: `function Card({ student }) {
  const passed = student.score >= 60;
  return (
    <article className={passed ? "card passed" : "card"}>
      <h3>{student.name}</h3>
      <p>Score: {student.score}</p>
      {passed && <span className="badge">Passed</span>}
    </article>
  );
}
console.log(typeof Card);`, explanation: ["Expressions are embedded with curly braces.", "className is used instead of class.", "Conditional rendering uses && or a ternary."] },
      mistake: { title: "Using class instead of className", body: "class is a reserved word in JavaScript, so JSX uses className." },
      checks: [mcq("How do you embed a JavaScript expression in JSX?", ["With quotes", "With curly braces", "With percent signs", "With backticks"], 1, "Curly braces switch from markup to JavaScript.", "Braces."), mcq("Which attribute name does JSX use for CSS classes?", ["class", "className", "styleClass", "css"], 1, "JSX uses className because class is reserved.", "className.")],
    }),
    topic("props", "Props", "Pass data from a parent component to a child.", {
      objectives: ["Pass and read props", "Use children", "Keep props immutable"],
      text: [
        "**Props** are the arguments a parent passes to a child component: `<StudentCard name=\"Ada\" score={92} />`. Inside the child they are read from the function parameter, usually destructured. Props are read-only: a child must never modify them; it calls a function passed as a prop to ask the parent to change something.",
        "`children` is a special prop that holds whatever is placed between the opening and closing tags, which is how wrapper components such as `Card` and `Modal` work. Give props default values in the destructuring when a value is optional.",
      ],
      code: { code: `function StudentCard({ name, score = 0, onSelect, children }) {
  return (
    <article className="card" onClick={() => onSelect?.(name)}>
      <h3>{name}</h3>
      <p>Score: {score}</p>
      {children}
    </article>
  );
}

console.log(typeof StudentCard);`, explanation: ["Props are destructured with a default for score.", "onSelect is a callback passed by the parent.", "children renders nested content."] },
      mistake: { title: "Mutating props inside a child", body: "Props are owned by the parent. To change data, call a callback so the parent can update its state." },
      checks: [mcq("Can a child component modify its props?", ["Yes", "No, props are read-only; it calls a callback instead", "Only objects", "Only in effects"], 1, "Props are owned by the parent; the child asks the parent to change them.", "Read-only."), mcq("What is the children prop?", ["A list of child components", "The content placed between a component's opening and closing tags", "The DOM children", "A state value"], 1, "children holds the nested JSX passed to a component.", "Nested content.")],
    }),
    topic("usestate", "useState", "Give a component memory that triggers a re-render.", {
      objectives: ["Declare state with useState", "Update state correctly", "Avoid common state mistakes"],
      text: [
        "`useState(initial)` returns a value and a setter: `const [count, setCount] = useState(0)`. Calling the setter tells React that the state changed, and React re-renders the component with the new value. State is preserved between renders and is private to the component instance.",
        "Never mutate state directly: for objects and arrays, create a new value (`setItems([...items, newItem])`, `setUser({ ...user, name })`). Use the functional form (`setCount(c => c + 1)`) when the new value depends on the previous one. Keep state minimal: values that can be derived should be computed during render.",
      ],
      code: { code: `// A tiny state machine without React, to show the idea
function createStore(initial) {
  let value = initial;
  const subscribers = [];
  return {
    get: () => value,
    set: (next) => {
      value = typeof next === "function" ? next(value) : next;
      subscribers.forEach((fn) => fn(value));
    },
    subscribe: (fn) => subscribers.push(fn),
  };
}

const count = createStore(0);
count.subscribe((v) => console.log("rendered with", v));
count.set((c) => c + 1);
count.set(5);`, explanation: ["The store holds a value and notifies subscribers when it changes.", "The functional form receives the previous value.", "This is the idea behind useState: state plus re-render on change."] },
      mistake: { title: "Mutating an array in state", body: "items.push(x) does not trigger a re-render and breaks React's assumptions. Create a new array instead." },
      checks: [mcq("What does calling a state setter do?", ["Changes the DOM directly", "Schedules a re-render with the new value", "Reloads the page", "Updates the server"], 1, "The setter updates the stored value and triggers a re-render.", "Re-render."), mcq("Why use the functional form of a setter?", ["It is shorter", "When the new value depends on the previous one", "To avoid re-renders", "To mutate objects"], 1, "setCount(c => c + 1) always uses the latest value, which matters in batched updates.", "Depends on previous value.")],
    }),
    topic("useeffect", "useEffect", "Synchronise a component with things outside React.", {
      objectives: ["Run effects after render", "Use the dependency array", "Clean up effects"],
      text: [
        "`useEffect(fn, deps)` runs a function after the component renders. It is for synchronising with the outside world: fetching data, subscribing to events, starting timers or touching the DOM. The dependency array decides when it re-runs: `[]` runs once on mount, `[id]` runs when `id` changes, and no array runs after every render.",
        "Return a cleanup function to undo the effect: clear the timer, remove the listener or abort the request. Without cleanup you get duplicate listeners, memory leaks and stale requests that overwrite newer data.",
      ],
      code: { code: `// The pattern, written without React
function effectExample(id, signal) {
  // start: fetch data when id changes
  const promise = fetch(\`/api/students/\${id}\`, { signal });
  // cleanup: abort when id changes or the component unmounts
  return () => signal.abort();
}

const controller = new AbortController();
const cleanup = effectExample(1, controller.signal);
cleanup(); // called on unmount or when id changes
console.log(controller.signal.aborted);`, explanation: ["The effect starts a request for the current id.", "The cleanup aborts it when the id changes or the component unmounts.", "This prevents stale responses from overwriting fresh data."] },
      mistake: { title: "Fetching in an effect without cleanup", body: "A slow response for an old id can arrive after a newer one and overwrite it. Abort or ignore stale responses." },
      checks: [mcq("What does an empty dependency array mean?", ["Run on every render", "Run once when the component mounts", "Never run", "Run before render"], 1, "[] runs the effect once after the first render (and cleans up on unmount).", "Once on mount."), mcq("What is the cleanup function for?", ["To reset state", "To undo the effect, such as aborting a request or removing a listener", "To run before render", "To memoise values"], 1, "Cleanup undoes the effect when dependencies change or the component unmounts.", "Undo the side effect.")],
    }),
    topic("react-router", "React Router", "Move between pages without reloading the browser.", {
      objectives: ["Define routes", "Navigate with Link and useNavigate", "Read URL parameters"],
      text: [
        "**React Router** maps URLs to components. Wrap the app in a router, define `<Route path=\"/students\" element={<Students />} />`, and navigate with `<Link to=\"/students\">` or the `useNavigate` hook. Because navigation happens on the client, the page does not reload and application state is preserved.",
        "Read dynamic segments with `useParams` (`/students/:id`) and query parameters with `useSearchParams`. A catch-all route renders the not-found page.",
      ],
      code: { code: `// The routing table, expressed as data
const routes = [
  { path: "/", element: "Home" },
  { path: "/students", element: "StudentList" },
  { path: "/students/:id", element: "StudentDetail" },
  { path: "*", element: "NotFound" },
];

function match(pathname) {
  return routes.find((r) => r.path === pathname)?.element ?? "NotFound";
}
console.log(match("/students"), match("/unknown"));`, explanation: ["Each route maps a path to a component.", "A dynamic segment captures a value.", "The catch-all handles unknown paths."] },
      mistake: { title: "Using an anchor tag for internal links", body: "A plain <a> causes a full page reload. Use <Link> for client-side navigation." },
      checks: [mcq("Why use Link instead of an anchor tag for internal navigation?", ["For styling", "It navigates without a full page reload", "It is required by React", "To enable caching"], 1, "Link performs client-side navigation, preserving state and avoiding a reload.", "No reload."), mcq("Which hook reads a dynamic URL segment?", ["useState", "useParams", "useEffect", "useNavigate"], 1, "useParams returns the dynamic segments of the current route.", "Route parameters.")],
    }),
    topic("authentication-state", "Authentication state", "Know who is signed in on the client.", {
      objectives: ["Store the user in context", "Load the user on startup", "Handle expiry and logout"],
      text: [
        "The client needs to know whether a user is signed in to show the right interface. Keep the current user in a context so any component can read it, and load it once on startup with a request to `/api/auth/me`. Do not store tokens in localStorage when cookies are available: HttpOnly cookies are safer.",
        "When a request returns 401, clear the user and redirect to the login page. On login, set the user; on logout, clear it and navigate away. The server remains the authority: the client state is only for rendering.",
      ],
      code: { code: `// The shape of an auth context
const authContext = {
  user: null,
  status: "loading", // loading | authenticated | anonymous
  login: async (email, password) => {},
  logout: async () => {},
};
console.log(Object.keys(authContext).join(", "));`, explanation: ["user is null until loaded.", "status distinguishes loading from anonymous.", "login and logout update the state."] },
      mistake: { title: "Trusting client-side auth state for security", body: "The client decides what to show; the server decides what is allowed. Every request must be authorised on the server." },
      checks: [mcq("Where should the source of truth for authentication live?", ["localStorage", "The server, with the client holding a copy for rendering", "The URL", "A cookie the client can read"], 1, "The server verifies every request; the client state only drives the interface.", "Server is the authority."), tf("A 401 response should clear the client's user state.", true, "The session is no longer valid, so the interface should return to the signed-out state.", "Session expired.")],
    }),
    topic("protected-routes-react", "Protected routes in React", "Hide pages from signed-out users and redirect them to login.", {
      objectives: ["Create a ProtectedRoute wrapper", "Preserve the intended destination", "Handle role-based pages"],
      text: [
        "A **protected route** renders its children only when a user is signed in; otherwise it redirects to `/login` with the intended path in the query string so the user returns there after signing in. While the user is still loading, show a spinner rather than redirecting, or the page will flash the login screen.",
        "Role-based pages wrap the route in a role check and show a 'not allowed' message or redirect when the role does not match. Remember this is a convenience: the server must enforce the same rules.",
      ],
      code: { code: `function protectedRoute({ status, user, requiredRole, location }) {
  if (status === "loading") return "spinner";
  if (status !== "authenticated") return { redirect: "/login", next: location };
  if (requiredRole && user.role !== requiredRole) return { redirect: "/forbidden" };
  return { render: "children" };
}

console.log(protectedRoute({ status: "loading", location: "/grades" }));
console.log(protectedRoute({ status: "anonymous", location: "/grades" }));
console.log(protectedRoute({ status: "authenticated", user: { role: "student" }, requiredRole: "admin", location: "/admin" }));`, explanation: ["Loading shows a spinner instead of redirecting.", "Anonymous users are sent to login with the destination preserved.", "A wrong role goes to a forbidden page."] },
      mistake: { title: "Redirecting before the user has loaded", body: "On a hard refresh the client does not know yet whether a session exists; redirecting immediately sends signed-in users to the login page." },
      checks: [mcq("Why preserve the intended destination when redirecting to login?", ["For analytics", "So the user returns to the page they wanted after signing in", "For caching", "To satisfy CORS"], 1, "Storing the path lets the login flow send the user back where they were going.", "Better experience."), tf("A protected route replaces server-side authorisation.", false, "It only controls what the client renders; the server must still enforce access.", "Client is convenience only.")],
    }),
    topic("connecting-react-to-nodejs", "Connecting React to Node.js APIs", "Fetch data in components, send mutations and keep the UI in sync.", {
      objectives: ["Fetch data in effects", "Send mutations and update state", "Handle loading, error and success"],
      text: [
        "Connect React to an API by fetching in a `useEffect` (or a data library such as TanStack Query), storing the result in state and rendering loading, error and data states. Mutations (POST, PATCH, DELETE) are sent from event handlers; on success, update the local state or refetch so the interface reflects the server.",
        "Use a small API client module so every request shares the base URL, headers and error handling. Configure CORS on the server and send credentials only when the API is on another origin.",
      ],
      code: { code: `// The data flow of a list view, expressed as plain functions
async function loadStudents(api) {
  const body = await api("/api/students");
  return body.data;
}

async function createStudent(api, input) {
  const body = await api("/api/students", { method: "POST", body: JSON.stringify(input) });
  return body.data;
}

console.log(typeof loadStudents, typeof createStudent);`, explanation: ["Reads and writes go through one API client.", "The server returns the created record, which is added to local state.", "Errors propagate to the component for display."] },
      mistake: { title: "Forgetting to update the UI after a mutation", body: "The server has the new record but the list is stale. Add the result to state or refetch." },
      checks: [mcq("Where should data fetching happen in a component?", ["During render, synchronously", "In an effect or a data-fetching library, with loading and error states", "In a click handler only", "In CSS"], 1, "Fetching is a side effect, so it runs in an effect (or a library) after render.", "After render."), tf("After a successful create, the UI should reflect the new record.", true, "Add the returned record to state or refetch the list.", "Keep the UI in sync.")],
    }),
    topic("displaying-and-modifying-records", "Displaying and modifying database records", "List, create, edit and delete records in the interface.", {
      objectives: ["Render lists with keys", "Create and edit with forms", "Delete with confirmation"],
      text: [
        "A record list renders one component per item with a stable `key` (use the record id, never the array index, so React can track items across re-renders). Creating and editing use a form whose state mirrors the fields; submitting sends a request and updates the list. Deleting asks for confirmation and then removes the record from state.",
        "Keep the server as the source of truth: after a mutation, use the record the server returns rather than guessing what was saved, and show server validation errors next to the fields.",
      ],
      code: { code: `// Pure helpers a list view would use
function addRecord(records, created) {
  return [...records, created];
}
function replaceRecord(records, updated) {
  return records.map((r) => (r.id === updated.id ? updated : r));
}
function removeRecord(records, id) {
  return records.filter((r) => r.id !== id);
}

const list = [{ id: 1, name: "Ada" }];
console.log(addRecord(list, { id: 2, name: "Ben" }).length);
console.log(replaceRecord(list, { id: 1, name: "Ada L" })[0].name);
console.log(removeRecord(list, 1).length);`, explanation: ["Each helper returns a new array, which is how React state is updated.", "The server's returned record is used, not a guess.", "Deletion filters the record out."] },
      mistake: { title: "Using the array index as a key", body: "When items are added, removed or reordered, React matches the wrong elements and state can leak between rows. Use a stable id." },
      checks: [mcq("What should be used as the key when rendering a list?", ["The array index", "A stable id from the record", "A random number", "The record name"], 1, "A stable id lets React track items correctly across re-renders.", "Stable identity."), mcq("After a successful update, which data should the UI use?", ["The form values", "The record returned by the server", "A guess", "The old record"], 1, "The server may normalise or compute fields, so use what it returns.", "Server is the source of truth.")],
    }),
  ],
  practical: topic("react-frontend-for-student-api", "Practical: Build a React frontend for the student management API", "Write the data logic a React interface needs: filtering, sorting, pagination, form state and server responses.", {
    objectives: ["Implement the pure logic behind a list view", "Validate a form the way a component would", "Apply server responses to local state"],
    text: [
      "React components are thin wrappers around logic that can be tested on its own. In this practical you implement the functions a student list view needs: filtering and sorting, pagination, form validation and applying server responses to local state.",
      "The React component would call these functions and render the result; the tests call them directly, which is how you test a frontend without a browser.",
    ],
    code: { code: `// What the component does with these results
const visible = paginate(sortAndFilter(students, query), page, pageSize);
// render visible.items, show page controls from visible.totalPages`, explanation: ["The pipeline is filter, sort, paginate.", "The component renders the result and the page controls.", "Every step is a pure function."] },
    steps: [
      { title: "Filter and sort", body: "Search by name, filter by status and sort by name or score." },
      { title: "Paginate", body: "Return the items for a page plus the page count, clamped to valid pages." },
      { title: "Validate", body: "Return field errors for the form." },
      { title: "Apply responses", body: "Add, replace and remove records from local state." },
    ],
    checks: [mcq("Why put list logic in plain functions?", ["React requires it", "They can be tested without a browser and reused by any component", "They are faster", "To avoid JSX"], 1, "Pure functions are easy to test and reuse; the component only renders their output.", "Testable logic.")],
    exercise: ex("m11-frontend-logic", "Student list logic", "build", "Implement five functions. `filterStudents(students, { search, status })` returns students whose name contains `search` (case-insensitive) and whose status matches when `status` is `'passed'`, `'failed'` or `'all'` (a score of 60 or more is passed). `sortStudents(students, field)` returns a new array sorted by `name` (alphabetical) or `score` (descending); an unknown field leaves the order unchanged. `paginate(items, page, pageSize)` returns `{ items, page, totalPages, total }` where `page` is clamped between 1 and the number of pages (at least 1) and `pageSize` is at least 1. `validateStudentForm(values)` returns an object of field errors (`{ name?: string, score?: string }`): name is required with at least 2 characters, score must be a number from 0 to 100 after conversion with Number(). `applyServerResponse(students, action, payload)` returns a new array: `'create'` appends the payload, `'update'` replaces the record with the same id, `'delete'` removes the record with the given id.", `function filterStudents(students, { search = "", status = "all" } = {}) {
  // Search by name and filter by status
}

function sortStudents(students, field) {
  // Return a new sorted array
}

function paginate(items, page, pageSize) {
  // Return { items, page, totalPages, total }
}

function validateStudentForm(values) {
  // Return an object of field errors
}

function applyServerResponse(students, action, payload) {
  // create, update or delete
}

const students = [
  { id: 1, name: "Ada", score: 92 },
  { id: 2, name: "Ben", score: 58 },
  { id: 3, name: "Cy", score: 70 },
];
console.log(paginate(sortStudents(filterStudents(students, { search: "" }), "score"), 1, 2));`, `function filterStudents(students, { search = "", status = "all" } = {}) {
  const needle = String(search).toLowerCase();
  return students.filter((student) => {
    const matchesName = student.name.toLowerCase().includes(needle);
    const passed = student.score >= 60;
    const matchesStatus = status === "all" || (status === "passed" ? passed : !passed);
    return matchesName && matchesStatus;
  });
}

function sortStudents(students, field) {
  const copy = [...students];
  if (field === "name") copy.sort((a, b) => a.name.localeCompare(b.name));
  else if (field === "score") copy.sort((a, b) => b.score - a.score);
  return copy;
}

function paginate(items, page, pageSize) {
  const size = Math.max(1, Math.floor(pageSize) || 1);
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / size));
  const current = Math.min(Math.max(1, Math.floor(page) || 1), totalPages);
  const start = (current - 1) * size;
  return { items: items.slice(start, start + size), page: current, totalPages, total };
}

function validateStudentForm(values) {
  const errors = {};
  const name = typeof values?.name === "string" ? values.name.trim() : "";
  const score = Number(values?.score);
  if (name.length < 2) errors.name = "Enter a name of at least 2 characters";
  if (values?.score === "" || values?.score === undefined || Number.isNaN(score) || score < 0 || score > 100) {
    errors.score = "Score must be between 0 and 100";
  }
  return errors;
}

function applyServerResponse(students, action, payload) {
  if (action === "create") return [...students, payload];
  if (action === "update") return students.map((s) => (s.id === payload.id ? payload : s));
  if (action === "delete") return students.filter((s) => s.id !== payload.id);
  return students;
}

const students = [
  { id: 1, name: "Ada", score: 92 },
  { id: 2, name: "Ben", score: 58 },
  { id: 3, name: "Cy", score: 70 },
];
console.log(paginate(sortStudents(filterStudents(students, { search: "" }), "score"), 1, 2));`, [
      test("filters by name", "filterStudents([{name:'Ada',score:90},{name:'Ben',score:50}], { search: 'ad' }).length", 1),
      test("filters by passed", "filterStudents([{name:'Ada',score:90},{name:'Ben',score:50}], { status: 'passed' }).map((s) => s.name)", ["Ada"]),
      test("filters by failed", "filterStudents([{name:'Ada',score:90},{name:'Ben',score:50}], { status: 'failed' }).map((s) => s.name)", ["Ben"]),
      test("sorts by score descending", "sortStudents([{name:'A',score:10},{name:'B',score:90}], 'score').map((s) => s.name)", ["B", "A"]),
      test("sorts by name", "sortStudents([{name:'Cy',score:1},{name:'Ada',score:2}], 'name').map((s) => s.name)", ["Ada", "Cy"]),
      test("sorting does not mutate", "(() => { const list = [{name:'B',score:1},{name:'A',score:2}]; sortStudents(list, 'name'); return list[0].name; })()", "B"),
      test("paginates the first page", "paginate([1,2,3,4,5], 1, 2).items", [1, 2]),
      test("paginates the last page", "paginate([1,2,3,4,5], 3, 2).items", [5]),
      test("clamps a page that is too high", "paginate([1,2,3], 9, 2).page", 2),
      test("clamps a page below one", "paginate([1,2,3], 0, 2).page", 1),
      test("reports totals", "(() => { const p = paginate([1,2,3], 1, 2); return [p.total, p.totalPages]; })()", [3, 2]),
      test("empty list has one page", "paginate([], 1, 10).totalPages", 1),
      test("valid form has no errors", "validateStudentForm({ name: 'Ada', score: '92' })", {}),
      test("reports a short name", "validateStudentForm({ name: 'A', score: '50' }).name", "Enter a name of at least 2 characters"),
      test("reports an invalid score", "validateStudentForm({ name: 'Ada', score: '200' }).score", "Score must be between 0 and 100"),
      test("creates a record", "applyServerResponse([{id:1}], 'create', {id:2}).length", 2),
      test("updates a record", "applyServerResponse([{id:1,name:'A'}], 'update', {id:1,name:'B'})[0].name", "B"),
      test("deletes a record", "applyServerResponse([{id:1},{id:2}], 'delete', {id:1}).map((s) => s.id)", [2]),
    ], [
      "Use toLowerCase and includes for the search.",
      "Copy the array with [...] before sorting so the original is untouched.",
      "Clamp the page between 1 and totalPages.",
      "Number('') is 0, so check for an empty string explicitly.",
    ], "These five functions are the logic behind every list view you will build: filter, sort, paginate, validate and apply server responses. Keeping them pure makes the React components trivial and the tests fast.", 70),
    minutes: 50,
    quest: { title: "The Workshop Without a Window", briefing: ["The workshop builds excellent machines but nobody can see them. The interface is a blank wall.", "Build the logic the interface needs: search, sort, page, validate and update. Once the workshop can show its work, the city will see what it makes."], success: "The interface shows every student, responds to every search and never shows a stale record.", failHint: "Check the page clamping and make sure sorting returns a new array." },
  }),
  assessment: {
    title: "Frontend Integration and React Assessment",
    passScore: 70,
    questions: [
      mcq("Which element should trigger an action?", ["<div onclick>", "<button>", "<span>", "<a href='#'>"], 1, "A button is focusable, keyboard-activatable and announced correctly.", "Semantic element."),
      mcq("Which property inserts text without parsing HTML?", ["innerHTML", "textContent", "outerHTML", "insertAdjacentHTML"], 1, "textContent is safe for user data.", "Text, not markup."),
      mcq("What does event.preventDefault() do on a form submit?", ["Stops bubbling", "Prevents the page reload", "Clears fields", "Validates"], 1, "It cancels the browser's default submission.", "Cancel the default."),
      mcq("When does fetch reject?", ["On a 404", "On a 500", "On a network failure", "On a slow response"], 2, "fetch rejects only when the request cannot complete.", "Network failure."),
      mcq("What does useState return?", ["A value only", "A value and a setter", "A ref", "A promise"], 1, "const [value, setValue] = useState(initial).", "Value and setter."),
      mcq("Why use an empty dependency array in useEffect?", ["To run on every render", "To run the effect once on mount", "To skip cleanup", "To run before render"], 1, "[] runs the effect once after the first render.", "Once on mount."),
      mcq("What should be used as the key when rendering a list?", ["The index", "A stable id", "A random number", "The name"], 1, "A stable id lets React track items correctly.", "Stable identity."),
      mcq("Why use Link instead of an anchor for internal navigation?", ["Styling", "It navigates without a full page reload", "React requires it", "Caching"], 1, "Link performs client-side navigation.", "No reload."),
      mcq("What is the purpose of an effect cleanup function?", ["Reset state", "Undo the effect, such as aborting a request", "Run before render", "Memoise"], 1, "Cleanup aborts requests, clears timers and removes listeners.", "Undo the side effect."),
      tf("A protected route in React replaces server-side authorisation.", false, "It only controls rendering; the server must enforce access.", "Convenience only."),
      order("Arrange the states a data view should handle.", ["loading", "error", "empty", "data"], [0, 1, 2, 3], "A view starts loading, may error, may find nothing and finally shows data.", "From request to result."),
      mcq("Why validate on both client and server?", ["Speed", "Client feedback plus server safety", "CORS", "Testing"], 1, "The client helps the user; the server guarantees correctness.", "Feedback plus safety."),
    ],
  },
};
