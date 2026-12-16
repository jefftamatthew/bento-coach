import test from "node:test";
import assert from "node:assert/strict";
import { claudeAvailable } from "../lib/claudeAvailable.ts";

test("hidden when no API key is set", () => {
  assert.equal(claudeAvailable({}), false);
  assert.equal(claudeAvailable({ ANTHROPIC_API_KEY: "" }), false);
});

test("shown when an API key is set", () => {
  assert.equal(claudeAvailable({ ANTHROPIC_API_KEY: "sk-ant-test" }), true);
});

test("DEMO_MODE=1 shows it without a key", () => {
  assert.equal(claudeAvailable({ DEMO_MODE: "1" }), true);
  assert.equal(claudeAvailable({ DEMO_MODE: "0" }), false);
});
