# Standalone simulator editor example

- [Live GitHub Page](https://signalsafesoftware.github.io/simulator-editor-react/)
- [Repository](https://github.com/SignalSafeSoftware/simulator-editor-react)
- [Related device demo](https://signalsafesoftware.github.io/simulator-device/)

Run with Node 24:

    npm ci --ignore-scripts
    npm run dev
    npm run build

For automated browser checks, install Chromium with "npx playwright install chromium", then run "npm run test:browser".

This host example controls section state and projects it into a shared simulator preview. It includes synthetic conversations, email, contacts, call history and a sandbox browser page. Nothing is saved, sent or synchronized with a server. Reset restores the fixture; Download exports the editor section data, not a host-specific published simulator envelope.

The prepared registry cohort uses editor 0.1.5 as the prepublication self baseline,
core 0.7.4, React 0.22.4, device 0.22.3 and theme 0.13.7. The normal npm lock records the served registry artifacts and their integrity. The
candidate editor 0.1.6 is qualified separately through its exact packed archive;
after publication the example self pin and lock move to 0.1.6 before deployment.
The host supplies the editable simulator-name Properties slot; Properties,
Preview and JSON share one tab row and retain state across switches.

The editor accepts a renderPreview slot. The example's adapter owns projection and session state; screens, contact cards and shared styling remain package-owned. A real host must supply persistence, authorization and the rest of its integrations.

GitHub Pages serves only the built static dist/ output. Both repository source and the synthetic demo are public. The gh-pages branch contains the deployed build and a provenance file. Run the documented package quality and browser checks before replacing that branch. There are no API keys, authentication cookies, private fixtures or live-service integrations in the output.

The preview wraps `SimulatorPhoneDevice` in the shared `simulator-root simulator-host-device` theme classes. Page spacing stays outside that wrapper. Import Bootstrap Icons as required by the authoring theme; never recreate a device skin in example CSS. Browser tests assert the shared frame, palette and icon font in addition to authoring behavior.
