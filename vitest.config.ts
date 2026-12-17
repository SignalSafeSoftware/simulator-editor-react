import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
export default defineConfig({
    resolve: {
        dedupe: ["react", "react-dom"],
        alias: [
            {
                find: /^@signalsafe\/simulator-editor-react\/([^/.]+)$/,
                replacement: fileURLToPath(new URL("./src/$1", import.meta.url)),
            },
        ],
    },
    test: {
        environment: "jsdom",
        setupFiles: ["./tests/setup.ts"],
        include: ["tests/**/*.test.{ts,tsx}"],
        coverage: {
            provider: "v8",
            thresholds: {
                perFile: true,
                statements: 100,
                branches: 100,
                functions: 100,
                lines: 100,
            },
            include: [
                "src/**/*.{ts,tsx}",
                "scripts/clean-dist.mjs",
                "scripts/check-module-boundaries.mjs",
                "scripts/check-package-artifacts.mjs",
                "scripts/check-release.mjs",
                "docs/examples/editor/src/**/*.{ts,tsx}",
                "docs/examples/editor/vite.config.ts",
            ],
            reporter: ["text", "json-summary", "lcov"],
        },
    },
});
