import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import configuration from "../vitest.config.ts";

test("keeps source ownership and complete per-file coverage in the actual test configuration", () => {
    assert.deepEqual(configuration.resolve.dedupe, ["react", "react-dom"]);
    const [owner] = configuration.resolve.alias;
    assert.equal(
        "@signalsafe/simulator-editor-react/SimulatorEditor".replace(owner.find, owner.replacement),
        fileURLToPath(new URL("../src/SimulatorEditor", import.meta.url)),
    );
    assert.equal(owner.find.test("@signalsafe/simulator-editor-react/styles.css"), false);
    assert.deepEqual(configuration.test.coverage.thresholds, {
        perFile: true,
        statements: 100,
        branches: 100,
        functions: 100,
        lines: 100,
    });
});
