import {defineConfig} from '@playwright/test';
const base = process.env.PAGES_BASE ?? '/';
const baseURL = `http://127.0.0.1:5193${base}`;
export default defineConfig({
    testDir: './tests',
    use: {baseURL, headless: true},
    webServer: {
        command: 'npm run build && npm run preview -- --port 5193 --strictPort',
        url: baseURL,
        reuseExistingServer: false,
    },
});
