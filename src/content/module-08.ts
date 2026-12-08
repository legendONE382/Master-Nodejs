import { ex, mcq, order, predict, test, tf, topic, type ModuleSpec } from "./author.ts";

export const module08: ModuleSpec = {
  slug: "databases-and-postgresql",
  title: "Databases and PostgreSQL",
  description:
    "Store data properly: relational concepts, SQL, tables, keys, constraints, CRUD, joins, indexes, transactions, normalisation, PostgreSQL setup, connecting from Node.js, pooling, parameterised queries, migrations and an ORM.",
  order: 8,
  region: {
    slug: "database-vault",
    name: "Database Vault",
    tagline: "Every fact, stored once and stored right.",
    theme: { ground: "#3f5a4a", groundAlt: "#364e40", path: "#c9d6c0", accent: "#9be564", water: "#2f6f8f", prop: "servers" },
    mentor: { name: "Archivist Sel", role: "Keeper of Records", color: "#4f7a5b" },
    world: { x: 0.62, y: 0.76 },
  },
  topics: [
    topic("database-fundamentals", "Database fundamentals", "Why applications store data in a database rather than in files.", {
      objectives: ["Explain what a database management system does", "List the guarantees a database provides", "Describe a table, row and column"],
      text: [
        "A **database** is an organised collection of data, and a **database management system (DBMS)** such as PostgreSQL is the software that stores, queries and protects it. Compared with files, a DBMS gives you structured schemas, fast queries, concurrent access, transactions, constraints and backups.",
        "Data is organised into **tables** of **rows** (records) and **columns** (fields). Each column has a data type and each table has rules that keep the data valid. Queries are written in SQL, which the DBMS optimises and executes.",
      ],
      code: { language: "sql", code: `-- A table is a set of rows with the same columns
SELECT name, city FROM students ORDER BY name;`, explanation: ["SELECT chooses the columns to return.", "FROM names the table.", "ORDER BY sorts the result."] },
      mistake: { title: "Storing application data in JSON files", body: "Files have no concurrency control, no constraints and no query language. Use a database for anything that must stay correct." },
      checks: [mcq("What does a DBMS provide that plain files do not?", ["Syntax highlighting", "Transactions, constraints, concurrent access and a query language", "Version control", "Faster disk writes"], 1, "A DBMS provides structured schemas, safe concurrent access, transactions and querying.", "The guarantees."), tf("A table is made of rows and columns.", true, "Rows are records and columns are fields with a defined type.", "The basic structure.")],
    }),
    topic("relational-vs-non-relational", "Relational vs non-relational databases", "Choose between tables with relationships and flexible documents.", {
      objectives: ["Describe relational databases", "Describe document and key-value stores", "Choose the right tool for a problem"],
      text: [
        "**Relational** databases (PostgreSQL, MySQL, SQLite) store data in tables with fixed columns and connect tables with keys. They enforce a schema, support joins and transactions, and are the right default for most business applications. **Non-relational** databases include document stores (MongoDB), key-value stores (Redis) and graph databases; they offer flexible schemas and horizontal scaling for specific workloads.",
        "Choose a relational database when data is structured, relationships matter and correctness is important. Add a key-value store such as Redis for caching or sessions, and consider a document store only when the shape of each record genuinely varies.",
      ],
      diagram: { kind: "compare", title: "Two families", nodes: [{ label: "Relational", note: "tables, keys, joins, transactions, schema", tone: "good" }, { label: "Non-relational", note: "documents, key-value, graph, flexible schema", tone: "neutral" }] },
      code: { language: "sql", code: `-- Relational: a student and their enrolments are separate tables
SELECT s.name, c.title
FROM students s
JOIN enrollments e ON e.student_id = s.id
JOIN courses c ON c.id = e.course_id
WHERE s.city = 'Lagos';`, explanation: ["Three tables are joined through their keys.", "The result combines data from all of them.", "Relationships are modelled, not duplicated."] },
      mistake: { title: "Choosing a database because it is popular", body: "Choose by data shape, consistency needs and query patterns. Relational is the safe default." },
      checks: [mcq("When is a relational database the right default?", ["When records have a fixed, related structure and correctness matters", "When every record has a different shape", "When you only need a cache", "When you have no schema"], 0, "Relational databases excel at structured, related data with strong consistency.", "Structure and relationships."), tf("Redis is a key-value store often used for caching and sessions.", true, "Redis stores values by key in memory and is commonly used for caches, sessions and queues.", "A common use of Redis.")],
    }),
    topic("sql", "SQL", "The language you use to define, query and change data.", {
      objectives: ["Name the main SQL statement types", "Write a basic SELECT", "Read SQL in logical order"],
      text: [
        "**SQL** (Structured Query Language) is the standard language for relational databases. It has several families: **DQL** (`SELECT`), **DML** (`INSERT`, `UPDATE`, `DELETE`), **DDL** (`CREATE`, `ALTER`, `DROP`) and **DCL** (`GRANT`, `REVOKE`). Statements end with a semicolon.",
        "Read a SELECT in logical order: `FROM` chooses the tables, `JOIN` combines them, `WHERE` filters rows, `GROUP BY` forms groups, `HAVING` filters groups, `SELECT` chooses columns, `ORDER BY` sorts and `LIMIT` trims the result. Writing in that order also keeps queries readable.",
      ],
      code: { language: "sql", code: `SELECT city, count(*) AS students
FROM students
WHERE enrolled_on >= '2025-02-01'
GROUP BY city
HAVING count(*) > 1
ORDER BY students DESC
LIMIT 5;`, explanation: ["FROM and WHERE prepare the rows.", "GROUP BY forms one group per city.", "HAVING filters groups; ORDER BY and LIMIT shape the result."] },
      mistake: { title: "Using WHERE to filter groups", body: "WHERE filters rows before grouping; HAVING filters groups after aggregation. count(*) > 1 belongs in HAVING." },
      checks: [mcq("Which clause filters groups after aggregation?", ["WHERE", "HAVING", "ORDER BY", "LIMIT"], 1, "HAVING filters grouped results; WHERE filters individual rows.", "It works on groups."), mcq("Which statement family creates and alters tables?", ["DML", "DDL", "DQL", "DCL"], 1, "Data Definition Language covers CREATE, ALTER and DROP.", "Definition.")],
    }),
    topic("tables-rows-columns", "Tables, rows and columns", "Design a table: choose columns, types and names.", {
      objectives: ["Create a table with CREATE TABLE", "Choose sensible column names", "Understand null"],
      text: [
        "A table is defined with `CREATE TABLE`, listing each column with a type and optional constraints. Good column names are descriptive and consistent: `snake_case`, singular table names (`students`) and plural or singular consistently. Avoid reserved words such as `order` and `user` as column names.",
        "`NULL` means 'no value' and is different from an empty string or zero. A column is nullable unless you declare `NOT NULL`. Decide deliberately which columns may be null; fewer nullable columns mean fewer surprises in application code.",
      ],
      code: { language: "sql", code: `CREATE TABLE students (
  id integer PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  city text NOT NULL,
  enrolled_on date NOT NULL
);`, explanation: ["Each column has a type and constraints.", "NOT NULL rejects missing values.", "UNIQUE prevents duplicate emails."] },
      mistake: { title: "Storing several values in one column", body: "A comma-separated list of course ids cannot be validated, indexed or joined. Use a separate table." },
      checks: [mcq("What does NULL mean?", ["Zero", "An empty string", "No value", "False"], 2, "NULL represents the absence of a value.", "Absence, not emptiness."), mcq("Which constraint rejects missing values?", ["UNIQUE", "NOT NULL", "PRIMARY KEY", "CHECK"], 1, "NOT NULL requires a value in every row.", "It forbids null.")],
    }),
    topic("primary-and-foreign-keys", "Primary and foreign keys", "Identify rows uniquely and connect tables correctly.", {
      objectives: ["Define a primary key", "Define a foreign key", "Understand referential integrity"],
      text: [
        "A **primary key** uniquely identifies each row; it is unique and not null. A **foreign key** is a column that references the primary key of another table, which is how relationships are modelled. `REFERENCES` with `ON DELETE CASCADE` (or `RESTRICT`/`SET NULL`) defines what happens when the referenced row is deleted.",
        "Foreign keys give you **referential integrity**: the database refuses to store an enrolment for a student who does not exist. Always declare them; without them you can end up with orphan rows that no query can clean up reliably.",
      ],
      diagram: { kind: "flow", title: "A relationship", nodes: [{ label: "students.id", note: "primary key", tone: "accent" }, { label: "enrollments.student_id", note: "foreign key", tone: "warn" }, { label: "courses.id", note: "primary key" }] },
      code: { language: "sql", code: `CREATE TABLE enrollments (
  id integer PRIMARY KEY,
  student_id integer NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  course_id integer NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  score integer NOT NULL,
  UNIQUE (student_id, course_id)
);`, explanation: ["Two foreign keys connect enrolments to students and courses.", "ON DELETE CASCADE removes enrolments when a student is deleted.", "The composite UNIQUE prevents a student enrolling twice in one course."] },
      mistake: { title: "Omitting foreign key constraints", body: "Without them the database cannot stop invalid references. Declare them and let the database enforce integrity." },
      checks: [mcq("What does a foreign key do?", ["Speeds up queries", "Ensures the referenced row exists", "Encrypts data", "Sorts rows"], 1, "A foreign key enforces referential integrity between tables.", "Referential integrity."), mcq("What does ON DELETE CASCADE do?", ["Blocks the delete", "Deletes the referencing rows as well", "Sets the key to null", "Renames the row"], 1, "CASCADE deletes dependent rows when the parent row is deleted.", "It cascades the delete.")],
    }),
    topic("data-types", "Data types", "Choose types that keep data correct and queries fast.", {
      objectives: ["Use the common PostgreSQL types", "Choose between integer and numeric", "Store dates and JSON appropriately"],
      text: [
        "Common PostgreSQL types: `integer` and `bigint` for whole numbers, `numeric(precision, scale)` for exact decimals such as money, `real`/`double precision` for approximate floats, `text` and `varchar(n)` for strings, `boolean`, `date`, `timestamp`, `timestamptz` (with time zone), `uuid`, `jsonb` for structured JSON and `bytea` for binary data.",
        "Use `numeric` for money, never floating point: `0.1 + 0.2` is not exactly `0.3` in binary floating point. Prefer `text` over `varchar` unless a length limit is a real business rule, and use `timestamptz` for moments in time.",
      ],
      code: { language: "sql", code: `CREATE TABLE payments (
  id bigserial PRIMARY KEY,
  amount numeric(10, 2) NOT NULL,
  paid_at timestamptz NOT NULL DEFAULT now(),
  reference uuid NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb
);`, explanation: ["numeric(10,2) stores exact money values.", "timestamptz stores a moment with its time zone.", "jsonb stores structured data that can be indexed."] },
      mistake: { title: "Storing money as float", body: "Floating point cannot represent many decimal values exactly. Use numeric." },
      checks: [mcq("Which type should store money?", ["real", "double precision", "numeric", "text"], 2, "numeric stores exact decimal values, which avoids rounding errors.", "Exact decimals."), tf("timestamptz stores a timestamp with a time zone.", true, "timestamptz normalises to UTC and preserves the instant in time.", "It keeps the instant.")],
    }),
    topic("constraints", "Constraints", "Let the database enforce your rules.", {
      objectives: ["Use NOT NULL, UNIQUE and CHECK", "Use DEFAULT", "Know when to validate in the application instead"],
      text: [
        "Constraints are rules the database enforces on every write: `NOT NULL`, `UNIQUE`, `PRIMARY KEY`, `FOREIGN KEY`, `CHECK (expression)` and `DEFAULT value`. They are the last line of defence: even a buggy script cannot insert a negative score if a CHECK constraint forbids it.",
        "Validate in the application for good error messages, and in the database for guaranteed correctness. Keep constraints close to the data: a rule that must always hold belongs in the schema.",
      ],
      code: { language: "sql", code: `ALTER TABLE enrollments
  ADD CONSTRAINT score_range CHECK (score BETWEEN 0 AND 100);

ALTER TABLE students
  ADD CONSTRAINT email_format CHECK (position('@' in email) > 1);`, explanation: ["CHECK rejects rows that do not satisfy the expression.", "Constraints can be added later with ALTER TABLE.", "The database enforces them for every writer."] },
      mistake: { title: "Relying only on application validation", body: "A migration script, an admin tool or a bug can bypass it. Duplicate the critical rules as constraints." },
      checks: [mcq("Which constraint ensures a value is between 0 and 100?", ["UNIQUE", "CHECK", "DEFAULT", "NOT NULL"], 1, "CHECK validates an expression for every row.", "It checks a condition."), tf("Constraints apply only to rows inserted through the application.", false, "They apply to every write, including scripts and migrations.", "The database enforces them for all writers.")],
    }),
    topic("crud", "CRUD", "The four operations every application performs on data.", {
      objectives: ["Map CRUD to SQL statements", "Map CRUD to HTTP methods", "Handle conflicts and missing rows"],
      text: [
        "**CRUD** stands for Create, Read, Update and Delete. In SQL they map to `INSERT`, `SELECT`, `UPDATE` and `DELETE`; in HTTP they map to POST, GET, PUT/PATCH and DELETE. Almost every feature in an application is a combination of these four.",
        "Each operation has edge cases: creating a duplicate returns a conflict (409), reading a missing row returns 404, updating or deleting a missing row affects zero rows and should return 404. Check the number of affected rows.",
      ],
      code: { language: "sql", code: `-- Create
INSERT INTO students (id, name, email, city, enrolled_on)
VALUES (9, 'Ivy', 'ivy@example.edu', 'Lagos', '2025-05-01');

-- Read
SELECT * FROM students WHERE id = 9;

-- Update
UPDATE students SET city = 'Abuja' WHERE id = 9;

-- Delete
DELETE FROM students WHERE id = 9;`, explanation: ["Each statement performs one CRUD operation.", "WHERE limits the affected rows.", "Without a WHERE clause an UPDATE or DELETE affects every row."] },
      mistake: { title: "Forgetting WHERE in UPDATE or DELETE", body: "It changes or deletes every row in the table. Always include a WHERE clause and check the affected row count." },
      checks: [mcq("Which SQL statement corresponds to Read?", ["INSERT", "SELECT", "UPDATE", "DELETE"], 1, "SELECT queries data.", "It selects rows."), tf("An UPDATE without WHERE affects every row.", true, "The WHERE clause limits which rows change; without it all rows are updated.", "Dangerous omission.")],
    }),
    topic("select-insert-update-delete", "SELECT, INSERT, UPDATE and DELETE", "Write the four statements confidently, including RETURNING.", {
      objectives: ["Write SELECT with expressions and aliases", "Insert rows and get ids back", "Update and delete with RETURNING"],
      text: [
        "`SELECT` chooses columns, can compute expressions and rename them with `AS`. `INSERT ... VALUES` adds rows; adding `RETURNING` gives back the generated id and defaults, which saves a second query. `UPDATE ... SET ... WHERE` changes rows and `DELETE ... FROM ... WHERE` removes them; both accept `RETURNING`.",
        "Use `ON CONFLICT DO NOTHING` or `DO UPDATE` (upsert) to handle duplicates gracefully, and always use parameter placeholders for values that come from users.",
      ],
      code: { language: "sql", code: `SELECT name, score, score >= 60 AS passed
FROM enrollments JOIN students ON students.id = enrollments.student_id
WHERE score >= 60
ORDER BY score DESC;

INSERT INTO courses (id, title, credits)
VALUES (5, 'Testing', 2)
ON CONFLICT (id) DO NOTHING
RETURNING id, title;`, explanation: ["The first query computes a boolean column and sorts by score.", "ON CONFLICT DO NOTHING makes the insert safe to repeat.", "RETURNING returns the inserted row."] },
      mistake: { title: "Running a second query to get the new id", body: "RETURNING gives you the generated values in the same statement." },
      checks: [mcq("What does RETURNING do?", ["Sorts the result", "Returns the rows affected by an INSERT, UPDATE or DELETE", "Limits the rows", "Joins tables"], 1, "RETURNING returns the affected rows, including generated ids.", "It returns affected rows."), mcq("Which clause handles a duplicate key gracefully?", ["ON DUPLICATE", "ON CONFLICT", "IF NOT EXISTS", "IGNORE"], 1, "PostgreSQL uses ON CONFLICT DO NOTHING or DO UPDATE.", "PostgreSQL syntax.")],
    }),
    topic("where-order-by-group-by", "WHERE, ORDER BY and GROUP BY", "Filter, sort and summarise rows.", {
      objectives: ["Filter with WHERE and operators", "Sort with ORDER BY", "Aggregate with GROUP BY"],
      text: [
        "`WHERE` filters rows using comparisons (`=`, `<>`, `<`, `>`), `AND`/`OR`/`NOT`, `IN`, `BETWEEN`, `LIKE`/`ILIKE` for patterns and `IS NULL`. `ORDER BY` sorts by one or more columns, ascending by default; `DESC` reverses it. `GROUP BY` collapses rows into groups so aggregate functions such as `count`, `sum`, `avg`, `min` and `max` can summarise them.",
        "Every non-aggregated column in the SELECT list must appear in GROUP BY. NULL values sort last by default and are ignored by most aggregates, which is why `count(*)` and `count(column)` can differ.",
      ],
      code: { language: "sql", code: `SELECT c.title, count(*) AS enrolments, round(avg(e.score), 1) AS average
FROM courses c
JOIN enrollments e ON e.course_id = c.id
WHERE e.score IS NOT NULL
GROUP BY c.title
HAVING count(*) >= 3
ORDER BY average DESC;`, explanation: ["WHERE removes rows before grouping.", "GROUP BY c.title forms one row per course.", "HAVING keeps only courses with at least three enrolments.", "ORDER BY sorts by the alias."] },
      mistake: { title: "Selecting a column that is not grouped", body: "PostgreSQL rejects the query: every selected non-aggregate column must be in GROUP BY." },
      checks: [mcq("Which operator matches a pattern?", ["=", "LIKE", "IN", "BETWEEN"], 1, "LIKE (and ILIKE for case-insensitive) matches text patterns with % and _.", "Pattern matching."), predict("How many rows does this return?", `SELECT city FROM students GROUP BY city;`, ["8", "The number of distinct cities", "1", "0"], 1, "GROUP BY returns one row per distinct city.", "One row per group.")],
    }),
    topic("sql-joins", "SQL joins", "Combine rows from two or more tables.", {
      objectives: ["Write INNER JOIN and LEFT JOIN", "Choose the right join type", "Avoid accidental row multiplication"],
      text: [
        "A **join** combines rows from two tables based on a condition. `INNER JOIN` returns only rows that match in both tables. `LEFT JOIN` returns every row from the left table and matching rows from the right, filling missing values with NULL. `RIGHT JOIN` is the mirror, and `FULL JOIN` keeps everything from both.",
        "Join on keys, and always qualify columns with table aliases when more than one table is involved. A join multiplies rows: a student with three enrolments appears three times, which is correct for detail rows but wrong if you then count students instead of enrolments.",
      ],
      diagram: { kind: "compare", title: "Join types", nodes: [{ label: "INNER JOIN", note: "only matching rows", tone: "good" }, { label: "LEFT JOIN", note: "all left rows, NULL when no match", tone: "neutral" }] },
      code: { language: "sql", code: `-- Students with their courses (only enrolled students)
SELECT s.name, c.title
FROM students s
INNER JOIN enrollments e ON e.student_id = s.id
INNER JOIN courses c ON c.id = e.course_id;

-- Every student, including those with no enrolments
SELECT s.name, count(e.id) AS enrolments
FROM students s
LEFT JOIN enrollments e ON e.student_id = s.id
GROUP BY s.name
ORDER BY enrolments;`, explanation: ["The inner join drops students without enrolments.", "The left join keeps every student.", "count(e.id) counts matching enrolments and gives 0 for none."] },
      mistake: { title: "Counting rows after a join", body: "count(*) after joining counts joined rows. Use count(distinct s.id) or count(e.id) to count what you mean." },
      checks: [mcq("Which join keeps every row from the left table?", ["INNER JOIN", "LEFT JOIN", "CROSS JOIN", "SELF JOIN"], 1, "LEFT JOIN keeps all left rows and fills missing right columns with NULL.", "It keeps the left side."), mcq("Why use count(e.id) instead of count(*) with a LEFT JOIN?", ["It is faster", "It counts only matching rows, giving 0 for no match", "It counts students", "It removes duplicates"], 1, "count(column) ignores NULLs, so rows with no match count as 0.", "NULLs are ignored.")],
    }),
    topic("relationships", "Relationships", "Model one-to-one, one-to-many and many-to-many relationships.", {
      objectives: ["Identify relationship types", "Model many-to-many with a join table", "Choose where foreign keys go"],
      text: [
        "The three relationship types are **one-to-one** (a user and a profile), **one-to-many** (a class and its students) and **many-to-many** (students and courses). One-to-many is modelled by putting the foreign key on the 'many' side. Many-to-many needs a **join table** with foreign keys to both sides and, usually, a composite unique constraint.",
        "A join table often carries extra data about the relationship: `enrollments` holds the score for a student's course. That is a strong sign the join table is a real entity in its own right.",
      ],
      diagram: { kind: "flow", title: "Many-to-many", nodes: [{ label: "students", tone: "accent" }, { label: "enrollments", note: "join table with score", tone: "good" }, { label: "courses" }] },
      code: { language: "sql", code: `-- One-to-many: classes -> students (foreign key on students)
-- Many-to-many: students <-> courses through enrollments
SELECT s.name, c.title, e.score
FROM enrollments e
JOIN students s ON s.id = e.student_id
JOIN courses c ON c.id = e.course_id
WHERE e.score >= 90;`, explanation: ["The join table connects two entities.", "It also stores the score, an attribute of the relationship.", "Three joins produce the readable result."] },
      mistake: { title: "Storing a many-to-many relationship as an array column", body: "An array of course ids cannot be constrained or joined. Use a join table." },
      checks: [mcq("How is a many-to-many relationship modelled?", ["An array column", "A join table with foreign keys to both sides", "Two primary keys", "A view"], 1, "A join table holds one row per pair, optionally with extra attributes.", "The standard solution."), tf("A join table can carry attributes of the relationship.", true, "The enrolment score belongs to the pair, not to either entity alone.", "Score belongs to the relationship.")],
    }),
    topic("indexes", "Indexes", "Make queries fast, and understand what they cost.", {
      objectives: ["Explain what an index is", "Create an index", "Know when indexes hurt"],
      text: [
        "An **index** is a data structure (usually a B-tree) that lets the database find rows without scanning the whole table. Index the columns you filter, join and sort on: primary keys are indexed automatically, and foreign keys should be indexed explicitly. A composite index on `(student_id, course_id)` helps queries that filter by student, or by student and course together.",
        "Indexes are not free: every insert, update and delete must maintain them, and they take disk space. Add indexes for slow, frequent queries and measure with `EXPLAIN ANALYZE`; do not index every column.",
      ],
      code: { language: "sql", code: `CREATE INDEX enrollments_student_idx ON enrollments (student_id);
CREATE INDEX students_city_idx ON students (city);

EXPLAIN ANALYZE
SELECT * FROM students WHERE city = 'Lagos';`, explanation: ["The first index speeds up joins and lookups by student.", "The second speeds up filtering by city.", "EXPLAIN ANALYZE shows whether the index is used and how long the query takes."] },
      mistake: { title: "Adding indexes without measuring", body: "Unused indexes slow writes for nothing. Use EXPLAIN ANALYZE to confirm a query benefits." },
      checks: [mcq("What is the cost of an index?", ["It can become stale", "Every write must update it, and it uses disk space", "It prevents joins", "It limits the table size"], 1, "Indexes speed reads but add work to every write and take storage.", "Writes pay the cost."), mcq("Which tool shows how PostgreSQL executes a query?", ["SHOW PLAN", "EXPLAIN ANALYZE", "DESCRIBE", "PROFILE"], 1, "EXPLAIN ANALYZE shows the plan and actual timings.", "It explains the plan.")],
    }),
    topic("transactions", "Transactions", "Make several changes succeed or fail together.", {
      objectives: ["Explain ACID", "Use BEGIN, COMMIT and ROLLBACK", "Handle conflicts with savepoints"],
      text: [
        "A **transaction** groups several statements so they succeed or fail as one unit. It has four properties (**ACID**): **Atomicity** (all or nothing), **Consistency** (constraints hold), **Isolation** (concurrent transactions do not see each other's unfinished work) and **Durability** (committed changes survive a crash).",
        "In PostgreSQL, wrap statements in `BEGIN ... COMMIT`, and `ROLLBACK` on error. A common pattern is to transfer a seat from one class to another: both updates must happen together. Use `SAVEPOINT` to roll back part of a transaction without losing the rest.",
      ],
      diagram: { kind: "flow", title: "A transaction", nodes: [{ label: "BEGIN", tone: "accent" }, { label: "UPDATE A" }, { label: "UPDATE B" }, { label: "COMMIT", note: "or ROLLBACK on error", tone: "good" }] },
      code: { language: "sql", code: `BEGIN;
UPDATE courses SET credits = credits - 1 WHERE id = 1;
UPDATE courses SET credits = credits + 1 WHERE id = 2;
COMMIT;

-- On any error the application issues:
-- ROLLBACK;`, explanation: ["BEGIN starts the transaction.", "Both updates are part of the same unit of work.", "COMMIT makes them permanent; ROLLBACK undoes everything since BEGIN."] },
      mistake: { title: "Running dependent writes outside a transaction", body: "If the second write fails, the first stays applied and the data is inconsistent. Wrap related writes in one transaction." },
      checks: [mcq("What does the A in ACID stand for?", ["Availability", "Atomicity", "Accuracy", "Asynchronous"], 1, "Atomicity means all changes in a transaction happen or none do.", "All or nothing."), tf("ROLLBACK undoes changes made since BEGIN.", true, "A rollback restores the state at the start of the transaction.", "It undoes the transaction.")],
    }),
    topic("normalisation", "Normalisation", "Organise tables so each fact is stored once.", {
      objectives: ["Explain the normal forms", "Remove repeating groups", "Avoid update anomalies"],
      text: [
        "**Normalisation** is the process of organising tables to reduce duplication. **First normal form (1NF)** requires atomic values and no repeating groups. **Second normal form (2NF)** requires every non-key column to depend on the whole key. **Third normal form (3NF)** requires non-key columns to depend only on the key, not on each other.",
        "The practical test: if a fact is stored in several rows, updating it in one place and not another creates an inconsistency. Splitting `students` and `cities` into separate tables stores each city name once. Denormalise deliberately, for performance, when you have measured a need.",
      ],
      code: { language: "sql", code: `-- Not normalised: the city name repeats and can drift
-- students(id, name, city_name, city_country)

-- Normalised: each fact is stored once
-- students(id, name, city_id)
-- cities(id, name, country)`, explanation: ["The first design repeats the city name in every student row.", "A typo in one row creates two spellings of the same city.", "The normalised design stores the city once and references it."] },
      mistake: { title: "Normalising everything blindly", body: "For reporting queries, some duplication is acceptable. Normalise for correctness first, denormalise for measured speed." },
      checks: [mcq("What problem does normalisation prevent?", ["Slow queries", "Duplicated facts that can become inconsistent", "Long table names", "Too many indexes"], 1, "Storing each fact once prevents update, insert and delete anomalies.", "Duplication causes anomalies."), tf("First normal form requires atomic values and no repeating groups.", true, "1NF forbids lists inside a column and repeating column groups.", "No arrays of values.")],
    }),
    topic("installing-postgresql", "Installing PostgreSQL", "Install and connect to a local PostgreSQL server.", {
      objectives: ["Install PostgreSQL", "Connect with psql", "Understand roles and databases"],
      text: [
        "Install PostgreSQL from postgresql.org, your package manager or a Docker image (`docker run -e POSTGRES_PASSWORD=secret -p 5432:5432 postgres`). The installer creates a superuser role (usually `postgres`) and a database. Connect with `psql -h localhost -U postgres -d app_db` and enter the password.",
        "PostgreSQL has **roles** (users) and **databases**. Each connection is to one database as one role, and permissions are granted per schema, table and sequence. For application work, create a role with only the privileges it needs rather than using the superuser.",
      ],
      code: { language: "bash", code: `$ psql -h localhost -U postgres -d app_db
app_db=# SELECT version();
app_db=# \\dt        -- list tables
app_db=# \\q         -- quit`, explanation: ["psql is the interactive client.", "\\dt lists tables in the current database.", "Backslash commands are psql shortcuts."], runnable: false },
      mistake: { title: "Connecting applications as the superuser", body: "A superuser can drop anything. Create a dedicated role with limited privileges for the application." },
      checks: [mcq("Which command-line tool connects to PostgreSQL?", ["mysql", "psql", "pgcli only", "mongo"], 1, "psql is the PostgreSQL interactive terminal.", "The psql client."), tf("An application should connect as a superuser for convenience.", false, "Use a dedicated role with only the privileges the application needs.", "Least privilege.")],
    }),
    topic("creating-databases", "Creating databases", "Create databases, roles and grant privileges.", {
      objectives: ["Create a database and a role", "Grant privileges", "Use schemas"],
      text: [
        "Create a database with `CREATE DATABASE app_db` and a role with `CREATE ROLE app_user LOGIN PASSWORD '...'`. Grant `CONNECT` on the database, `USAGE` on the schema and `SELECT, INSERT, UPDATE, DELETE` on the tables. `GRANT ALL` is convenient but broader than an application usually needs.",
        "A **schema** is a namespace inside a database. The default schema is `public`. Separate schemas are useful for isolating test data or a sandbox from the application tables.",
      ],
      code: { language: "sql", code: `CREATE DATABASE app_db;
CREATE ROLE app_user LOGIN PASSWORD 'change-me';
GRANT CONNECT ON DATABASE app_db TO app_user;

\\c app_db
GRANT USAGE ON SCHEMA public TO app_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_user;`, explanation: ["The database and the role are separate objects.", "CONNECT lets the role open the database.", "Table privileges are granted after connecting to the database."] },
      mistake: { title: "Using the superuser password in the application", body: "Create an application role with limited privileges and store its password in an environment variable." },
      checks: [mcq("Which statement creates a role that can log in?", ["CREATE USER", "CREATE ROLE ... LOGIN", "GRANT LOGIN", "CREATE LOGIN"], 1, "CREATE ROLE name LOGIN PASSWORD '...' creates a role that can connect.", "LOGIN enables connections."), tf("A schema is a namespace inside a database.", true, "Schemas group tables and other objects; public is the default.", "Namespaces.")],
    }),
    topic("connecting-nodejs-to-postgresql", "Connecting Node.js to PostgreSQL", "Use the pg driver to query a database from Node.js.", {
      objectives: ["Install and configure pg", "Run a query and read rows", "Handle connection errors"],
      text: [
        "The `pg` package (node-postgres) is the standard driver. Install it with `npm install pg`, create a `Pool` or `Client` with a connection string from an environment variable, and run queries with `client.query(text, values)`. The result has `rows`, `rowCount` and `fields`.",
        "Never build SQL by concatenating values. Pass an array of parameters: `client.query('SELECT * FROM students WHERE id = $1', [id])`. The driver sends them separately, so the database treats them as data and never as code.",
      ],
      code: { code: `const { Pool } = require("pg");

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function findStudent(id) {
  const { rows } = await pool.query("SELECT id, name, score FROM students WHERE id = $1", [id]);
  return rows[0] ?? null;
}

findStudent(1)
  .then((student) => console.log(student))
  .catch((error) => console.error("Query failed:", error.message));`, explanation: ["The Pool manages connections and is shared across the app.", "$1 is a parameter placeholder filled from the array.", "The first row is returned, or null when nothing matched."], runnable: false },
      mistake: { title: "Creating a new Client for every request", body: "Opening a connection per request is slow and exhausts the server's connection limit. Use a pool." },
      checks: [mcq("What does client.query return?", ["The rows directly", "A result object with rows, rowCount and fields", "A string", "A connection"], 1, "The result object contains rows and metadata.", "It has a rows property."), mcq("How are values passed safely to a query?", ["String concatenation", "As a parameter array using $1, $2 placeholders", "Through the URL", "In a header"], 1, "Parameter placeholders keep values separate from the SQL text.", "Parameters, not concatenation.")],
    }),
    topic("connection-pooling", "Connection pooling", "Reuse database connections instead of opening one per query.", {
      objectives: ["Explain what a pool does", "Configure pool size and timeouts", "Release clients correctly"],
      text: [
        "Opening a PostgreSQL connection costs time and the server allows only a limited number (often 100). A **pool** keeps a small set of connections open and lends them to queries, returning them afterwards. `pool.query()` handles acquire and release automatically; use `pool.connect()` only when you need a transaction, and always call `client.release()` in a `finally` block.",
        "A pool size of 10 to 20 is plenty for most applications, because queries are short and I/O-bound. Too many connections make the database slower, not faster. Configure `connectionTimeoutMillis` and `idleTimeoutMillis`, and close the pool on shutdown.",
      ],
      code: { code: `const { Pool } = require("pg");
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

async function transfer(fromId, toId, amount) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("UPDATE accounts SET balance = balance - $1 WHERE id = $2", [amount, fromId]);
    await client.query("UPDATE accounts SET balance = balance + $1 WHERE id = $2", [amount, toId]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}`, explanation: ["pool.connect() lends a dedicated client for the transaction.", "BEGIN, the updates and COMMIT form one unit of work.", "On error the transaction is rolled back.", "finally always releases the client back to the pool."], runnable: false },
      mistake: { title: "Forgetting client.release()", body: "The pool runs out of clients and every later query waits until the timeout." },
      checks: [mcq("Why use a connection pool?", ["To encrypt traffic", "To reuse connections and limit how many are open", "To validate SQL", "To run migrations"], 1, "A pool reuses a small number of connections, which is faster and protects the server.", "Reuse and limit."), tf("client.release() must be called after using pool.connect().", true, "Releasing returns the connection to the pool; forgetting it exhausts the pool.", "Always release.")],
    }),
    topic("parameterised-queries", "Parameterised queries", "Keep user input separate from SQL so it can never become code.", {
      objectives: ["Write parameterised queries", "Explain why they prevent injection", "Handle dynamic sorting safely"],
      text: [
        "A **parameterised query** (prepared statement) sends the SQL text and the values separately. The database parses the SQL once and treats the parameters purely as data. This is the single most important defence against SQL injection, and it also avoids quoting bugs with apostrophes.",
        "Parameters can only stand in for values, not for table names, column names or SQL keywords. When a sort column must be chosen dynamically, map the client's input to a fixed allow-list of column names.",
      ],
      code: { code: `// Safe: values are parameters
const { rows } = await pool.query(
  "SELECT * FROM students WHERE city = $1 AND score >= $2",
  [city, minimum]
);

// Safe dynamic sorting with an allow-list
const SORTABLE = { name: "name", score: "score", city: "city" };
const column = SORTABLE[req.query.sort] ?? "name";
const sorted = await pool.query(\`SELECT * FROM students ORDER BY \${column} LIMIT $1\`, [limit]);`, explanation: ["The first query uses $1 and $2 for values.", "The second maps user input to a known column name.", "An unknown sort key falls back to the default."], runnable: false },
      mistake: { title: "Interpolating values into SQL", body: "`WHERE name = '${name}'` is an injection vulnerability. Use parameters." },
      checks: [mcq("Why do parameterised queries prevent injection?", ["They encrypt the values", "The database treats parameters as data, never as SQL code", "They block special characters", "They validate the schema"], 1, "Values are sent separately from the SQL text, so they cannot change its meaning.", "Data stays data."), mcq("How do you safely sort by a user-chosen column?", ["Interpolate the column name", "Map the input to an allow-list of column names", "Use a parameter for the column", "Trust the client"], 1, "Identifiers cannot be parameters, so use an allow-list.", "Allow-list the identifiers.")],
    }),
    topic("sql-injection-prevention", "SQL injection prevention", "Understand the attack and the layered defences against it.", {
      objectives: ["Explain how SQL injection works", "Prevent it with parameters", "Apply defence in depth"],
      text: [
        "**SQL injection** happens when user input is concatenated into a query and interpreted as SQL. A login form that builds `WHERE email = '${email}' AND password = '${password}'` can be bypassed with a value such as `' OR '1'='1`. The same trick can read or delete data.",
        "The fix is parameterised queries everywhere. Defence in depth adds least-privilege database roles, input validation, an ORM or query builder that parameterises by default, and error handling that does not leak SQL details. Never rely on escaping alone.",
      ],
      code: { code: `// Vulnerable
const bad = \`SELECT * FROM students WHERE email = '\${email}'\`;

// Safe
const good = await pool.query("SELECT * FROM students WHERE email = $1", [email]);
console.log(typeof bad, typeof good);`, explanation: ["The template string embeds the value in the SQL text, so the database may execute it as code.", "The parameterised query keeps the value separate.", "The difference is one line and it removes the whole class of attack."], runnable: false },
      mistake: { title: "Trying to sanitise input instead of parameterising", body: "Blocklists miss cases. Parameterised queries solve the problem structurally." },
      checks: [mcq("What is the primary defence against SQL injection?", ["Input length limits", "Parameterised queries", "Hiding error messages", "HTTPS"], 1, "Parameters keep data separate from code, which removes the injection vector.", "Separate data from code."), tf("An application database role should have only the privileges it needs.", true, "Least privilege limits the damage if a query is ever compromised.", "Limit the blast radius.")],
    }),
    topic("migrations", "Migrations", "Version the schema so every environment ends up identical.", {
      objectives: ["Explain why migrations exist", "Write an up and down migration", "Run migrations in deployment"],
      text: [
        "A **migration** is a versioned, ordered change to the schema: create a table, add a column, add an index. Migrations are stored in version control and applied in order, so development, staging and production databases have the same structure. Tools such as Drizzle Kit, Prisma Migrate, Knex and node-pg-migrate generate and run them.",
        "Each migration should be small, reversible where possible, and safe to run while the old code is still running: add a nullable column first, backfill it, then make it required. Never edit a migration that has already been applied.",
      ],
      code: { language: "sql", code: `-- 0003_add_city_to_students.sql
ALTER TABLE students ADD COLUMN city text;
UPDATE students SET city = 'Unknown' WHERE city IS NULL;
ALTER TABLE students ALTER COLUMN city SET NOT NULL;`, explanation: ["Adding a nullable column is safe for running code.", "The backfill gives every row a value.", "The final step enforces the constraint once the data is complete."] },
      mistake: { title: "Changing the database by hand in each environment", body: "Hand changes drift and cannot be reproduced. Put every change in a migration." },
      checks: [mcq("What is a migration?", ["A backup", "A versioned, ordered change to the database schema", "A database user", "A query"], 1, "Migrations version the schema so every environment matches.", "Versioned schema change."), tf("You should edit a migration that has already been applied in production.", false, "Create a new migration instead; editing an applied one breaks the history.", "History must stay stable.")],
    }),
    topic("models-and-relationships", "Models and relationships", "Represent database tables as classes or modules in your code.", {
      objectives: ["Create a model per table", "Express relationships in code", "Keep SQL in the model layer"],
      text: [
        "A **model** is the code representation of a table: functions such as `findById`, `findAll`, `create`, `update` and `remove` that run SQL and return plain objects. Models are the only layer that should know SQL, which keeps controllers and services clean.",
        "Relationships appear as methods that query related rows: `studentModel.findEnrolments(studentId)` joins enrolments and courses. Some teams map rows to classes with getters; others keep plain objects. Either way, return consistent shapes and never leak raw driver objects.",
      ],
      code: { code: `// students.model.js
const db = require("../db");

async function findById(id) {
  const { rows } = await db.query("SELECT id, name, email, city FROM students WHERE id = $1", [id]);
  return rows[0] ?? null;
}

async function findEnrolments(studentId) {
  const { rows } = await db.query(
    \`SELECT c.title, e.score
     FROM enrollments e JOIN courses c ON c.id = e.course_id
     WHERE e.student_id = $1 ORDER BY c.title\`,
    [studentId]
  );
  return rows;
}

module.exports = { findById, findEnrolments };`, explanation: ["The model owns the SQL for one table.", "A relationship is a query that joins related tables.", "The caller receives plain objects."], runnable: false },
      mistake: { title: "Returning driver-specific objects", body: "Return plain objects so the rest of the application does not depend on the database driver." },
      checks: [mcq("Which layer should contain SQL?", ["Controller", "Model", "Route", "Middleware"], 1, "Models own persistence, including SQL.", "Persistence belongs in the model."), tf("A relationship can be exposed as a model method that queries related rows.", true, "For example findEnrolments(studentId) joins the related tables.", "A method per relationship.")],
    }),
    topic("prisma-orm", "Prisma ORM", "Define the schema once and generate a type-safe client.", {
      objectives: ["Describe what an ORM does", "Define a Prisma schema", "Know the trade-offs of an ORM"],
      text: [
        "An **ORM** (Object-Relational Mapper) maps database tables to objects in your language. **Prisma** uses a schema file (`schema.prisma`) to describe models, relations and indexes, then generates a type-safe client. Migrations are generated from schema changes with `prisma migrate dev`.",
        "An ORM removes most boilerplate and prevents injection by parameterising queries. The trade-offs are a learning curve, less control over complex SQL and an extra layer to debug. Many teams use an ORM for CRUD and raw SQL for reporting queries.",
      ],
      code: { language: "bash", code: `// schema.prisma
model Student {
  id          Int          @id @default(autoincrement())
  name        String
  email       String       @unique
  enrollments Enrollment[]
}

model Enrollment {
  id        Int     @id @default(autoincrement())
  student   Student @relation(fields: [studentId], references: [id])
  studentId Int
  score     Int
}`, explanation: ["Models describe tables and columns.", "Relations are declared on both sides.", "The client and migrations are generated from this file."], runnable: false },
      mistake: { title: "Assuming an ORM removes the need to learn SQL", body: "You still need SQL to understand indexes, joins and query plans, and to debug slow queries." },
      checks: [mcq("What does an ORM do?", ["Runs the database server", "Maps database tables to objects in application code", "Replaces HTTP", "Compiles TypeScript"], 1, "An ORM maps relational data to objects and generates queries.", "Object-relational mapping."), tf("An ORM is always the best choice for every query.", false, "ORMs are great for CRUD but raw SQL is often better for complex reporting.", "Use the right tool per query.")],
    }),
    topic("prisma-client", "Prisma Client", "Query and mutate data with the generated client.", {
      objectives: ["Use findUnique, findMany and create", "Use include for relations", "Filter, sort and paginate"],
      text: [
        "The generated Prisma Client exposes methods such as `findUnique`, `findMany`, `create`, `update`, `delete` and `count`. `where` filters, `orderBy` sorts, `skip` and `take` paginate, and `include` loads related records. Queries are parameterised automatically.",
        "Prisma also supports transactions (`prisma.$transaction`) and raw SQL (`prisma.$queryRaw`) with parameter placeholders for cases the client cannot express.",
      ],
      code: { code: `const students = await prisma.student.findMany({
  where: { city: "Lagos" },
  orderBy: { name: "asc" },
  skip: 0,
  take: 20,
  include: { enrollments: true },
});

const created = await prisma.student.create({
  data: { name: "Ada", email: "ada@example.edu" },
});`, explanation: ["findMany filters, sorts and paginates in one call.", "include loads the related enrolments.", "create inserts a row and returns it."], runnable: false },
      mistake: { title: "Using $queryRaw with string interpolation", body: "Raw queries still need parameter placeholders. Use the tagged template form, which parameterises automatically." },
      checks: [mcq("Which option loads related records in Prisma?", ["join", "include", "relations", "populate"], 1, "include loads related models in the same query.", "It includes relations."), tf("Prisma parameterises queries automatically.", true, "The generated client sends values as parameters, which prevents injection.", "Safe by default.")],
    }),
    topic("database-schema-management", "Database schema management", "Keep the schema, the code and the environments in step.", {
      objectives: ["Generate migrations from the schema", "Apply migrations safely", "Handle drift and seeds"],
      text: [
        "Schema management means the schema is defined in version control, changes go through migrations, and every environment is brought up to date by running them. Tools compare the schema definition with the database and generate the SQL difference. Drizzle Kit uses `drizzle-kit generate` and `drizzle-kit push`; Prisma uses `prisma migrate`.",
        "Keep a **seed script** that inserts reference data (roles, demo records) so a fresh database is usable immediately. Avoid schema drift: if someone changes a database by hand, generate a migration that brings the code back in line.",
      ],
      code: { language: "bash", code: `$ npx drizzle-kit generate   # create SQL from the schema
$ npx drizzle-kit push       # apply to the development database
$ npm run db:seed            # insert reference data
$ npx drizzle-kit migrate    # apply pending migrations in production`, explanation: ["generate creates versioned SQL files.", "push applies changes directly, which is convenient in development.", "seed inserts reference data.", "migrate applies committed migrations in production."], runnable: false },
      mistake: { title: "Using push in production", body: "Push applies changes without a migration history. Use generated migrations in production so the change is reviewed and reproducible." },
      checks: [mcq("What is schema drift?", ["A slow query", "The database structure diverging from the schema defined in code", "A missing index", "A backup failure"], 1, "Drift happens when the database and the code disagree about the structure.", "They diverge."), tf("A seed script inserts reference data into a fresh database.", true, "Seeding makes a new environment usable without manual setup.", "Initial data.")],
    }),
    topic("related-records", "Related records", "Load and save related data efficiently.", {
      objectives: ["Load relations with joins or include", "Avoid the N+1 query problem", "Insert related records in a transaction"],
      text: [
        "Related records can be loaded with a join (one query) or with an ORM's `include`. The classic mistake is the **N+1 problem**: fetching a list with one query and then running one query per item to get its relations, which turns 1 query into 101. Load relations in the same query or with a single `WHERE id IN (...)` query.",
        "When writing related records, wrap them in a transaction so a student and their first enrolment are created together or not at all.",
      ],
      diagram: { kind: "compare", title: "N+1 versus a single query", nodes: [{ label: "N+1", note: "1 list query + 1 query per item", tone: "warn" }, { label: "Joined", note: "one query returns everything", tone: "good" }] },
      code: { code: `// N+1: one query per student
for (const student of students) {
  student.enrolments = await db.query("SELECT * FROM enrollments WHERE student_id = $1", [student.id]);
}

// Better: one query for all of them
const ids = students.map((s) => s.id);
const { rows } = await db.query("SELECT * FROM enrollments WHERE student_id = ANY($1)", [ids]);`, explanation: ["The first version runs one query per student.", "The second fetches every enrolment in one query with ANY($1).", "The results can then be grouped in memory by student_id."], runnable: false },
      mistake: { title: "Querying inside a loop", body: "It is the most common performance bug in data-driven applications. Fetch in batches." },
      checks: [mcq("What is the N+1 problem?", ["A missing index", "Running one query for a list and then one more per item", "Too many columns", "A slow join"], 1, "N+1 turns one query into N+1 queries, which scales badly.", "One query per item."), mcq("How do you avoid it?", ["Add indexes only", "Load the relations in one query or batch", "Use smaller tables", "Cache everything"], 1, "A join or a single batched query replaces the per-item queries.", "Batch or join.")],
    }),
  ],
  practical: topic("connect-api-to-postgresql", "Practical: Connect the student management API to PostgreSQL", "Write the SQL behind the student API: list, filter, join, aggregate and modify records.", {
    objectives: ["Write queries against a real schema", "Use joins, grouping and ordering", "Modify data safely and check the result"],
    text: [
      "This practical runs against the sandbox database used throughout the course. It has three tables: `students(id, name, email, city, enrolled_on)`, `courses(id, title, credits)` and `enrollments(id, student_id, course_id, score)`. Every run starts from the same eight students, four courses and sixteen enrolments, and changes are rolled back afterwards.",
      "Write the queries an API would run. Each task is graded by comparing your result with the expected result, including the order of rows and columns.",
    ],
    code: { language: "sql", code: `-- The three tables
students(id, name, email, city, enrolled_on)
courses(id, title, credits)
enrollments(id, student_id, course_id, score)`, explanation: ["enrollments joins students and courses.", "score belongs to the enrolment.", "Every task uses these columns only."] },
    steps: [
      { title: "Read", body: "List students with a filter and an order, then read one by id." },
      { title: "Join", body: "Combine students, enrolments and courses to show who takes what." },
      { title: "Aggregate", body: "Count and average per student or per course." },
      { title: "Write", body: "Insert, update and delete, using RETURNING where it helps." },
    ],
    checks: [mcq("Why is every SQL run rolled back?", ["To make it slower", "So each attempt starts from the same fixture data", "To hide errors", "Because SELECT cannot commit"], 1, "The sandbox resets the data for every run so results are repeatable.", "Repeatable runs.")],
    exercise: ex("m8-student-report", "Student and course report", "query", "Write one query that returns, for every student who has at least one enrolment, three columns in this order: the student's `name`, the number of courses they are enrolled in as `courses`, and their average score rounded to one decimal place as `average`. Order the rows by `average` from highest to lowest, and by `name` alphabetically for ties. Use a join between `students` and `enrollments`, group by the student, and alias the columns exactly as specified.", `-- Write your query below
SELECT
  s.name,
  count(*) AS courses,
  round(avg(e.score), 1) AS average
FROM students s
JOIN enrollments e ON e.student_id = s.id
GROUP BY s.name
-- add the ordering
;`, `SELECT
  s.name,
  count(*) AS courses,
  round(avg(e.score), 1) AS average
FROM students s
JOIN enrollments e ON e.student_id = s.id
GROUP BY s.name
ORDER BY average DESC, s.name ASC;`, [], [
      "GROUP BY s.name gives one row per student.",
      "round(avg(e.score), 1) rounds to one decimal.",
      "ORDER BY average DESC, s.name ASC handles ties.",
      "count(*) counts the enrolments for that student.",
    ], "This query is the reporting endpoint of the student API. Joining, grouping and ordering correctly is what turns raw rows into information.", 60, "sql"),
    minutes: 45,
    quest: { title: "The Vault Without Records", briefing: ["The Database Vault is sealed and the records inside are unreadable. Every report the city asks for comes back empty.", "Write the queries that open the vault: read, join, summarise and update. The Archivist will check every column and every row."], success: "The vault answers every question exactly, and the records are safe again.", failHint: "Check the column order, the aliases and the ORDER BY clause." },
  }),
  assessment: {
    title: "Databases and PostgreSQL Assessment",
    passScore: 70,
    questions: [
      mcq("What is the primary defence against SQL injection?", ["Escaping quotes", "Parameterised queries", "HTTPS", "Limiting input length"], 1, "Parameters keep values separate from the SQL text.", "Separate data from code."),
      mcq("Which join keeps every row from the left table?", ["INNER JOIN", "LEFT JOIN", "CROSS JOIN", "FULL JOIN"], 1, "LEFT JOIN keeps all left rows and fills unmatched right columns with NULL.", "It keeps the left side."),
      mcq("What does the A in ACID stand for?", ["Availability", "Atomicity", "Accuracy", "Asynchronous"], 1, "Atomicity: all changes in a transaction happen or none do.", "All or nothing."),
      mcq("Which clause filters groups after aggregation?", ["WHERE", "HAVING", "ORDER BY", "LIMIT"], 1, "HAVING filters groups; WHERE filters rows.", "It works on groups."),
      mcq("Why use a connection pool?", ["To encrypt data", "To reuse a small number of connections", "To write migrations", "To validate input"], 1, "Pooling reuses connections, which is faster and protects the server's connection limit.", "Reuse and limit."),
      mcq("What is the N+1 query problem?", ["A missing index", "One query for a list plus one more per item", "A slow join", "A long transaction"], 1, "N+1 runs one query per item, which scales badly.", "One per item."),
      mcq("Which type should store money?", ["real", "double precision", "numeric", "text"], 2, "numeric stores exact decimals, unlike floating point.", "Exact values."),
      mcq("What does a migration do?", ["Backs up data", "Applies a versioned, ordered change to the schema", "Creates a user", "Runs a query"], 1, "Migrations bring every environment to the same schema version.", "Versioned schema change."),
      tf("A foreign key guarantees that the referenced row exists.", true, "Referential integrity is enforced by the database.", "It references a real row."),
      order("Arrange the clauses of a SELECT in logical order.", ["FROM students", "WHERE city = 'Lagos'", "GROUP BY name", "ORDER BY name", "LIMIT 10"], [0, 1, 2, 3, 4], "FROM and WHERE prepare rows, GROUP BY forms groups, ORDER BY sorts and LIMIT trims.", "Rows first, then groups, then order."),
      mcq("What does RETURNING do in an INSERT?", ["Sorts rows", "Returns the inserted row, including generated values", "Filters duplicates", "Commits the transaction"], 1, "RETURNING returns the affected rows with generated ids and defaults.", "It returns affected rows."),
    ],
  },
};
