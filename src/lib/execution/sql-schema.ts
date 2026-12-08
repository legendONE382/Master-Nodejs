// Schema of the SQL sandbox database. Kept free of Node-only imports so the
// lesson interface can show it to learners.

export const SANDBOX_TABLES = [
  {
    name: "students",
    columns: ["id integer PK", "name text", "email text UNIQUE", "city text", "enrolled_on date"],
  },
  {
    name: "courses",
    columns: ["id integer PK", "title text", "credits integer"],
  },
  {
    name: "enrollments",
    columns: ["id integer PK", "student_id → students.id", "course_id → courses.id", "score integer"],
  },
];
