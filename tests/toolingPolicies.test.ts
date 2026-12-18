// @vitest-environment node
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";

const root = fileURLToPath(new URL("../", import.meta.url));
const savedExitCode = process.exitCode;

afterEach(() => {
    process.exitCode = savedExitCode;
    vi.restoreAllMocks();
    vi.doUnmock("node:fs");
    vi.unstubAllEnvs();
    vi.resetModules();
});

async function runScript(
    name: string,
    files: Readonly<Record<string, string>>,
    entries: readonly string[] = [],
) {
    vi.resetModules();
    vi.doMock("node:fs", () => ({
        readdirSync: () => entries,
        readFileSync: (path: string | URL) => {
            const fullPath = path instanceof URL ? fileURLToPath(path) : path;
            const entry = Object.entries(files).find(([key]) => resolve(root, key) === fullPath);
            if (!entry) throw new Error(`Unexpected fixture read: ${fullPath}`);
            return entry[1];
        },
    }));
    return import(new URL(`../scripts/${name}.mjs`, import.meta.url).href);
}

describe("module ownership verification", () => {
    it("accepts direct local owners, external dependencies and non-source entries", async () => {
        const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
        await runScript(
            "check-module-boundaries",
            {
                "package.json": JSON.stringify({ name: "@signalsafe/simulator-editor-react" }),
                "src/Owner.ts": "export const value = 1;",
                "src/Other.tsx": 'import { value } from "./Owner.js"; import "react";',
                "src/Use.ts": 'import "./Owner"; import "./Other";',
            },
            ["Owner.ts", "Other.tsx", "Use.ts", "README.md"],
        );
        expect(log).toHaveBeenCalledWith(expect.stringContaining("3 source modules"));
        expect(process.exitCode).toBe(savedExitCode);
    });

    it("rejects host behavior, forwarding, barrels, self-imports and unresolved owners", async () => {
        const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
        await runScript(
            "check-module-boundaries",
            {
                "package.json": JSON.stringify({ name: "@signalsafe/simulator-react" }),
                "src/index.ts": "export * from './Owner';",
                "src/Owner.ts": "export const value = 1; /* fetch('ignored') */",
                "src/apps/Loose.ts": 'export { value } from "../Owner"; import "../index";',
                "src/Bad.tsx":
                    'import "@signalsafe/simulator-react"; import "@signalsafe/simulator-react/Owner"; import "./missing"; localStorage.setItem("x", "x");',
                "src/components/Loose.tsx": "export const component = 1;",
            },
            ["index.ts", "Owner.ts", "apps/Loose.ts", "Bad.tsx", "components/Loose.tsx"],
        );
        expect(process.exitCode).toBe(1);
        const diagnostics = String(error.mock.calls[0]?.[0]);
        for (const message of [
            "host imports, HTTP and persistence",
            "forwarding exports",
            "barrel files",
            "feature directory",
            "internals must import their owners",
            "unresolved source import",
            "do not import the public package entry",
        ])
            expect(diagnostics).toContain(message);
    });
});

describe("local artifact integrity", () => {
    it("accepts a registry-only manifest with absent optional groups", async () => {
        const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
        await runScript("check-package-artifacts", { "package.json": '{"name":"fixture"}' });
        expect(log).toHaveBeenCalledWith("Verified 0 local artifacts for fixture.");
    });

    it("verifies each managed local artifact once across dependency groups", async () => {
        const content = "fixture archive";
        const hash = createHash("sha256").update(content).digest("hex");
        const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
        await runScript("check-package-artifacts", {
            "package.json": JSON.stringify({
                name: "fixture",
                dependencies: { a: "file:vendor/npm/a.tgz", registry: "^1.0.0" },
                devDependencies: { duplicate: "file:vendor/npm/a.tgz" },
                resolutions: { also: "file:vendor/npm/a.tgz" },
            }),
            "vendor/npm/manifest.json": JSON.stringify({ "vendor/npm/a.tgz": hash }),
            "vendor/npm/a.tgz": content,
        });
        expect(log).toHaveBeenCalledWith("Verified 1 local artifacts for fixture.");
    });

    it.each([
        { range: "file:outside.tgz", manifest: {}, message: "Unmanaged local artifact" },
        {
            range: "file:vendor/npm/a.tgz",
            manifest: {},
            message: "Missing or changed artifact checksum",
        },
        {
            range: "file:vendor/npm/a.tgz",
            manifest: {
                "vendor/npm/a.tgz": createHash("sha256").update("archive").digest("hex"),
                "vendor/npm/stale.tgz": "unused",
            },
            message: "Stale artifact manifest entry",
        },
    ])("rejects $message", async ({ range, manifest, message }) => {
        await expect(
            runScript("check-package-artifacts", {
                "package.json": JSON.stringify({ dependencies: { a: range } }),
                "vendor/npm/manifest.json": JSON.stringify(manifest),
                "vendor/npm/a.tgz": "archive",
            }),
        ).rejects.toThrow(message);
    });

    it("prohibits local dependencies in release mode while accepting registry dependencies", async () => {
        const previous = [...process.argv];
        vi.spyOn(console, "log").mockImplementation(() => undefined);
        process.argv.push("--release");
        try {
            await expect(
                runScript("check-package-artifacts", {
                    "package.json": JSON.stringify({
                        dependencies: { a: "file:vendor/npm/a.tgz" },
                    }),
                }),
            ).rejects.toThrow("must be replaced with published versions");
            await runScript("check-package-artifacts", {
                "package.json": JSON.stringify({ dependencies: { a: "^1.0.0" } }),
            });
        } finally {
            process.argv.splice(0, process.argv.length, ...previous);
        }
    });
});

describe("release and build configuration", () => {
    it.each(["0.1.5", "12.34.56"])("accepts the release version %s", async (version) => {
        await runScript("check-release", { "package.json": JSON.stringify({ version }) });
    });

    it.each(["0.1.5-local.1", "01.2.3", "v1.2.3"])(
        "rejects candidate version %s",
        async (version) => {
            await expect(
                runScript("check-release", {
                    "package.json": JSON.stringify({ version }),
                }),
            ).rejects.toThrow("publishing requires an explicitly authorized release version");
        },
    );

    it.each([undefined, "/editor/"])("uses the configured Pages base %s", async (base) => {
        vi.stubEnv("PAGES_BASE", base);
        const config = await import("../docs/examples/editor/vite.config");
        expect(config.default).toMatchObject({
            base: base ?? "/",
            build: { outDir: "dist", rolldownOptions: { output: { strictExecutionOrder: true } } },
        });
    });
});
