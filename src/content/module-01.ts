import { complete, debug, ex, mcq, order, predict, prints, short, test, tf, topic, type ModuleSpec } from "./author.ts";

export const module01: ModuleSpec = {
  slug: "javascript-fundamentals",
  title: "JavaScript Fundamentals",
  description:
    "Start from zero: learn how JavaScript stores values, makes decisions, repeats work and organises logic into functions, arrays and objects. Every lesson ends with a check and many include a coding task you run in a real sandbox.",
  order: 1,
  region: {
    slug: "javascript-forest",
    name: "JavaScript Forest",
    tagline: "Where every program begins: values, decisions and loops.",
    theme: { ground: "#3f7d4e", groundAlt: "#356b43", path: "#c9b27c", accent: "#f2c14e", water: "#2f6f8f", prop: "trees" },
    mentor: { name: "Bramble", role: "Forest Ranger", color: "#4f9d69" },
    world: { x: 0.14, y: 0.78 },
  },
  topics: [
    topic(
      "introduction-to-javascript",
      "Introduction to JavaScript",
      "What JavaScript is, where it runs and why it is the language behind almost every modern web application.",
      {
        objectives: [
          "Describe what JavaScript is and what it is used for",
          "Explain the difference between a language and a runtime",
          "Run a first JavaScript statement",
        ],
        text: [
          "JavaScript is a programming language created in 1995 by Brendan Eich. It was designed to make web pages interactive, and it has grown into the most widely used programming language in the world. JavaScript is the only language that browsers run natively, and with Node.js the same language also runs on servers, in build tools, on mobile devices and in desktop applications.",
          "A **language** is a set of rules for writing instructions. A **runtime** is the program that executes those instructions. A browser contains a JavaScript engine (for example V8 in Chrome), and Node.js packages the same V8 engine with extra capabilities such as reading files and opening network connections. The language you write is identical; the runtime decides what the program is allowed to touch.",
          "In this course you will write JavaScript from the very first lesson. The code you write runs in an isolated sandbox on the server, so you get real output from real code instead of guessing.",
        ],
        diagram: {
          kind: "layers",
          title: "The JavaScript stack",
          nodes: [
            { label: "Your JavaScript code", note: "the instructions you write", tone: "accent" },
            { label: "JavaScript engine (V8)", note: "parses and executes the code" },
            { label: "Runtime APIs", note: "browser: DOM, fetch · Node.js: files, network" },
            { label: "Operating system", note: "memory, processes, devices", tone: "muted" },
          ],
          caption: "The same language runs in different runtimes, which expose different capabilities.",
        },
        code: {
          title: "Your first statements",
          code: `console.log("Hello, Runtime Academy!");
const year = 1995;
console.log("JavaScript was created in", year);`,
          explanation: [
            "console.log prints a line to the output panel. It is the simplest way to see what your program is doing.",
            "const creates a named value that cannot be reassigned. We will look at variables in detail in a later lesson.",
            "You can pass several values to console.log; they are joined with spaces.",
          ],
        },
        useCases: [
          { title: "Interactive websites", body: "Menus, forms, maps and live updates are all driven by JavaScript in the browser." },
          { title: "Server applications", body: "Node.js runs JavaScript on the server to handle requests, talk to databases and send emails." },
          { title: "Tooling and automation", body: "Build tools, test runners and scripts that developers rely on are written in JavaScript." },
        ],
        mistake: {
          title: "Thinking JavaScript and Java are related",
          body: "They are different languages with different syntax and purposes. JavaScript is not a simplified version of Java; the similar name was a marketing decision in 1995.",
        },
        checks: [
          mcq(
            "Which statement best describes the relationship between JavaScript and Node.js?",
            [
              "Node.js is a different language from JavaScript",
              "Node.js is a runtime that executes JavaScript outside the browser",
              "JavaScript only runs inside browsers",
              "Node.js is a database",
            ],
            1,
            "Node.js is a runtime: it uses the V8 engine to execute JavaScript and adds server-side capabilities such as file and network access.",
            "Ask yourself what a runtime adds to a language."
          ),
          tf(
            "JavaScript is the only programming language that web browsers run natively.",
            true,
            "Browsers execute JavaScript natively. Other languages can be compiled to JavaScript, but the browser engine runs JavaScript itself.",
            "Think about which language the browser engine understands without extra tooling."
          ),
        ],
        notes: "Start by running the example live. Ask the room what they think 'runtime' means before revealing the diagram.",
        quest: {
          title: "The Missing Variables",
          briefing: [
            "Welcome to JavaScript Forest, recruit. I am Bramble, the ranger here. Every system in the academy has gone dark because the values that describe it have gone missing.",
            "Before we can repair anything you need to see how JavaScript actually works. Read the briefing, run the first program, and answer the check.",
          ],
          success: "The forest lanterns are flickering again. That is the first system back online.",
          failHint: "Go back to the briefing: a language is the rules, a runtime is the program that runs them.",
        },
      }
    ),
    topic(
      "javascript-in-web-development",
      "JavaScript uses in web development",
      "How JavaScript fits alongside HTML and CSS, and what it does on the front end and the back end.",
      {
        objectives: [
          "Explain the roles of HTML, CSS and JavaScript",
          "Describe what the DOM is",
          "Tell the difference between front-end and back-end JavaScript",
        ],
        text: [
          "A web page is built from three technologies. **HTML** describes the structure and meaning of the content: headings, paragraphs, forms and images. **CSS** describes how it looks: colours, layout and typography. **JavaScript** describes how it behaves: what happens when a button is clicked, where data comes from and what changes on the page.",
          "In the browser, JavaScript interacts with the **DOM** (Document Object Model), a tree of objects that represents the page. Changing a DOM node changes what the user sees. On the server, JavaScript with Node.js receives requests, reads and writes data, and returns responses such as HTML or JSON. A full-stack application uses both sides.",
        ],
        diagram: {
          kind: "flow",
          title: "A request through a full-stack application",
          nodes: [
            { label: "Browser", note: "HTML + CSS + JavaScript", tone: "accent" },
            { label: "HTTP request", note: "GET /api/students" },
            { label: "Node.js server", note: "validates and processes", tone: "good" },
            { label: "PostgreSQL", note: "stores the records", tone: "warn" },
            { label: "JSON response", note: "back to the browser" },
          ],
        },
        code: {
          title: "Front-end JavaScript changes the page",
          language: "javascript",
          code: `// Runs in a browser, not in Node.js
const button = document.querySelector("#enrol");
button.addEventListener("click", () => {
  document.querySelector("#status").textContent = "Enrolment saved";
});`,
          explanation: [
            "document.querySelector finds an element in the DOM using a CSS selector.",
            "addEventListener runs a function when the user clicks the button.",
            "textContent changes the visible text. This is the browser-only API; in Node.js there is no document object.",
          ],
          runnable: false,
        },
        useCases: [
          { title: "Form handling", body: "Validate input before sending it to the server and show helpful messages." },
          { title: "Live data", body: "Load search results or notifications without reloading the page." },
          { title: "Server APIs", body: "Node.js handles authentication, business rules and database access." },
        ],
        mistake: {
          title: "Trying to use document in Node.js",
          body: "document and window exist only in browsers. In Node.js you use modules such as fs and http instead. Running the example above in the sandbox produces a ReferenceError, which is expected.",
        },
        checks: [
          mcq(
            "Which technology is responsible for how a page behaves when a user clicks a button?",
            ["HTML", "CSS", "JavaScript", "DNS"],
            2,
            "HTML provides structure, CSS provides appearance and JavaScript provides behaviour.",
            "Which of the three is a programming language?"
          ),
          mcq(
            "What is the DOM?",
            [
              "A database used by browsers",
              "A tree of objects that represents the page and can be changed by JavaScript",
              "A CSS file",
              "A Node.js module",
            ],
            1,
            "The Document Object Model is the in-memory representation of the page that JavaScript can read and modify.",
            "It is the thing JavaScript changes when it updates the page."
          ),
        ],
      }
    ),
    topic(
      "development-environment",
      "Development environment",
      "Set up the tools every JavaScript developer uses: an editor, Node.js, a terminal and the browser developer tools.",
      {
        objectives: [
          "Install and verify Node.js and npm",
          "Create and run a JavaScript file from the terminal",
          "Use the browser console and the Node REPL for quick experiments",
        ],
        text: [
          "A development environment is the set of tools you use to write and run code. At minimum you need a **code editor** (Visual Studio Code is a common choice), **Node.js** (which includes npm, the package manager) and a **terminal**. A browser with developer tools is needed for front-end work.",
          "Install Node.js from nodejs.org using the LTS (Long Term Support) release. After installation, open a terminal and run `node -v` and `npm -v`. If both print version numbers, the installation works. Create a file called `hello.js`, write `console.log('Hello')`, then run `node hello.js` from the folder that contains it.",
        ],
        steps: [
          { title: "Install Node.js", body: "Download the LTS installer from nodejs.org and accept the defaults.", code: "node -v\nnpm -v" },
          { title: "Create a project folder", body: "Keep each project in its own folder.", code: "mkdir my-first-app\ncd my-first-app" },
          { title: "Write and run a file", body: "Create hello.js in your editor, then run it with Node.", code: "node hello.js" },
          { title: "Try the REPL", body: "Type node with no file name to open an interactive prompt. Type .exit to leave.", code: "node\n> 2 + 2\n4" },
        ],
        code: {
          title: "Terminal session",
          language: "bash",
          code: `$ node -v
v22.23.4
$ echo 'console.log("Hello from a file")' > hello.js
$ node hello.js
Hello from a file`,
          explanation: [
            "node -v confirms which Node.js version is installed.",
            "The echo command writes a one-line program into hello.js.",
            "node hello.js executes the file and prints its output.",
          ],
          runnable: false,
        },
        mistake: {
          title: "Running node from the wrong folder",
          body: "The terminal must be in the folder that contains the file, or you must give the path. 'Cannot find module' usually means the path is wrong.",
        },
        checks: [
          mcq(
            "Which command prints the installed Node.js version?",
            ["npm start", "node -v", "node --run", "npm -v"],
            1,
            "node -v prints the Node.js version. npm -v prints the npm version.",
            "The flag is short for version."
          ),
          tf(
            "The Node REPL is an interactive prompt where you can type JavaScript expressions and see results immediately.",
            true,
            "Running node without a file opens the REPL, which evaluates expressions as you type them.",
            "What happens when you run node with no file name?"
          ),
        ],
      }
    ),
    topic(
      "var-let-const",
      "var, let and const",
      "Declare values with the right keyword and understand reassignment, block scope and why modern code avoids var.",
      {
        objectives: [
          "Declare variables with let and const",
          "Explain the difference between reassignment and mutation",
          "Choose the right keyword for a given situation",
        ],
        text: [
          "A **variable** is a name that refers to a value. JavaScript has three declaration keywords. `const` creates a binding that cannot be reassigned, `let` creates a binding that can be reassigned, and `var` is the older keyword with function scope and surprising hoisting behaviour. Modern code uses `const` by default and `let` when a value must change.",
          "`const` prevents **reassignment of the binding**, not change to the value itself. An object or array declared with `const` can still have its contents changed, because the variable still points to the same object. Use `const` unless you have a clear reason to reassign.",
        ],
        code: {
          title: "Choosing a keyword",
          code: `const academy = "Runtime Academy";   // never reassigned
let students = 0;                       // will change

students = students + 1;
students += 1;                          // shorthand for the line above

const config = { theme: "forest" };
config.theme = "harbour";               // allowed: the object is mutated, not reassigned

console.log(academy, students, config.theme);`,
          explanation: [
            "const is used for values that stay the same, which is most of them.",
            "let is used for counters, totals and anything that is reassigned.",
            "config.theme = ... changes a property inside the object. Writing config = {} would throw an error because the binding cannot be reassigned.",
          ],
        },
        mistake: {
          title: "Reassigning a const",
          body: "Writing `const total = 0; total = 5;` throws a TypeError. Declare it with let if it must change. Also avoid var: it ignores block scope and is hoisted in ways that cause subtle bugs.",
        },
        checks: [
          mcq(
            "What happens when you run `const count = 1; count = 2;`?",
            ["count becomes 2", "A TypeError is thrown because a const binding cannot be reassigned", "count becomes undefined", "Nothing happens"],
            1,
            "Reassigning a const binding throws a TypeError at runtime.",
            "const forbids reassignment of the name."
          ),
          mcq(
            "Which declaration allows the object to be modified after declaration?",
            ["const settings = { dark: true }; settings.dark = false;", "const settings = { dark: true }; settings = { dark: false };", "Both", "Neither"],
            0,
            "Changing a property (mutation) is allowed with const; replacing the whole object (reassignment) is not.",
            "Separate changing a property from replacing the variable."
          ),
        ],
        exercise: ex(
          "m1-declare-values",
          "Declare the academy constants",
          "build",
          "Declare a constant named `ACADEMY` with the value `\"Runtime\"`. Declare a `let` variable named `students` set to `0`, then increase it by `1` twice. Finally declare a constant `config` object with a property `region` set to `\"forest\"` and change that property to `\"harbour\"`.",
          `// Write your declarations below\n`,
          `const ACADEMY = "Runtime";
let students = 0;
students += 1;
students += 1;
const config = { region: "forest" };
config.region = "harbour";`,
          [
            test("ACADEMY is the string Runtime", "ACADEMY", "Runtime"),
            test("students is 2", "students", 2),
            test("config.region is harbour", "config.region", "harbour"),
            test("ACADEMY is declared with const", "/\\bconst\\s+ACADEMY\\b/.test(__source)", true),
          ],
          [
            "Start with const ACADEMY = \"Runtime\";",
            "Use += 1 to increase a number.",
            "For the last test the property must be changed, not the whole object.",
          ],
          "const is the default because it makes it obvious which values are meant to change. The config object shows that const protects the binding, not the contents."
        ),
      }
    ),
    topic(
      "javascript-data-types",
      "JavaScript data types",
      "Meet the seven primitive types and the object type, and learn how typeof and Object.is help you inspect them.",
      {
        objectives: [
          "List the primitive data types",
          "Use typeof to inspect a value",
          "Recognise the null quirk",
        ],
        text: [
          "JavaScript values fall into two families. The **primitives** are `string`, `number`, `bigint`, `boolean`, `undefined`, `symbol` and `null`. Everything else is an **object**, including arrays, functions, dates and regular expressions. Primitives are immutable: you cannot change the third character of a string, you can only create a new string.",
          "`typeof` returns a string describing the type. It is useful but has one famous quirk: `typeof null` returns `\"object\"` even though null is a primitive. This is a bug from 1995 that was never fixed because fixing it would break existing websites. Use `value === null` to test for null.",
        ],
        code: {
          title: "Inspecting types",
          code: `const name = "Ada";            // string
const score = 98.5;            // number
const passed = true;           // boolean
let mentor;                    // undefined (declared, no value)
const nothing = null;          // null (intentional absence)
const big = 9007199254740993n; // bigint
const id = Symbol("id");       // symbol

console.log(typeof name, typeof score, typeof passed);
console.log(typeof mentor, typeof nothing); // "undefined" "object"
console.log(typeof [1, 2], typeof function () {}, typeof new Date());`,
          explanation: [
            "Numbers are always 64-bit floating point; there is no separate integer type.",
            "undefined means a variable exists but has no value. null means you deliberately set it to nothing.",
            "Arrays, functions and dates are all objects, so typeof reports \"object\" or \"function\".",
          ],
        },
        mistake: {
          title: "Trusting typeof null",
          body: "typeof null === \"object\" is a historical bug. Always compare directly: value === null.",
        },
        checks: [
          mcq(
            "What does `typeof null` return?",
            ["\"null\"", "\"object\"", "\"undefined\"", "\"number\""],
            1,
            "typeof null returns \"object\" because of a bug in the original implementation that has been kept for compatibility.",
            "It is the famous quirk mentioned in the lesson."
          ),
          mcq(
            "Which of these is NOT a primitive value?",
            ["\"hello\"", "42", "[1, 2, 3]", "true"],
            2,
            "Arrays are objects. Strings, numbers and booleans are primitives.",
            "One of these can hold many values and has methods because it is an object."
          ),
        ],
      }
    ),
    topic(
      "primitive-and-reference-types",
      "Primitive and reference types",
      "Understand how values are copied, why objects are shared by reference and where unexpected mutations come from.",
      {
        objectives: [
          "Explain how primitives are copied",
          "Explain how objects are shared by reference",
          "Avoid accidental mutation of shared objects",
        ],
        text: [
          "When you assign a primitive to another variable, JavaScript copies the value. Changing the copy leaves the original alone. When you assign an object or array, JavaScript copies the **reference**: both variables point to the same object in memory, so a change made through one name is visible through the other.",
          "This is the source of many bugs. Passing an array into a function and sorting it inside changes the caller's array too. When you need an independent copy, create one explicitly, for example with the spread operator `{ ...original }` or `[...original]`. Remember that spread makes a **shallow** copy: nested objects are still shared.",
        ],
        diagram: {
          kind: "compare",
          title: "Copying primitives versus objects",
          nodes: [
            { label: "let a = 5; let b = a;", note: "b gets its own copy of 5", tone: "good" },
            { label: "let x = {n: 5}; let y = x;", note: "x and y point to the same object", tone: "warn" },
            { label: "y.n = 9", note: "x.n is now 9 as well", tone: "warn" },
            { label: "let z = { ...x }", note: "z is a separate shallow copy", tone: "good" },
          ],
        },
        code: {
          title: "Copies and references",
          code: `let a = 5;
let b = a;
b = 9;
console.log(a, b); // 5 9  (independent copies)

const original = { name: "Ada", tags: ["admin"] };
const alias = original;
alias.name = "Grace";
console.log(original.name); // "Grace" (same object)

const copy = { ...original };
copy.name = "Linus";
console.log(original.name, copy.name); // "Grace" "Linus"
copy.tags.push("editor");
console.log(original.tags); // ["admin", "editor"] (nested array is shared)`,
          explanation: [
            "Primitives are copied by value, so a and b are independent.",
            "alias and original refer to one object; changing one changes the other.",
            "Spread creates a new top-level object, but the nested tags array is still shared.",
          ],
        },
        mistake: {
          title: "Assuming spread makes a deep copy",
          body: "{ ...obj } and [...arr] copy only one level. For nested structures, copy each level you intend to change, or use structuredClone(obj).",
        },
        checks: [
          predict(
            "What is printed?",
            `const nums = [1, 2, 3];
const other = nums;
other.push(4);
console.log(nums.length);`,
            ["3", "4", "undefined", "An error"],
            1,
            "other and nums reference the same array, so pushing through other changes nums too.",
            "Do both names point to the same array?"
          ),
          mcq(
            "Which expression creates a new top-level object copy of `user`?",
            ["const copy = user;", "const copy = { ...user };", "const copy = user === user;", "const copy = Object.keys(user);"],
            1,
            "Spread copies own enumerable properties into a new object. Assignment only copies the reference.",
            "Look for the syntax that builds a new object literal."
          ),
        ],
      }
    ),
    topic(
      "operators-and-expressions",
      "Operators and expressions",
      "Combine values with arithmetic, comparison and logical operators, and learn why strict equality is the safe default.",
      {
        objectives: [
          "Use arithmetic, comparison and logical operators",
          "Explain the difference between == and ===",
          "Use &&, || and ?? with confidence",
        ],
        text: [
          "An **expression** is any piece of code that produces a value. Operators combine values: arithmetic (`+ - * / % **`), comparison (`< > <= >=`), equality (`=== !== == !=`) and logical (`&& || !`). The nullish coalescing operator `??` returns the right side only when the left side is `null` or `undefined`.",
          "Always prefer strict equality `===` and `!==`. Loose equality `==` converts types before comparing, which produces surprising results such as `0 == \"\"` being `true`. With `&&` and `||`, JavaScript returns one of the operands rather than a boolean, which is why `name || \"Guest\"` is such a common default pattern. Prefer `??` when only null and undefined should trigger the fallback, because `0` and `\"\"` are valid values that `||` would wrongly replace.",
        ],
        code: {
          title: "Operators in action",
          code: `console.log(7 % 3, 2 ** 5);        // 1 32
console.log(5 === "5", 5 == "5");   // false true

const input = "";
console.log(input || "Guest");      // "Guest"  (empty string is falsy)
console.log(input ?? "Guest");      // ""       (only null/undefined trigger ??)

const score = 0;
console.log(score || 100, score ?? 100); // 100 0

const user = { name: "Ada" };
console.log(user && user.name);     // "Ada"
console.log(!user);                 // false`,
          explanation: [
            "% gives the remainder and ** raises to a power.",
            "=== compares without type conversion; == converts first.",
            "|| falls back on any falsy value (0, \"\", false, null, undefined, NaN); ?? falls back only on null and undefined.",
          ],
        },
        mistake: {
          title: "Using || for numeric defaults",
          body: "total || 10 turns a legitimate 0 into 10. Use total ?? 10 when zero is a valid value.",
        },
        checks: [
          predict(
            "What does `0 ?? 5` evaluate to?",
            `console.log(0 ?? 5);`,
            ["0", "5", "null", "true"],
            0,
            "?? only replaces null and undefined, so 0 is kept.",
            "Which values trigger the right-hand side of ???"
          ),
          mcq(
            "Why is `===` preferred over `==`?",
            ["It is faster", "It compares without converting types, so results are predictable", "It works on objects", "It is required by Node.js"],
            1,
            "Strict equality avoids implicit type conversion, which removes a whole class of surprising comparisons.",
            "Think about what == does to the types before comparing."
          ),
        ],
      }
    ),
    topic(
      "type-conversion-and-coercion",
      "Type conversion and coercion",
      "Convert values explicitly and understand the automatic conversions JavaScript performs behind your back.",
      {
        objectives: [
          "Convert between strings, numbers and booleans explicitly",
          "Describe what coercion does in common operations",
          "Avoid the classic pitfalls with + and numeric input",
        ],
        text: [
          "**Type conversion** is when you deliberately change a type, for example with `Number(\"42\")`, `String(42)` or `Boolean(value)`. **Coercion** is when JavaScript changes types automatically to complete an operation. The `+` operator is the main source of surprises: if either operand is a string, it concatenates instead of adding.",
          "Values that convert to false are called **falsy**: `false`, `0`, `-0`, `0n`, `\"\"`, `null`, `undefined` and `NaN`. Everything else is truthy, including empty arrays and empty objects. When reading numbers from forms or command-line arguments, convert explicitly with `Number()` or `parseInt()` and check the result with `Number.isNaN()`.",
        ],
        code: {
          title: "Explicit conversion beats guessing",
          code: `console.log("5" + 3);            // "53"  (string concatenation)
console.log("5" - 3);            // 2     (numeric coercion)
console.log(Number("42"), Number("42px"));   // 42 NaN
console.log(parseInt("42px", 10));           // 42
console.log(Boolean(""), Boolean("0"), Boolean([])); // false true true

const input = "17";
const age = Number(input);
console.log(Number.isNaN(age) ? "Not a number" : age + 1); // 18`,
          explanation: [
            "+ with a string concatenates; other arithmetic operators convert to numbers.",
            "Number() requires the whole string to be numeric; parseInt reads the leading digits.",
            "Number.isNaN is the reliable test; the global isNaN coerces first and gives false positives.",
          ],
        },
        mistake: {
          title: "Adding numbers that came from a form",
          body: "Form values and command-line arguments are strings. \"5\" + 3 gives \"53\". Convert with Number() before doing arithmetic.",
        },
        checks: [
          predict(
            "What is the output?",
            `console.log("10" + 1, "10" - 1);`,
            ["11 9", "\"101\" 9", "\"101\" \"9\"", "11 \"9\""],
            1,
            "+ concatenates because one operand is a string; - converts both to numbers.",
            "Only + has a string behaviour."
          ),
          mcq(
            "Which value is truthy?",
            ["\"\"", "0", "[]", "null"],
            2,
            "An empty array is an object, and all objects are truthy.",
            "Empty arrays and empty objects are the exceptions to the 'empty means false' intuition."
          ),
        ],
      }
    ),
    topic(
      "conditional-statements",
      "Conditional statements",
      "Make decisions with if, else and switch, and write clear conditions with comparison and logical operators.",
      {
        objectives: [
          "Write if, else if and else chains",
          "Use switch for multi-way decisions",
          "Choose between conditions and ternaries",
        ],
        text: [
          "A conditional runs different code depending on whether a condition is truthy. The `if` statement is the basic form; `else if` chains additional tests; `else` is the fallback. JavaScript evaluates conditions from top to bottom and runs the first branch whose condition is truthy.",
          "Use `switch` when comparing one value against several fixed cases. Remember that cases fall through unless you end them with `break`. For short decisions that produce a value, the **ternary** operator `condition ? a : b` is an expression and can be assigned or returned directly.",
        ],
        code: {
          title: "Grading with conditions",
          code: `function grade(score) {
  if (score >= 90) {
    return "A";
  } else if (score >= 75) {
    return "B";
  } else if (score >= 60) {
    return "C";
  }
  return "F";
}

console.log(grade(95), grade(80), grade(40));

const status = grade(80) === "A" ? "honours" : "standard";
console.log(status);

function dayType(day) {
  switch (day) {
    case "Saturday":
    case "Sunday":
      return "weekend";
    default:
      return "weekday";
  }
}
console.log(dayType("Sunday"));`,
          explanation: [
            "Order matters: the first true condition wins, so test the highest threshold first.",
            "return exits the function, so no else is needed after a return.",
            "The ternary produces a value; use it for simple choices, not for long chains.",
            "switch cases that share a result can be stacked; default handles everything else.",
          ],
        },
        mistake: {
          title: "Using = instead of ===",
          body: "if (role = \"admin\") assigns and is always truthy. Use === for comparison. A linter catches this immediately.",
        },
        checks: [
          predict(
            "What does the function return for grade(75)?",
            `function grade(score) {
  if (score >= 90) return "A";
  else if (score >= 75) return "B";
  else return "F";
}
console.log(grade(75));`,
            ["A", "B", "F", "undefined"],
            1,
            "75 is not >= 90 but is >= 75, so the second branch returns \"B\".",
            "Conditions are tested in order."
          ),
          mcq(
            "What is the value of `false ? \"yes\" : \"no\"`?",
            ["\"yes\"", "\"no\"", "false", "undefined"],
            1,
            "The ternary returns the second value when the condition is falsy.",
            "The value after the colon is used when the condition is false."
          ),
        ],
        exercise: ex(
          "m1-grade-function",
          "Write the grade function",
          "build",
          "Complete `grade(score)` so it returns `\"A\"` for 90 and above, `\"B\"` for 75 to 89, `\"C\"` for 60 to 74 and `\"F\"` below 60. Scores are always numbers between 0 and 100.",
          `function grade(score) {
  // Write your conditions here
}

console.log(grade(95));`,
          `function grade(score) {
  if (score >= 90) return "A";
  if (score >= 75) return "B";
  if (score >= 60) return "C";
  return "F";
}

console.log(grade(95));`,
          [
            test("95 is an A", "grade(95)", "A"),
            test("90 is an A", "grade(90)", "A"),
            test("75 is a B", "grade(75)", "B"),
            test("60 is a C", "grade(60)", "C"),
            test("59 is an F", "grade(59)", "F"),
            test("0 is an F", "grade(0)", "F"),
          ],
          [
            "Test the highest boundary first.",
            "Use >= so that exactly 90 is an A.",
            "The last case can be a plain return.",
          ],
          "Testing boundary values (90, 75, 60, 59) is the key habit: off-by-one errors hide at the edges of each range."
        ),
      }
    ),
    topic(
      "loops",
      "Loops",
      "Repeat work with for, while and for...of, and control iteration with break and continue.",
      {
        objectives: [
          "Write for, while and for...of loops",
          "Use break and continue",
          "Avoid infinite loops",
        ],
        text: [
          "A loop repeats a block of code. The `for` loop has three parts: an initialiser, a condition and an update, which makes it ideal when you know how many iterations you need. A `while` loop repeats as long as its condition is truthy and is better when the number of iterations is unknown. `for...of` iterates over the values of an array, string or other iterable and is the most readable choice for collections.",
          "`break` exits the loop immediately and `continue` skips to the next iteration. Every loop must make progress towards ending: if the condition never becomes false, the program hangs. That is why the sandbox in this course enforces a time limit.",
        ],
        code: {
          title: "Three kinds of loop",
          code: `// for: known number of iterations
let total = 0;
for (let i = 1; i <= 5; i++) {
  total += i;
}
console.log(total); // 15

// for...of: iterate values
const names = ["Ada", "Grace", "Linus"];
for (const name of names) {
  if (name === "Grace") continue; // skip this one
  console.log(name);
}

// while: unknown number of iterations
let attempts = 0;
while (attempts < 3) {
  attempts++;
  if (attempts === 2) break; // leave early
}
console.log(attempts); // 2`,
          explanation: [
            "for (let i = 1; i <= 5; i++) runs with i = 1, 2, 3, 4, 5.",
            "for...of gives each value directly; no index bookkeeping is needed.",
            "continue skips the rest of the body; break leaves the loop.",
          ],
        },
        mistake: {
          title: "Forgetting to update the loop variable",
          body: "while (i < 10) { total += i; } never changes i, so the loop never ends. Make sure every loop moves towards its exit condition.",
        },
        checks: [
          predict(
            "How many times does the body run?",
            `for (let i = 0; i < 3; i++) {
  console.log(i);
}`,
            ["2", "3", "4", "Infinite"],
            1,
            "i takes the values 0, 1 and 2, so the body runs three times.",
            "The condition is checked before each iteration."
          ),
          mcq(
            "Which statement skips the rest of the current iteration and continues with the next?",
            ["break", "continue", "return", "skip"],
            1,
            "continue moves to the next iteration; break ends the loop entirely.",
            "One of these words ends the loop, the other only skips ahead."
          ),
        ],
        exercise: ex(
          "m1-sum-evens",
          "Sum the even numbers",
          "build",
          "Write a function `sumEvens(numbers)` that returns the sum of only the even numbers in the array. Use a loop and the remainder operator. An empty array returns 0.",
          `function sumEvens(numbers) {
  // Write your loop here
}

console.log(sumEvens([1, 2, 3, 4]));`,
          `function sumEvens(numbers) {
  let total = 0;
  for (const n of numbers) {
    if (n % 2 === 0) total += n;
  }
  return total;
}

console.log(sumEvens([1, 2, 3, 4]));`,
          [
            test("sums 2 and 4", "sumEvens([1, 2, 3, 4])", 6),
            test("empty array is 0", "sumEvens([])", 0),
            test("no evens is 0", "sumEvens([1, 3, 5])", 0),
            test("handles negatives", "sumEvens([-2, -1, 2])", 0),
            test("handles duplicates", "sumEvens([2, 2, 2])", 6),
          ],
          [
            "Start with let total = 0.",
            "A number is even when n % 2 === 0.",
            "Return total after the loop.",
          ],
          "A loop with an accumulator is the pattern behind every total, count or average you will write."
        ),
      }
    ),
    topic(
      "functions-and-function-expressions",
      "Functions and function expressions",
      "Package logic into reusable functions, declare them in different ways and understand what calling a function returns.",
      {
        objectives: [
          "Declare functions with the function keyword",
          "Assign function expressions to variables",
          "Explain the difference between defining and calling a function",
        ],
        text: [
          "A **function** is a reusable block of code that can be called with inputs and can return an output. A function declaration starts with the `function` keyword and is hoisted, meaning it can be called before it appears in the file. A **function expression** assigns a function to a variable; it is only available after that line runs.",
          "Calling a function means writing its name followed by parentheses: `greet(\"Ada\")`. Defining it without parentheses, as in `greet`, just refers to the function itself. Functions are values in JavaScript, so they can be stored in variables, passed to other functions and returned from functions.",
        ],
        code: {
          title: "Declarations and expressions",
          code: `// Function declaration (hoisted)
function greet(name) {
  return "Hello, " + name;
}
console.log(greet("Ada"));

// Function expression (not hoisted)
const shout = function (text) {
  return text.toUpperCase() + "!";
};
console.log(shout("hello"));

// Functions are values
const actions = [greet, shout];
console.log(actions[1]("runtime")); // "RUNTIME!"

// A function without return gives undefined
function logOnly(value) {
  console.log(value);
}
console.log(logOnly("x")); // prints x, then undefined`,
          explanation: [
            "A declaration can be called anywhere in its scope because it is hoisted.",
            "An expression is created when the line runs; calling it earlier throws a ReferenceError.",
            "Storing functions in an array works because functions are ordinary values.",
            "Without a return statement a function returns undefined.",
          ],
        },
        mistake: {
          title: "Forgetting the return statement",
          body: "A function that calculates a value but does not return it gives undefined. If you see undefined where you expected a result, look for a missing return.",
        },
        checks: [
          mcq(
            "What does a function return when it has no return statement?",
            ["null", "undefined", "0", "false"],
            1,
            "A function without an explicit return returns undefined.",
            "It is the same value as an unassigned variable."
          ),
          tf(
            "A function declaration can be called before the line where it is defined.",
            true,
            "Function declarations are hoisted to the top of their scope, so they can be called earlier.",
            "Which form of function is hoisted?"
          ),
        ],
      }
    ),
    topic(
      "arrow-functions",
      "Arrow functions",
      "Write compact functions with the arrow syntax and know when they behave differently from regular functions.",
      {
        objectives: [
          "Write arrow functions with implicit and explicit returns",
          "Return objects correctly from an arrow function",
          "Explain how arrow functions treat this",
        ],
        text: [
          "An **arrow function** is a shorter way to write a function expression: `const add = (a, b) => a + b;`. When the body is a single expression, it is returned implicitly, which makes arrow functions ideal for callbacks such as `map` and `filter`. When the body has several statements, use braces and an explicit `return`.",
          "Arrow functions do not have their own `this`; they inherit it from the surrounding scope. That makes them the right choice inside methods when you need the object's `this`, and the wrong choice when you want a function to define its own `this` (for example as an object method or an event handler that relies on `this`).",
        ],
        code: {
          title: "Arrow function forms",
          code: `const add = (a, b) => a + b;                 // implicit return
const square = n => n * n;                   // one parameter, no parentheses
const now = () => new Date();                // no parameters
const describe = (name) => {                 // block body needs return
  const upper = name.toUpperCase();
  return \`Student: \${upper}\`;
};
const makeUser = (name) => ({ name });       // wrap object in parentheses

console.log(add(2, 3), square(4), typeof now());
console.log(describe("ada"), makeUser("grace"));`,
          explanation: [
            "A single expression body is returned automatically.",
            "Parentheses around a single parameter are optional.",
            "An empty parameter list still needs ().",
            "Curly braces create a block, so return is required.",
            "To return an object literal implicitly, wrap it in parentheses so it is not read as a block.",
          ],
        },
        mistake: {
          title: "Returning an object without parentheses",
          body: "const make = name => { name } returns undefined, because the braces are read as a function body. Write name => ({ name }).",
        },
        checks: [
          mcq(
            "Which arrow function correctly returns an object?",
            ["const make = (n) => { name: n };", "const make = (n) => ({ name: n });", "const make = (n) => name: n;", "const make = (n) => return { name: n };"],
            1,
            "Wrapping the object literal in parentheses makes it an expression rather than a block.",
            "Braces right after the arrow are read as a function body."
          ),
          predict(
            "What does this print?",
            `const double = (n) => { n * 2 };
console.log(double(4));`,
            ["8", "undefined", "4", "NaN"],
            1,
            "A block body without a return statement gives undefined, even though the multiplication is evaluated.",
            "Look carefully for the return keyword."
          ),
        ],
      }
    ),
    topic(
      "parameters-and-return-values",
      "Function parameters and return values",
      "Pass inputs, provide defaults, handle rest parameters and return multiple values cleanly.",
      {
        objectives: [
          "Define parameters and default values",
          "Use rest parameters to accept any number of arguments",
          "Return several values using an object or array",
        ],
        text: [
          "**Parameters** are the names in the function definition; **arguments** are the values passed when calling it. JavaScript does not check the number or type of arguments: missing arguments become `undefined`, and extra arguments are ignored. Default parameters (`function greet(name = \"Guest\")`) supply a value when an argument is missing or `undefined`.",
          "The **rest parameter** (`...numbers`) collects all remaining arguments into a real array. A function can only return one value, so when you need to return several, return an object or an array and destructure it at the call site.",
        ],
        code: {
          title: "Defaults, rest and multiple returns",
          code: `function greet(name = "Guest") {
  return \`Hello, \${name}\`;
}
console.log(greet(), greet("Ada"));

function sum(...numbers) {
  return numbers.reduce((total, n) => total + n, 0);
}
console.log(sum(1, 2, 3), sum()); // 6 0

function stats(values) {
  const total = values.reduce((t, n) => t + n, 0);
  return { count: values.length, total, average: values.length ? total / values.length : 0 };
}
const { count, average } = stats([80, 90, 100]);
console.log(count, average); // 3 90`,
          explanation: [
            "The default is used only when the argument is undefined.",
            "rest collects 1, 2, 3 into the array [1, 2, 3]; calling with no arguments gives an empty array.",
            "Returning an object lets the caller pick the values it needs by name.",
          ],
        },
        mistake: {
          title: "Expecting default values to apply to null",
          body: "Defaults trigger only for undefined. greet(null) uses null as the name, so the output is \"Hello, null\".",
        },
        checks: [
          predict(
            "What is printed?",
            `function label(text = "none") { return text; }
console.log(label(undefined), label(null));`,
            ["none none", "none null", "null none", "undefined null"],
            1,
            "A default parameter replaces undefined but not null.",
            "Defaults only apply to one specific value."
          ),
          mcq(
            "What does `...items` in a parameter list do?",
            ["Spreads an array into separate arguments", "Collects all remaining arguments into an array", "Marks the function as async", "Creates a copy of the function"],
            1,
            "In a parameter list, ... is the rest operator and gathers arguments into an array.",
            "The same three dots mean different things in a parameter list and in a call."
          ),
        ],
      }
    ),
    topic(
      "scope-and-hoisting",
      "Scope and hoisting",
      "Understand where variables are visible, how nested scopes work and what hoisting really means.",
      {
        objectives: [
          "Distinguish global, function and block scope",
          "Explain lexical scoping and closures",
          "Describe hoisting for var, let, const and functions",
        ],
        text: [
          "**Scope** determines where a variable can be accessed. Variables declared with `let` and `const` have **block scope**: they exist only inside the `{ }` block where they were declared. `var` has function scope, so it leaks out of blocks such as `if` statements. JavaScript uses **lexical scoping**: a function can read variables from the scope in which it was defined, even after that scope has finished running. This is called a **closure**.",
          "**Hoisting** moves declarations to the top of their scope before execution. Function declarations are fully hoisted, so they can be called early. `var` declarations are hoisted but initialised to `undefined`. `let` and `const` are hoisted too, but accessing them before the declaration throws a `ReferenceError` because of the **temporal dead zone**.",
        ],
        diagram: {
          kind: "layers",
          title: "Scopes nest like boxes",
          nodes: [
            { label: "Global scope", note: "visible everywhere", tone: "muted" },
            { label: "Function scope", note: "visible inside the function and its nested functions" },
            { label: "Block scope", note: "let/const exist only inside { }", tone: "accent" },
            { label: "Inner functions remember outer variables", note: "this is a closure", tone: "good" },
          ],
        },
        code: {
          title: "Scope, closures and the temporal dead zone",
          code: `function outer() {
  const secret = "forest";
  function inner() {
    return secret; // inner remembers outer's scope
  }
  return inner;
}
const read = outer();
console.log(read()); // "forest" (closure)

if (true) {
  var leaked = "visible outside";
  let kept = "block only";
}
console.log(leaked); // "visible outside"
// console.log(kept); // ReferenceError

// console.log(early); // ReferenceError (temporal dead zone)
let early = 1;`,
          explanation: [
            "inner is defined inside outer, so it can read secret even after outer returned.",
            "var ignores block scope; let does not.",
            "Accessing a let variable before its declaration throws instead of giving undefined.",
          ],
        },
        mistake: {
          title: "Using var in loops",
          body: "var is function-scoped, so all iterations share one variable and callbacks created in a loop can read the final value. Use let, which creates a new binding for each iteration.",
        },
        checks: [
          predict(
            "What is printed?",
            `function makeCounter() {
  let count = 0;
  return () => ++count;
}
const next = makeCounter();
next();
console.log(next());`,
            ["1", "2", "undefined", "ReferenceError"],
            1,
            "The returned arrow function closes over count, so the second call sees 2.",
            "The inner function remembers the variable between calls."
          ),
          mcq(
            "What happens when you read a `let` variable before its declaration?",
            ["It is undefined", "A ReferenceError is thrown", "It is null", "It is 0"],
            1,
            "let and const are in the temporal dead zone until the declaration line runs, so reading them throws a ReferenceError.",
            "Unlike var, they are not initialised to undefined."
          ),
        ],
      }
    ),
    topic(
      "arrays",
      "Arrays",
      "Store ordered collections, read and change items, and use the array methods every developer relies on.",
      {
        objectives: [
          "Create, read and update arrays",
          "Use push, pop, shift, unshift, slice and splice",
          "Distinguish mutating methods from non-mutating ones",
        ],
        text: [
          "An **array** is an ordered collection of values, written with square brackets. Items are accessed by zero-based index: `fruits[0]` is the first item. Arrays have a `length` property and a long list of methods. Some methods **mutate** the original array (`push`, `pop`, `splice`, `sort`, `reverse`) while others return a new array (`slice`, `concat`, `map`, `filter`). Knowing which is which prevents accidental changes to shared data.",
          "`splice(start, deleteCount, ...items)` is the most flexible mutating method: it removes and inserts in place. `slice(start, end)` returns a copy of a portion without touching the original. To copy a whole array, use `[...original]` or `original.slice()`.",
        ],
        code: {
          title: "Working with arrays",
          code: `const fruits = ["apple", "banana", "cherry"];
console.log(fruits[0], fruits.length); // "apple" 3

fruits.push("date");            // add to the end
fruits.unshift("avocado");      // add to the start
const last = fruits.pop();      // remove from the end
console.log(last, fruits);      // "date" ["avocado","apple","banana","cherry"]

const middle = fruits.slice(1, 3);        // copy: ["apple","banana"]
const removed = fruits.splice(1, 1);      // mutate: remove 1 item at index 1
console.log(removed, fruits);             // ["apple"] ["avocado","banana","cherry"]

const numbers = [10, 2, 33, 4];
console.log([...numbers].sort((a, b) => a - b)); // [2,4,10,33] (copy, numeric sort)
console.log(numbers.includes(33), numbers.indexOf(4)); // true 3`,
          explanation: [
            "push and pop work at the end; unshift and shift work at the start.",
            "slice(1, 3) copies from index 1 up to but not including index 3.",
            "splice changes the original and returns the removed items.",
            "sort converts to strings by default, so always pass a comparator for numbers. Spread keeps the original order intact.",
          ],
        },
        mistake: {
          title: "Sorting numbers without a comparator",
          body: "[10, 2, 33].sort() gives [10, 2, 33] because it compares strings. Use sort((a, b) => a - b) for ascending numbers.",
        },
        checks: [
          predict(
            "What is the value of `items` after this code?",
            `const items = [1, 2, 3];
const copy = items.slice();
copy.push(4);
console.log(items.length);`,
            ["3", "4", "undefined", "1"],
            0,
            "slice() without arguments creates a new array, so pushing to copy does not change items.",
            "Does slice mutate the original?"
          ),
          mcq(
            "Which method removes the last element and returns it?",
            ["shift()", "pop()", "splice()", "slice()"],
            1,
            "pop removes and returns the last element. shift does the same for the first element.",
            "Think of a stack of plates."
          ),
        ],
        exercise: ex(
          "m1-array-rotate",
          "Repair the rotate function",
          "repair",
          "The function `rotate(items)` should return a **new** array with the last item moved to the front, leaving the original untouched. It currently has two bugs: it mutates the input and it loses the last item. Fix the code.",
          `function rotate(items) {
  const copy = items;
  const last = copy.pop();
  return copy.unshift(last);
}

console.log(rotate([1, 2, 3]));`,
          `function rotate(items) {
  const copy = [...items];
  if (copy.length === 0) return copy;
  const last = copy.pop();
  copy.unshift(last);
  return copy;
}

console.log(rotate([1, 2, 3]));`,
          [
            test("rotates three items", "rotate([1, 2, 3])", [3, 1, 2]),
            test("handles one item", "rotate([7])", [7]),
            test("handles an empty array", "rotate([])", []),
            test("does not mutate the input", "(() => { const a = [1, 2]; rotate(a); return a; })()", [1, 2]),
          ],
          [
            "const copy = items does not copy; both names point to one array.",
            "unshift returns the new length, not the array. Return the array itself.",
            "Use [...items] or items.slice() to make a real copy.",
            "An empty array has no last item: return it unchanged.",
          ],
          "Two classic bugs in one function: an alias instead of a copy, and returning the result of a method that returns a number instead of the array."
        ),
      }
    ),
    topic(
      "objects",
      "Objects",
      "Model real things with key-value pairs, read and write properties, and iterate over an object's contents.",
      {
        objectives: [
          "Create objects with literal syntax",
          "Read, add, update and delete properties",
          "Iterate with Object.keys, values and entries",
        ],
        text: [
          "An **object** groups related values under named keys. Create one with curly braces: `const student = { name: \"Ada\", score: 92 }`. Properties are read with dot notation (`student.name`) or bracket notation (`student[\"name\"]`), which is required when the key is stored in a variable. Properties can be added, updated and deleted at any time.",
          "Objects are unordered, so to loop over them you use helpers: `Object.keys(obj)` gives the keys, `Object.values(obj)` the values and `Object.entries(obj)` an array of `[key, value]` pairs that works well with `for...of` and destructuring. Checking whether a property exists is done with `in` or `Object.hasOwn(obj, key)`.",
        ],
        code: {
          title: "Creating and using objects",
          code: `const student = { name: "Ada", score: 92, "full name": "Ada Lovelace" };

console.log(student.name, student["full name"]); // dot vs bracket

student.city = "London";      // add
student.score = 95;           // update
delete student.city;          // remove

const field = "score";
console.log(student[field]);  // dynamic key needs brackets

for (const [key, value] of Object.entries(student)) {
  console.log(key, "=>", value);
}
console.log("name" in student, Object.hasOwn(student, "city")); // true false`,
          explanation: [
            "Bracket notation is required for keys with spaces and for dynamic keys.",
            "Adding and updating use the same syntax; delete removes a property.",
            "Object.entries produces [key, value] pairs, ideal for looping.",
            "in and Object.hasOwn test for the presence of a property.",
          ],
        },
        mistake: {
          title: "Using dot notation with a variable key",
          body: "student[field] reads the property whose name is stored in field. student.field looks for a property literally called \"field\" and gives undefined.",
        },
        checks: [
          predict(
            "What is printed?",
            `const user = { name: "Ada" };
const key = "name";
console.log(user.key);`,
            ["Ada", "undefined", "null", "ReferenceError"],
            1,
            "user.key looks for a property named \"key\"; the dynamic key requires user[key].",
            "Dot notation does not evaluate variables."
          ),
          mcq(
            "Which method returns an array of [key, value] pairs?",
            ["Object.keys()", "Object.values()", "Object.entries()", "Object.assign()"],
            2,
            "Object.entries returns an array of [key, value] arrays, which works well with destructuring in a for...of loop.",
            "The name suggests 'entries' in a dictionary."
          ),
        ],
      }
    ),
    topic(
      "destructuring",
      "Destructuring",
      "Unpack values from arrays and objects into named variables in a single line.",
      {
        objectives: [
          "Destructure arrays and objects",
          "Rename variables and provide defaults",
          "Use destructuring in function parameters",
        ],
        text: [
          "**Destructuring** lets you extract values from arrays and objects into variables. For objects you use the property names: `const { name, score } = student`. For arrays you use positions: `const [first, second] = scores`. You can rename with `const { name: studentName } = student` and provide defaults with `const { city = \"Unknown\" } = student`.",
          "Destructuring in function parameters is especially useful: `function print({ name, score })` lets callers pass an object and the function read only the parts it needs. The rest pattern `const { password, ...publicUser } = user` copies the remaining properties into a new object, which is a common way to remove a field without mutating the original.",
        ],
        code: {
          title: "Destructuring patterns",
          code: `const student = { name: "Ada", score: 92, city: "London" };
const { name, score } = student;
const { city: town = "Unknown", country = "UK" } = student;
console.log(name, score, town, country); // Ada 92 London UK

const scores = [88, 74, 95];
const [first, , third] = scores;         // skip the second item
console.log(first, third);               // 88 95

function summary({ name, score }) {
  return \`\${name} scored \${score}\`;
}
console.log(summary(student));

const { score: _ignored, ...profile } = student;
console.log(profile); // { name: "Ada", city: "London" }`,
          explanation: [
            "Property names on the left must match the object's keys.",
            "city: town renames the variable; = \"Unknown\" is the default when the property is missing.",
            "A comma with nothing between skips an array position.",
            "Parameter destructuring picks only the fields the function needs.",
            "The rest pattern copies everything except the listed keys into a new object.",
          ],
        },
        mistake: {
          title: "Destructuring from undefined",
          body: "const { name } = undefined throws a TypeError. When a value may be missing, default it first: const { name } = user ?? {}.",
        },
        checks: [
          predict(
            "What is printed?",
            `const [a, b = 10] = [5];
console.log(a, b);`,
            ["5 undefined", "5 10", "10 5", "undefined 10"],
            1,
            "The array has one item, so b uses its default value of 10.",
            "Defaults apply when the position is missing."
          ),
          mcq(
            "What does `const { id: userId } = account` do?",
            ["Creates a variable called id", "Reads account.id and stores it in a variable called userId", "Renames the property inside account", "Throws an error"],
            1,
            "The pattern key: variableName reads the property and assigns it to the new variable name; the object is unchanged.",
            "The part before the colon is the property; the part after is the variable."
          ),
        ],
      }
    ),
    topic(
      "spread-and-rest",
      "Spread and rest operators",
      "Use the three dots to copy, merge and collect values in arrays, objects and function calls.",
      {
        objectives: [
          "Spread arrays and objects into new values",
          "Merge objects and override properties",
          "Use rest to collect remaining items",
        ],
        text: [
          "The `...` operator has two meanings depending on position. In an expression or literal it is **spread**: it expands an iterable or object into individual items. In a parameter list or destructuring pattern it is **rest**: it collects the remaining items into a new array or object. Both work with arrays and objects.",
          "Spread is the idiomatic way to copy and merge: `[...a, ...b]` concatenates arrays, `{ ...defaults, ...overrides }` merges objects with later keys winning. Because spread makes a shallow copy, nested objects are still shared.",
        ],
        code: {
          title: "Spread and rest",
          code: `const base = [1, 2];
const extended = [...base, 3, 4];           // spread into a new array
console.log(extended);                       // [1,2,3,4]

const defaults = { theme: "light", page: 1 };
const custom = { ...defaults, theme: "dark" }; // later keys win
console.log(custom);                          // { theme: "dark", page: 1 }

function max(...numbers) {                   // rest parameters
  return Math.max(...numbers);               // spread into a call
}
console.log(max(3, 9, 4));                   // 9

const [head, ...tail] = [10, 20, 30];
console.log(head, tail);                     // 10 [20,30]`,
          explanation: [
            "Spread creates a new array containing the items of base followed by 3 and 4.",
            "Object spread copies own properties; properties listed later override earlier ones.",
            "rest gathers arguments into an array; spread passes that array into Math.max as separate arguments.",
            "In destructuring, rest collects the remaining elements.",
          ],
        },
        mistake: {
          title: "Expecting a deep copy",
          body: "{ ...user } copies references to nested objects. Changing user.address.city through the copy also changes the original.",
        },
        checks: [
          predict(
            "What is the value of `merged`?",
            `const merged = { ...{ a: 1, b: 2 }, ...{ b: 3 } };
console.log(merged);`,
            ["{ a: 1, b: 2 }", "{ a: 1, b: 3 }", "{ b: 3 }", "{ a: 1, b: 2, b: 3 }"],
            1,
            "The later spread overrides the earlier value of b, giving { a: 1, b: 3 }.",
            "Which spread is applied last?"
          ),
          mcq(
            "In `function log(...messages)`, what is `messages`?",
            ["The first argument", "An array of all arguments", "A string", "undefined"],
            1,
            "The rest parameter collects every argument into an array.",
            "Rest is used in a parameter list."
          ),
        ],
      }
    ),
    topic(
      "template-literals",
      "Template literals",
      "Build strings with backticks, embed expressions and write multi-line text cleanly.",
      {
        objectives: [
          "Create template literals with backticks",
          "Embed expressions with ${}",
          "Build multi-line strings and tagged templates",
        ],
        text: [
          "A **template literal** is written with backticks and can embed expressions using `${expression}`. This is clearer and less error-prone than joining strings with `+`. Template literals preserve new lines, which makes them convenient for multi-line messages, and they can contain quotes without escaping.",
          "A function placed directly before a template literal is called a **tag**. The tag receives the static string parts and the interpolated values, which is how libraries build SQL queries safely or highlight text. You will meet tagged templates again when working with database clients.",
        ],
        code: {
          title: "Building strings",
          code: `const name = "Ada";
const score = 92;

console.log(\`\${name} scored \${score} (\${score >= 90 ? "A" : "B"})\`);

const message = \`Dear \${name},

Your result is \${score}.
Regards,
Runtime Academy\`;
console.log(message);

function money(amount) {
  return \`$\${amount.toFixed(2)}\`;
}
console.log(money(12.5));`,
          explanation: [
            "Any expression works inside ${}, including ternaries and function calls.",
            "Line breaks inside backticks are kept, so the message spans several lines.",
            "Helper functions that return strings compose nicely inside template literals.",
          ],
        },
        mistake: {
          title: "Using single quotes with ${}",
          body: "'Hello ${name}' prints the characters ${name} literally. Only backticks interpolate.",
        },
        checks: [
          predict(
            "What is printed?",
            `const n = 3;
console.log(\`n is \${n + 1}\`);`,
            ["n is 3", "n is 4", "n is ${n + 1}", "n is n+1"],
            1,
            "The expression inside ${} is evaluated, giving 4.",
            "Anything inside ${} is JavaScript."
          ),
          tf(
            "Template literals can span multiple lines without escaping.",
            true,
            "New lines inside backticks are part of the string.",
            "Try it in the playground."
          ),
        ],
      }
    ),
    topic(
      "string-and-number-methods",
      "String and number methods",
      "Search, slice and format text, and round, parse and test numbers.",
      {
        objectives: [
          "Use common string methods",
          "Format and round numbers",
          "Parse numeric text safely",
        ],
        text: [
          "Strings are immutable, so every string method returns a new string. The methods you will use constantly are `toUpperCase()`, `toLowerCase()`, `trim()`, `includes()`, `startsWith()`, `endsWith()`, `slice()`, `split()`, `replace()` and `replaceAll()`. Remember that `slice` and `split` return new values and never change the original.",
          "Numbers have `toFixed(digits)` for formatting, `Math.round()`, `Math.floor()`, `Math.ceil()` and `Math.abs()`. To parse numbers from text use `Number()` or `parseInt(text, 10)` and validate with `Number.isNaN()`. `Math.random()` returns a value from 0 up to but not including 1.",
        ],
        code: {
          title: "Text and number toolbox",
          code: `const email = "  Ada.Lovelace@Example.EDU  ";
const clean = email.trim().toLowerCase();
console.log(clean);                         // "ada.lovelace@example.edu"
console.log(clean.includes("@"), clean.split("@")[1]); // true "example.edu"
console.log(clean.replace("example", "runtime"));

const price = 19.987;
console.log(price.toFixed(2), Math.round(price), Math.floor(price), Math.ceil(price)); // "19.99" 20 19 20

const input = "42";
const value = Number(input);
console.log(Number.isNaN(value) ? "invalid" : value * 2); // 84

console.log("a,b,c".split(",").map((s) => s.toUpperCase())); // ["A","B","C"]`,
          explanation: [
            "trim removes surrounding whitespace; toLowerCase normalises case for comparison.",
            "split breaks a string into an array, which can then be processed with array methods.",
            "toFixed returns a string with the requested number of decimals.",
            "Number() plus Number.isNaN is the safe parsing pattern.",
          ],
        },
        mistake: {
          title: "Expecting toFixed to return a number",
          body: "toFixed returns a string. If you need a number for arithmetic, wrap it: Number(price.toFixed(2)).",
        },
        checks: [
          predict(
            "What is printed?",
            `const text = "runtime academy";
console.log(text.split(" ").length, text.toUpperCase().slice(0, 7));`,
            ["2 RUNTIME", "1 runtime", "2 runtime", "3 RUNTIME"],
            0,
            "split(\" \") gives two words, and the upper-cased text sliced to 7 characters is \"RUNTIME\".",
            "Count the words, then slice the upper-case string."
          ),
          mcq(
            "What does `(3.14159).toFixed(2)` return?",
            ["3.14", "\"3.14\"", "3", "\"3.1\""],
            1,
            "toFixed returns a string rounded to the given number of decimals.",
            "Check the return type of toFixed."
          ),
        ],
      }
    ),
    topic(
      "array-methods",
      "map(), filter(), reduce(), find() and forEach()",
      "Transform, select and summarise collections with the higher-order array methods used in every real codebase.",
      {
        objectives: [
          "Transform arrays with map",
          "Select items with filter and find",
          "Summarise with reduce and choose forEach when no value is needed",
        ],
        text: [
          "These methods take a **callback function** and apply it to each element. `map` returns a new array of the same length with each item transformed. `filter` returns a new array with only the items for which the callback returned a truthy value. `find` returns the first matching item (or `undefined`). `reduce` combines all items into a single value, such as a total. `forEach` runs the callback for side effects and returns nothing.",
          "None of these methods mutate the original array (except that a callback could). Because `map` and `filter` return new arrays, they can be **chained**: `students.filter(s => s.passed).map(s => s.name)`. Prefer `map`/`filter` over manual loops when transforming data; use `forEach` only when you do not need a result.",
        ],
        code: {
          title: "The five methods",
          code: `const students = [
  { name: "Ada", score: 92 },
  { name: "Ben", score: 58 },
  { name: "Chidi", score: 81 },
];

const names = students.map((s) => s.name);
const passed = students.filter((s) => s.score >= 60);
const top = students.find((s) => s.score > 90);
const total = students.reduce((sum, s) => sum + s.score, 0);

console.log(names);                    // ["Ada","Ben","Chidi"]
console.log(passed.length, top.name);  // 2 "Ada"
console.log(total, total / students.length); // 231 77

students.forEach((s) => console.log(s.name.toUpperCase()));

// Chaining
console.log(students.filter((s) => s.score >= 60).map((s) => s.name).join(", "));`,
          explanation: [
            "map keeps the length and replaces each item with the callback's return value.",
            "filter keeps items where the callback is truthy; find stops at the first match.",
            "reduce takes an accumulator and an initial value (0 here).",
            "forEach is for side effects such as logging; it returns undefined.",
            "Chaining reads like a pipeline: select, then transform.",
          ],
        },
        mistake: {
          title: "Forgetting the initial value of reduce",
          body: "reduce without an initial value uses the first element as the accumulator and throws on an empty array. Always pass the starting value, for example 0 for a sum.",
        },
        checks: [
          predict(
            "What is printed?",
            `const nums = [1, 2, 3, 4];
console.log(nums.filter((n) => n % 2 === 0).map((n) => n * 10));`,
            ["[20, 40]", "[10, 20, 30, 40]", "[2, 4]", "[1, 3]"],
            0,
            "filter keeps the even numbers 2 and 4, and map multiplies each by 10.",
            "Work through the chain one step at a time."
          ),
          mcq(
            "Which method returns the first element that matches a condition?",
            ["filter", "find", "map", "reduce"],
            1,
            "find returns the first matching element, or undefined. filter returns all matches.",
            "One returns an array, the other returns a single item."
          ),
        ],
        exercise: ex(
          "m1-student-summary",
          "Summarise the class",
          "build",
          "Given an array of student objects with `name` and `score`, write two functions. `passedNames(students)` returns the names of students with a score of 60 or more, in the same order. `classAverage(students)` returns the average score as a number, or 0 for an empty array.",
          `function passedNames(students) {
  // Use filter and map
}

function classAverage(students) {
  // Use reduce
}

const students = [{ name: "Ada", score: 92 }, { name: "Ben", score: 58 }];
console.log(passedNames(students), classAverage(students));`,
          `function passedNames(students) {
  return students.filter((s) => s.score >= 60).map((s) => s.name);
}

function classAverage(students) {
  if (students.length === 0) return 0;
  return students.reduce((sum, s) => sum + s.score, 0) / students.length;
}

const students = [{ name: "Ada", score: 92 }, { name: "Ben", score: 58 }];
console.log(passedNames(students), classAverage(students));`,
          [
            test("returns passing names", "passedNames([{name:'Ada',score:92},{name:'Ben',score:58},{name:'Cy',score:60}])", ["Ada", "Cy"]),
            test("no passes gives empty array", "passedNames([{name:'Ben',score:10}])", []),
            test("average of two", "classAverage([{name:'A',score:80},{name:'B',score:100}])", 90),
            test("empty class average is 0", "classAverage([])", 0),
          ],
          [
            "filter first, then map to names.",
            "reduce with an initial value of 0 gives the total; divide by length.",
            "Guard against an empty array to avoid dividing by zero (NaN).",
          ],
          "filter + map and reduce are the workhorses of data processing. Returning 0 for an empty class avoids NaN, which would otherwise leak into reports."
        ),
      }
    ),
    topic(
      "error-handling",
      "Error handling",
      "Read error messages, throw your own errors and recover with try, catch and finally.",
      {
        objectives: [
          "Read a stack trace",
          "Use try, catch and finally",
          "Throw meaningful errors",
        ],
        text: [
          "JavaScript reports failures by **throwing** an error object. Built-in error types include `Error`, `TypeError`, `RangeError` and `SyntaxError`. When an error is thrown, normal execution stops and the runtime looks for a `catch` block. If none exists, the program crashes and prints the error with a **stack trace**: the chain of function calls that led to the failure.",
          "Use `try { ... } catch (error) { ... } finally { ... }` to handle failures you expect, such as invalid input or a failed network request. The `finally` block always runs, which makes it the right place to release resources. Throw your own errors with `throw new Error(\"message\")` when a function cannot do its job; a clear message is worth far more than a generic one.",
        ],
        code: {
          title: "Throwing and catching",
          code: `function parseScore(value) {
  const score = Number(value);
  if (Number.isNaN(score)) {
    throw new Error(\`"\${value}" is not a valid score\`);
  }
  if (score < 0 || score > 100) {
    throw new RangeError("Score must be between 0 and 100");
  }
  return score;
}

for (const input of ["85", "abc", "140"]) {
  try {
    console.log("Parsed:", parseScore(input));
  } catch (error) {
    console.log(\`Failed: \${error.message}\`);
  } finally {
    console.log("-- checked", input);
  }
}`,
          explanation: [
            "Validation happens early; the function throws as soon as the input is known to be wrong.",
            "Different error types communicate the kind of failure.",
            "catch receives the thrown error object; error.message is the readable part.",
            "finally runs after either outcome, so cleanup always happens.",
          ],
        },
        mistake: {
          title: "Empty catch blocks",
          body: "catch (e) {} hides real problems. At minimum log the error; better, handle it or rethrow it with context.",
        },
        checks: [
          mcq(
            "Which block always runs, whether an error was thrown or not?",
            ["try", "catch", "finally", "throw"],
            2,
            "finally runs after try and catch complete, regardless of the outcome.",
            "It is the block used for cleanup."
          ),
          predict(
            "What is printed?",
            `try {
  JSON.parse("{bad json");
} catch (error) {
  console.log("caught");
}
console.log("after");`,
            ["caught", "caught after", "after", "A SyntaxError stops the program"],
            1,
            "JSON.parse throws, the catch block logs \"caught\", and execution continues with \"after\".",
            "A caught error does not stop the program."
          ),
        ],
      }
    ),
    topic(
      "javascript-modules",
      "JavaScript modules",
      "Split programs into files with import and export, in both ES modules and CommonJS.",
      {
        objectives: [
          "Export values from a module",
          "Import named and default exports",
          "Explain the difference between ES modules and CommonJS",
        ],
        text: [
          "A **module** is a file that exports values for other files to use. Modules keep code organised, prevent name clashes and make pieces reusable. Modern JavaScript uses **ES modules**: `export` in one file and `import` in another. Node.js also supports the older **CommonJS** format, which uses `module.exports` and `require()`.",
          "ES modules are static: imports are resolved before the code runs, which allows tools to analyse and optimise them. CommonJS loads modules at runtime, which makes it flexible but harder to analyse. In Node.js you choose a format with the `package.json` field `type` (`\"module\"` for ESM) or the file extension (`.mjs` or `.cjs`). This course uses ES modules.",
        ],
        diagram: {
          kind: "flow",
          title: "Modules and dependencies",
          nodes: [
            { label: "math.js", note: "export function add()", tone: "accent" },
            { label: "report.js", note: "import { add } from './math.js'", tone: "good" },
            { label: "index.js", note: "import { report } from './report.js'" },
          ],
          caption: "Each file exports what others need and hides everything else.",
        },
        code: {
          title: "ES modules",
          code: `// math.js
export function add(a, b) {
  return a + b;
}
export const PI = 3.14159;

// report.js
import { add, PI } from "./math.js";
export default function report(a, b) {
  return \`\${a} + \${b} = \${add(a, b)} (PI \${PI})\`;
}

// index.js
import report from "./report.js";
console.log(report(2, 3));`,
          explanation: [
            "Named exports are imported with the same name inside curly braces.",
            "A default export is imported without braces and can be given any name.",
            "Each module has its own scope: variables that are not exported stay private.",
          ],
          runnable: false,
        },
        mistake: {
          title: "Mixing import and require",
          body: "require() does not work in an ES module file and import does not work in a CommonJS file. Pick one format per package and stay consistent.",
        },
        checks: [
          mcq(
            "Which syntax imports a named export called `add`?",
            ["import add from './math.js'", "import { add } from './math.js'", "require('./math.js').add", "export { add } from './math.js'"],
            1,
            "Named exports are imported with curly braces. The form without braces imports the default export.",
            "Named exports use braces."
          ),
          tf(
            "Each module has its own scope, so variables that are not exported cannot be used in other files.",
            true,
            "Modules encapsulate their internals; only exported values are visible to importers.",
            "Think about what export is for."
          ),
        ],
      }
    ),
    topic(
      "json",
      "JSON",
      "Exchange data between systems using JSON, the universal text format for APIs and configuration.",
      {
        objectives: [
          "Describe the JSON data types",
          "Convert between JSON text and JavaScript values",
          "Handle parse errors and common JSON pitfalls",
        ],
        text: [
          "**JSON** (JavaScript Object Notation) is a text format for structured data. It supports objects, arrays, strings, numbers, `true`, `false` and `null`. It is the default format for web APIs because every language can read it. JSON is stricter than JavaScript object literals: all keys and string values must use double quotes, and trailing commas, comments and `undefined` are not allowed.",
          "Use `JSON.stringify(value, null, 2)` to convert a JavaScript value into JSON text (the third argument pretty-prints it) and `JSON.parse(text)` to read it back. `JSON.parse` throws on invalid input, so wrap it in `try/catch` when the text comes from outside your program. Functions, `undefined` and `Date` objects are not represented directly: functions and undefined properties are dropped, and dates become ISO strings.",
        ],
        code: {
          title: "Reading and writing JSON",
          code: `const student = { name: "Ada", score: 92, tags: ["honours"], mentor: undefined };

const text = JSON.stringify(student, null, 2);
console.log(text); // mentor is omitted because undefined is not valid JSON

const parsed = JSON.parse(text);
console.log(parsed.name, parsed.tags[0], typeof parsed.score);

try {
  JSON.parse("{ name: 'Ada' }"); // single quotes are invalid JSON
} catch (error) {
  console.log("Invalid JSON:", error.message);
}`,
          explanation: [
            "JSON.stringify drops properties whose value is undefined.",
            "JSON.parse returns plain objects and arrays; numbers stay numbers.",
            "Invalid JSON throws a SyntaxError, so external input should always be parsed inside try/catch.",
          ],
        },
        mistake: {
          title: "Writing single quotes in JSON",
          body: "{ 'name': 'Ada' } is not valid JSON. Keys and strings must be double-quoted. The same rule applies to API request bodies.",
        },
        checks: [
          mcq(
            "Which value is not valid JSON?",
            ["null", "\"text\"", "undefined", "true"],
            2,
            "JSON supports null, strings, numbers, booleans, arrays and objects. undefined is a JavaScript value with no JSON representation.",
            "One of these is a JavaScript-only value."
          ),
          predict(
            "What does `JSON.stringify({ a: 1, b: undefined })` return?",
            `console.log(JSON.stringify({ a: 1, b: undefined }));`,
            ["{\"a\":1,\"b\":undefined}", "{\"a\":1}", "{\"a\":1,\"b\":null}", "An error"],
            1,
            "Properties with undefined values are omitted from the JSON output.",
            "undefined has no JSON equivalent."
          ),
        ],
      }
    ),
  ],
  practical: topic(
    "student-record-management-program",
    "Practical: Build a student record management program",
    "Combine variables, functions, arrays, objects, array methods, errors and JSON into one working program.",
    {
      objectives: [
        "Model records as objects and store them in an array",
        "Search, add and summarise records with array methods",
        "Validate input and report errors clearly",
        "Serialise the records to JSON",
      ],
      text: [
        "This practical brings together the whole module. You will build the data layer of a student record system: a list of student objects, functions to add and find students, a summary report, and a JSON export. The same structure reappears in every backend you will write later, where the array is replaced by a database table and the functions become API endpoints.",
        "Work through the task in stages: read the starter code, implement one function at a time, run the tests after each change, and use the hints if a test fails. The tests check behaviour, not exact code, so any correct implementation passes.",
      ],
      code: {
        title: "How the finished program is used",
        code: `const records = createRecords();
addStudent(records, { name: "Ada", score: 92 });
addStudent(records, { name: "Ben", score: 58 });

console.log(findStudent(records, "ada").score);  // 92
console.log(summarise(records));                 // { count: 2, average: 75, passed: 1 }
console.log(exportJSON(records).slice(0, 30));  // pretty JSON text`,
        explanation: [
          "createRecords returns an empty array; addStudent validates and pushes a record.",
          "findStudent is case-insensitive so that lookups are forgiving.",
          "summarise returns an object, the same shape an API would return as JSON.",
        ],
      },
      steps: [
        { title: "Model the record", body: "Each student is an object with a name (string) and a score (number from 0 to 100)." },
        { title: "Validate early", body: "addStudent must throw an Error for a missing name or a score outside 0 to 100." },
        { title: "Search", body: "findStudent compares lower-cased names and returns undefined when nothing matches." },
        { title: "Summarise", body: "Count the students, average the scores and count how many scored 60 or more." },
        { title: "Export", body: "Use JSON.stringify with indentation so the output is readable." },
      ],
      mistake: {
        title: "Mutating records while iterating",
        body: "When you remove or replace items during a loop you can skip elements. Build a new array with filter or map instead.",
      },
      checks: [
        mcq(
          "Why does addStudent validate before pushing?",
          ["To make the code longer", "So invalid data never enters the collection", "Because push requires validation", "To avoid using arrays"],
          1,
          "Validating at the boundary keeps the stored data consistent, which prevents bugs in every later function.",
          "What happens to the summary if a bad record gets in?"
        ),
      ],
      exercise: ex(
        "m1-student-records",
        "Student record management program",
        "build",
        "Implement the five functions. `createRecords()` returns an empty array. `addStudent(records, student)` validates the student (name must be a non-empty string, score must be a number from 0 to 100) and pushes `{ name, score }`, returning the new length. `findStudent(records, name)` returns the matching student (case-insensitive) or `undefined`. `summarise(records)` returns `{ count, average, passed }` where `passed` counts scores of 60 or more and `average` is rounded to one decimal place (0 for an empty list). `exportJSON(records)` returns pretty-printed JSON with two-space indentation.",
        `function createRecords() {
  return [];
}

function addStudent(records, student) {
  // Validate, then add. Throw an Error for invalid input.
}

function findStudent(records, name) {
  // Case-insensitive search
}

function summarise(records) {
  // Return { count, average, passed }
}

function exportJSON(records) {
  // Return pretty JSON text
}`,
        `function createRecords() {
  return [];
}

function addStudent(records, student) {
  if (!student || typeof student.name !== "string" || student.name.trim() === "") {
    throw new Error("A student needs a name");
  }
  if (typeof student.score !== "number" || Number.isNaN(student.score) || student.score < 0 || student.score > 100) {
    throw new Error("Score must be a number between 0 and 100");
  }
  records.push({ name: student.name.trim(), score: student.score });
  return records.length;
}

function findStudent(records, name) {
  const target = String(name).toLowerCase();
  return records.find((s) => s.name.toLowerCase() === target);
}

function summarise(records) {
  const count = records.length;
  if (count === 0) return { count: 0, average: 0, passed: 0 };
  const total = records.reduce((sum, s) => sum + s.score, 0);
  const passed = records.filter((s) => s.score >= 60).length;
  return { count, average: Math.round((total / count) * 10) / 10, passed };
}

function exportJSON(records) {
  return JSON.stringify(records, null, 2);
}`,
        [
          test("createRecords starts empty", "createRecords().length", 0),
          test("addStudent returns the new length", "(() => { const r = createRecords(); return addStudent(r, { name: 'Ada', score: 92 }); })()", 1),
          test("addStudent rejects a missing name", "(() => { try { addStudent(createRecords(), { score: 50 }); return false; } catch (e) { return true; } })()", true),
          test("addStudent rejects a score above 100", "(() => { try { addStudent(createRecords(), { name: 'X', score: 101 }); return false; } catch (e) { return true; } })()", true),
          test("addStudent rejects a non-numeric score", "(() => { try { addStudent(createRecords(), { name: 'X', score: '90' }); return false; } catch (e) { return true; } })()", true),
          test("findStudent is case-insensitive", "(() => { const r = [{ name: 'Ada', score: 92 }]; return findStudent(r, 'ADA').score; })()", 92),
          test("findStudent returns undefined when missing", "findStudent([{ name: 'Ada', score: 1 }], 'Bob') === undefined", true),
          test("summarise counts and averages", "(() => { const r = [{ name: 'A', score: 90 }, { name: 'B', score: 61 }, { name: 'C', score: 50 }]; return summarise(r); })()", { count: 3, average: 67, passed: 2 }),
          test("summarise handles an empty list", "summarise([])", { count: 0, average: 0, passed: 0 }),
          test("exportJSON pretty-prints", "exportJSON([{ name: 'Ada', score: 92 }])", '[\n  {\n    "name": "Ada",\n    "score": 92\n  }\n]'),
        ],
        [
          "Validate with typeof checks before touching the array.",
          "Use records.find with toLowerCase on both sides.",
          "Round the average with Math.round(total / count * 10) / 10.",
          "JSON.stringify(records, null, 2) produces two-space indentation.",
        ],
        "The structure of this program (create, add, find, summarise, export) is exactly the structure of the REST API you will build in Module 7. Getting the data layer right here makes the later modules much easier.",
        60
      ),
      notes: "Run the first test live, then deliberately break a function to show how test feedback guides debugging.",
      minutes: 45,
      quest: {
        title: "The Record Keeper",
        briefing: [
          "The academy archive has lost every student record. The forest's record keeper needs a program that can store, find, summarise and export them.",
          "This is the biggest job in the forest. Take it one function at a time and let the tests guide you.",
        ],
        success: "Every record is back in the archive, and the export is clean JSON. You are ready to leave the forest.",
        failHint: "Check the validation rules first: name must be a non-empty string and score a number from 0 to 100.",
      },
    }
  ),
  assessment: {
    title: "JavaScript Fundamentals Assessment",
    passScore: 70,
    questions: [
      mcq(
        "Which keyword should you use for a value that must never be reassigned?",
        ["var", "let", "const", "static"],
        2,
        "const prevents reassignment and is the default choice in modern JavaScript.",
        "It is the strictest of the three declaration keywords."
      ),
      predict(
        "What is printed?",
        `const items = [1, 2, 3];
const copy = items.slice();
copy.push(4);
console.log(items.length, copy.length);`,
        ["3 4", "4 4", "3 3", "4 3"],
        0,
        "slice() creates a new array, so items stays at length 3 while copy grows to 4.",
        "Does slice mutate the original array?"
      ),
      debug(
        "Which line contains the bug?",
        `function isPassing(score) {
  if (score = 60) {
    return true;
  }
  return false;
}`,
        ["function isPassing(score) {", "if (score = 60) {", "return true;", "return false;"],
        1,
        "A single = assigns 60 to score instead of comparing. Use === to compare.",
        "Look for an assignment where a comparison is intended."
      ),
      predict(
        "What does this expression evaluate to?",
        `console.log(typeof null, 0 ?? 7, "5" + 2);`,
        ["\"object\" 0 \"52\"", "\"null\" 7 \"7\"", "\"object\" 7 7", "\"undefined\" 0 52"],
        0,
        "typeof null is \"object\" (the historical quirk), ?? keeps 0, and + with a string concatenates.",
        "Check each part separately."
      ),
      order(
        "Arrange the lines to build a function that returns the total of an array of numbers.",
        [
          "function total(numbers) {",
          "  let sum = 0;",
          "  for (const n of numbers) {",
          "    sum += n;",
          "  }",
          "  return sum;",
          "}",
        ],
        [0, 1, 2, 3, 4, 5, 6],
        "Declare the function, initialise the accumulator, loop over the values, add each one, then return the total.",
        "Start with the function signature and end with the closing brace."
      ),
      complete(
        "Fill in the missing keyword so the function returns an object literal.",
        "const make = (name) => ____ ({ name });",
        "return",
        "An arrow function with a block body needs an explicit return. The parentheses around the object keep it an expression.",
        "The body uses curly braces, so what keyword sends the value back?",
        ["return"]
      ),
      mcq(
        "Which method returns a new array containing only the items that pass a test?",
        ["map", "filter", "forEach", "reduce"],
        1,
        "filter keeps the items for which the callback returns a truthy value.",
        "Its name describes selecting a subset."
      ),
      tf(
        "A variable declared with let inside an if block can be used after the block ends.",
        false,
        "let and const are block scoped, so the variable does not exist outside the block. var would leak.",
        "Which keywords have block scope?"
      ),
      predict(
        "What is printed?",
        `const user = { name: "Ada", city: "London" };
const { name, country = "UK" } = user;
console.log(name, country);`,
        ["Ada UK", "Ada undefined", "undefined UK", "An error"],
        0,
        "name comes from the object and country uses its default because the property is missing.",
        "Defaults apply when the property is absent."
      ),
      short(
        "In one or two words: what kind of function remembers variables from the scope in which it was created, even after that scope has finished?",
        ["closure"],
        "A closure is a function together with the variables it captured from its lexical scope.",
        "The word describes a function that 'closes over' its surroundings."
      ),
      mcq(
        "What happens when JSON.parse receives text with single quotes around keys?",
        ["It parses normally", "It throws a SyntaxError", "It returns null", "It converts the quotes"],
        1,
        "JSON requires double quotes, so single-quoted keys make the text invalid and JSON.parse throws.",
        "JSON is stricter than JavaScript object literals."
      ),
    ],
  },
};
