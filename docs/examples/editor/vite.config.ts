import { defineConfig } from "vite";
export default defineConfig({
    base: process.env.PAGES_BASE ?? "/",
    build: {
        rolldownOptions: {
            output: {
                strictExecutionOrder: true,
                codeSplitting: {
                    includeDependenciesRecursively: false,
                    groups: [
                        { name: "react", test: /node_modules\/(?:react|react-dom|scheduler)\// },
                        { name: "vendor", test: /node_modules\//, maxSize: 550_000 },
                    ],
                },
            },
        },
        outDir: "dist",
    },
});
