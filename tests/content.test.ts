import assert from "node:assert/strict";
import test from "node:test";
import { MODULES, ACHIEVEMENTS, CAPSTONE_MILESTONES } from "../src/content/index.ts";
import { buildBlocks, lessonQuestions } from "../src/content/author.ts";

test("the course has all 14 modules in order with unique slugs", () => {
  assert.equal(MODULES.length, 14);
  MODULES.forEach((courseModule, index) => {
    assert.equal(courseModule.order, index + 1);
    assert.ok(courseModule.slug.length > 3);
    assert.ok(courseModule.title.length > 5);
    assert.ok(courseModule.region.name.length > 3);
    assert.ok(courseModule.region.mentor.name.length > 2);
  });
  const slugs = new Set(MODULES.map((m) => m.slug));
  assert.equal(slugs.size, MODULES.length);
  const regions = new Set(MODULES.map((m) => m.region.slug));
  assert.equal(regions.size, MODULES.length);
});

test("every lesson has real content, a check and an assessment", () => {
  const lessonSlugs = new Set<string>();
  const exerciseSlugs = new Set<string>();
  let lessons = 0;
  let exercises = 0;
  for (const courseModule of MODULES) {
    assert.ok(courseModule.topics.length >= 10, `${courseModule.slug} should have at least 10 topics`);
    for (const topic of [...courseModule.topics, courseModule.practical]) {
      lessons += 1;
      assert.ok(!lessonSlugs.has(topic.slug), `duplicate lesson slug ${topic.slug}`);
      lessonSlugs.add(topic.slug);
      assert.ok(topic.title.length >= 2, topic.slug);
      assert.ok(topic.summary.length > 20, `${topic.slug} summary`);
      assert.ok(topic.objectives.length >= 1, `${topic.slug} objectives`);
      assert.ok(topic.text.join(" ").length > 200, `${topic.slug} explanation is too short`);
      assert.ok(topic.checks.length >= 1, `${topic.slug} needs a knowledge check`);
      const blocks = buildBlocks(topic);
      assert.ok(blocks.length >= 3, `${topic.slug} needs several content blocks`);
      const questions = lessonQuestions(topic);
      assert.ok(questions.length >= 1);
      for (const question of questions) {
        assert.ok(question.prompt.length > 5);
        assert.ok(question.explanation.length > 5, `${topic.slug} question explanation`);
        if (question.type === "mcq") {
          assert.ok(question.options.length >= 2);
          assert.ok(question.answer >= 0 && question.answer < question.options.length, `${topic.slug} answer index`);
        }
      }
      if (topic.exercise) {
        exercises += 1;
        assert.ok(!exerciseSlugs.has(topic.exercise.slug), `duplicate exercise ${topic.exercise.slug}`);
        exerciseSlugs.add(topic.exercise.slug);
        assert.ok(topic.exercise.instructions.length > 40, `${topic.exercise.slug} instructions`);
        assert.ok(topic.exercise.explanation.trim().length >= 40, `${topic.exercise.slug} explanation`);
        assert.ok(topic.exercise.solutionCode.length > 10, `${topic.exercise.slug} solution`);
        assert.ok(topic.exercise.hints.length >= 1, `${topic.exercise.slug} hints`);
        if (topic.exercise.kind !== "sql") {
          assert.ok(topic.exercise.tests.length >= 1, `${topic.exercise.slug} tests`);
          for (const testCase of topic.exercise.tests) {
            assert.ok(testCase.name.length > 2);
            assert.ok(testCase.code || testCase.stdoutIncludes || testCase.stdoutEquals);
          }
        }
      }
    }
    assert.ok(courseModule.practical.exercise, `${courseModule.slug} practical needs an exercise`);
    assert.ok(courseModule.assessment.questions.length >= 8, `${courseModule.slug} assessment needs at least 8 questions`);
    for (const question of courseModule.assessment.questions) {
      assert.ok(question.explanation.length > 5, `${courseModule.slug} assessment explanation`);
    }
  }
  assert.ok(lessons >= 250, `expected at least 250 lessons, found ${lessons}`);
  assert.ok(exercises >= 14, `expected at least 14 exercises, found ${exercises}`);
});

test("achievements and capstone milestones are complete", () => {
  assert.ok(ACHIEVEMENTS.length >= 13 + MODULES.length);
  const slugs = new Set(ACHIEVEMENTS.map((a) => a.slug));
  assert.equal(slugs.size, ACHIEVEMENTS.length);
  assert.equal(CAPSTONE_MILESTONES.length, 10);
  const moduleSlugs = new Set(MODULES.map((m) => m.slug));
  for (const milestone of CAPSTONE_MILESTONES) {
    assert.ok(moduleSlugs.has(milestone.moduleSlug), `${milestone.key} points at a real module`);
    assert.ok(milestone.requirements.length >= 2);
  }
});
