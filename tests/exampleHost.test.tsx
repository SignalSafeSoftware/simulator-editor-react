import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { SimulatorEditorProps } from "../src/editorTypes";

vi.mock("react-dom/client", () => ({
    createRoot: () => ({ render: (children: ReactNode) => render(children) }),
}));
vi.mock("../src/SimulatorEditor", () => ({
    SimulatorEditor: (props: SimulatorEditorProps) => (
        <section aria-label="Example editor integration">
            {props.properties}
            <output aria-label="Selected view">{props.view}</output>
            <output aria-label="Section snapshot">{JSON.stringify(props.sections)}</output>
            <button onClick={() => props.onChange("contacts", [])}>Clear contacts</button>
            <button onClick={() => props.onViewChange?.("properties")}>Open properties</button>
            <button onClick={() => props.onValidityChange?.(false)}>Invalidate draft</button>
            <button onClick={() => props.onValidityChange?.(true)}>Repair draft</button>
            {props.renderPreview({
                onEmailSelect: () => undefined,
                onShortcutChange: () => undefined,
                onSectionNavigate: () => undefined,
            })}
        </section>
    ),
}));
vi.mock("../docs/examples/editor/src/Preview", () => ({
    Preview: () => <aside>Injected package preview</aside>,
}));

beforeEach(() => vi.resetModules());
afterEach(() => vi.restoreAllMocks());

it("rejects a missing mounting point instead of silently losing the example", async () => {
    await expect(import("../docs/examples/editor/src/main")).rejects.toThrow(
        "Example root missing",
    );
});

it("owns editable metadata, section updates, validity, download and complete reset", async () => {
    const root = document.createElement("div");
    root.id = "root";
    document.body.append(root);
    const createObjectURL = vi.fn(() => "blob:example-download");
    const revokeObjectURL = vi.fn();
    vi.stubGlobal(
        "URL",
        class extends URL {
            static createObjectURL = createObjectURL;
            static revokeObjectURL = revokeObjectURL;
        },
    );
    const click = vi
        .spyOn(HTMLAnchorElement.prototype, "click")
        .mockImplementation(() => undefined);
    try {
        await act(async () => {
            await import("../docs/examples/editor/src/main");
        });
        expect(screen.getByRole("link", { name: "Repository" })).toHaveAttribute(
            "href",
            "https://github.com/SignalSafeSoftware/simulator-editor-react",
        );
        expect(screen.getByText("Injected package preview")).toBeInTheDocument();
        fireEvent.change(screen.getByLabelText("Simulator name"), {
            target: { value: "Authored draft" },
        });
        expect(screen.getByLabelText("Simulator name")).toHaveValue("Authored draft");
        fireEvent.click(screen.getByRole("button", { name: "Open properties" }));
        expect(screen.getByLabelText("Selected view")).toHaveTextContent("properties");
        fireEvent.click(screen.getByRole("button", { name: "Clear contacts" }));
        const updated: unknown = JSON.parse(
            screen.getByLabelText("Section snapshot").textContent ?? "null",
        );
        expect(updated).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ key: "contacts", value: [] }),
                expect.objectContaining({ key: "messages" }),
            ]),
        );
        fireEvent.click(screen.getByRole("button", { name: "Invalidate draft" }));
        expect(screen.getByRole("button", { name: "Download section data" })).toBeDisabled();
        expect(screen.getByLabelText("Example validation")).toHaveTextContent(
            "Complete the highlighted fields",
        );
        fireEvent.click(screen.getByRole("button", { name: "Repair draft" }));
        fireEvent.click(screen.getByRole("button", { name: "Download section data" }));
        expect(createObjectURL).toHaveBeenCalledWith(expect.any(Blob));
        expect(click.mock.instances[0]).toHaveProperty(
            "download",
            "simulator-editor-sections.json",
        );
        expect(revokeObjectURL).toHaveBeenCalledWith("blob:example-download");
        fireEvent.click(screen.getByRole("button", { name: "Reset example" }));
        expect(screen.getByLabelText("Simulator name")).toHaveValue("Example simulator");
        expect(screen.getByLabelText("Selected view")).toHaveTextContent("simulator");
        expect(screen.getByLabelText("Section snapshot")).toHaveTextContent("Alex Example");
        expect(screen.getByLabelText("Example validation")).toHaveTextContent("Ready to edit");
    } finally {
        root.remove();
        vi.unstubAllGlobals();
    }
});
