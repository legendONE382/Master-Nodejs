import assert from "node:assert/strict";
import test from "node:test";
import { gradeAssessment, gradeQuestion, levelForXp, xpForLevel } from "../src/lib/grading.ts";

const mcq = {
  id: "q1",
  type: "mcq" as const,
  prompt: "Which keyword creates a binding that cannot be reassigned?",
  options: ["var", "let", "const", "function"],
  answer: 2,
  explanation: "const prevents reassignment of the binding.",
  hint: "Think about the keyword that forbids reassignment.",
};

test("grades multiple choice answers and exposes hints on failure", () => {
  const right = gradeQuestion(mcq, 2);
  assert.equal(right.correct, true);
  assert.equal(right.earned, 10);
  assert.equal(right.hint, undefined);

  const wrong = gradeQuestion(mcq, 0);
  assert.equal(wrong.correct, false);
  assert.equal(wrong.earned, 0);
  assert.equal(wrong.hint, "Think about the keyword that forbids reassignment.");
});

test("grades true/false, order, completion, short answer and code questions", () => {
  assert.equal(
    gradeQuestion({ id: "t", type: "truefalse", prompt: "", answer: false, explanation: "" }, false).correct,
    true
  );
  assert.equal(
    gradeQuestion({ id: "t", type: "truefalse", prompt: "", answer: false, explanation: "" }, true).correct,
    false
  );
  const order = { id: "o", type: "order" as const, prompt: "", lines: ["a", "b", "c"], answer: [2, 0, 1], explanation: "" };
  assert.equal(gradeQuestion(order, [2, 0, 1]).correct, true);
  assert.equal(gradeQuestion(order, [0, 1, 2]).correct, false);

  const complete = { id: "c", type: "complete" as const, prompt: "", starter: "", answer: "const", explanation: "" };
  assert.equal(gradeQuestion(complete, " const ").correct, true);
  assert.equal(gradeQuestion(complete, "`const`").correct, true);
  assert.equal(gradeQuestion(complete, "let").correct, false);

  const short = { id: "s", type: "short" as const, prompt: "", accepted: ["non-blocking", "non blocking"], explanation: "" };
  assert.equal(gradeQuestion(short, "It uses non-blocking I/O").correct, true);
  assert.equal(gradeQuestion(short, "It blocks the thread").correct, false);

  const code = { id: "k", type: "code" as const, prompt: "", exerciseSlug: "add-two", explanation: "" };
  assert.equal(gradeQuestion(code, null, { "add-two": true }).correct, true);
  assert.equal(gradeQuestion(code, null, { "add-two": false }).correct, false);
});

test("computes assessment scores and pass state", () => {
  const questions = [
    mcq,
    { id: "q2", type: "mcq" as const, prompt: "", options: ["a", "b"], answer: 0, explanation: "", points: 30 },
  ];
  const grade = gradeAssessment(questions, { q1: 2, q2: 1 }, 70);
  assert.equal(grade.total, 40);
  assert.equal(grade.earned, 10);
  assert.equal(grade.score, 25);
  assert.equal(grade.passed, false);

  const pass = gradeAssessment(questions, { q1: 2, q2: 0 }, 70);
  assert.equal(pass.score, 100);
  assert.equal(pass.passed, true);
});

test("level curve is monotonic and consistent", () => {
  assert.equal(levelForXp(0), 1);
  assert.equal(levelForXp(120), 2);
  assert.equal(levelForXp(480), 3);
  assert.equal(xpForLevel(3), 480);
  assert.ok(levelForXp(5000) > levelForXp(1000));
});
