import { createRequire } from "node:module";
import { resolve } from "node:path";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { SimulatorSessionState } from "@signalsafe/simulator-react/types/session";
import type { SimulatorDispatchAction } from "@signalsafe/simulator-react/state/simulatorDispatchActions";
import type { SimulatorEditorPreviewContext } from "../src/editorTypes";
import { exampleSections } from "../docs/examples/editor/src/fixtures";

const requireExample = createRequire(resolve("docs/examples/editor/package.json"));
const validate = vi.fn();
let Preview: typeof import("../docs/examples/editor/src/Preview").Preview;

beforeAll(async () => {
    vi.doMock(requireExample.resolve("@signalsafe/simulator-core/validateDeviceJson"), () => ({
        validateDeviceJson: validate,
    }));
    vi.doMock(
        requireExample.resolve("@signalsafe/simulator-device/phone/SimulatorPhoneDevice"),
        () => ({
            default: ({
                state,
                dispatch,
                onSelectedContactChange,
            }: {
                state: SimulatorSessionState;
                dispatch: (action: SimulatorDispatchAction) => void;
                onSelectedContactChange: (id: string | undefined) => void;
            }) => (
                <div>
                    <output aria-label="Preview application">{state.view.activeApp}</output>
                    <button
                        onClick={() => {
                            dispatch({ type: "SWITCH_APP", app: "phone" });
                            dispatch({ type: "NAV_LOCAL", app: "phone", screen: "contacts" });
                        }}
                    >
                        Open contacts
                    </button>
                    <button onClick={() => onSelectedContactChange("sam")}>Select Sam</button>
                    <button onClick={() => dispatch({ type: "SWITCH_APP", app: "home" })}>
                        Open home
                    </button>
                </div>
            ),
        }),
    );
    ({ Preview } = await import("../docs/examples/editor/src/Preview"));
});

afterEach(() => validate.mockReset());

function context(section?: string, itemId?: string): SimulatorEditorPreviewContext {
    return {
        onShortcutChange: vi.fn(),
        onSectionNavigate: vi.fn(),
        onEmailSelect: vi.fn(),
        onStartingPositionChange: vi.fn(),
        ...(section ? { navigation: { section, ...(itemId ? { itemId } : {}), revision: 1 } } : {}),
    };
}

describe("example preview adapter", () => {
    it.each([
        {
            section: "messages.thread_detail",
            itemId: "conversation-sam",
            entry: {
                app: "messages",
                screen: "thread_detail",
                target: { kind: "conversation", id: "conversation-sam" },
            },
        },
        {
            section: "messages.thread_detail",
            itemId: undefined,
            entry: { app: "messages", screen: "thread_detail" },
        },
        {
            section: "email.detail",
            itemId: "mail-example",
            entry: {
                app: "email",
                screen: "detail",
                target: { kind: "email", id: "mail-example" },
            },
        },
        { section: "email.detail", itemId: undefined, entry: { app: "email", screen: "detail" } },
        {
            section: "contacts",
            itemId: "sam",
            entry: { app: "phone", screen: "contacts", target: { kind: "contact", id: "sam" } },
        },
        { section: "contacts", itemId: undefined, entry: { app: "phone", screen: "contacts" } },
        {
            section: "internet.page",
            itemId: "custom",
            entry: { app: "internet", screen: "custom" },
        },
        {
            section: "internet.page",
            itemId: undefined,
            entry: { app: "internet", screen: "welcome" },
        },
        { section: "phone", itemId: undefined, entry: { app: "phone", screen: "history" } },
        { section: "messages", itemId: undefined, entry: { app: "messages", screen: "threads" } },
        { section: "email", itemId: undefined, entry: { app: "email", screen: "list" } },
        { section: "internet", itemId: undefined, entry: { app: "internet", screen: "welcome" } },
        { section: "unrecognized", itemId: undefined, entry: { app: "home", screen: "home" } },
        { section: undefined, itemId: undefined, entry: { app: "home", screen: "home" } },
    ])("maps $section navigation to its device entry", ({ section, itemId, entry }) => {
        render(<Preview sections={exampleSections()} context={context(section, itemId)} />);
        expect(validate).toHaveBeenCalledWith(expect.objectContaining({ entry_point: entry }));
        expect(screen.getByLabelText("Preview application")).toHaveTextContent(entry.app);
    });

    it("preserves selected conversation contents and falls back to the first available thread", () => {
        const selected = context("messages.thread_detail", "conversation-sam");
        const { rerender } = render(<Preview sections={exampleSections()} context={selected} />);
        expect(validate).toHaveBeenLastCalledWith(
            expect.objectContaining({
                messages: expect.objectContaining({
                    thread_detail: expect.objectContaining({ id: "conversation-sam" }),
                }),
            }),
        );
        rerender(<Preview sections={exampleSections()} context={context("messages", "missing")} />);
        expect(validate).toHaveBeenLastCalledWith(
            expect.objectContaining({
                messages: expect.objectContaining({
                    thread_detail: expect.objectContaining({ id: "conversation-alex" }),
                }),
            }),
        );
    });

    it("supports empty conversations while preserving the authored entry point", () => {
        render(
            <Preview
                sections={[
                    { key: "messages", label: "Messages", value: [] },
                    {
                        key: "entry_point",
                        label: "Starting screen",
                        value: { app: "home", screen: "home" },
                    },
                ]}
                context={context()}
            />,
        );
        expect(validate).toHaveBeenCalledWith({
            messages: { threads: [] },
            entry_point: { app: "home", screen: "home" },
        });
    });

    it("reports Error messages and non-Error validation failures accessibly", () => {
        validate.mockImplementationOnce(() => {
            throw new Error("Invalid authored payload");
        });
        const { rerender } = render(<Preview sections={exampleSections()} context={context()} />);
        expect(screen.getByRole("alert")).toHaveTextContent("Invalid authored payload");
        validate.mockImplementationOnce(() => {
            throw null;
        });
        rerender(<Preview sections={exampleSections()} context={context()} />);
        expect(screen.getByRole("alert")).toHaveTextContent("Repair the section JSON.");
    });

    it("feeds device navigation and selected contacts back to the authoring owner", async () => {
        const props = context();
        const { rerender } = render(<Preview sections={exampleSections()} context={props} />);
        fireEvent.click(screen.getByRole("button", { name: "Open contacts" }));
        fireEvent.click(screen.getByRole("button", { name: "Select Sam" }));
        await waitFor(() =>
            expect(props.onStartingPositionChange).toHaveBeenLastCalledWith({
                app: "phone",
                screen: "contacts",
                target: { kind: "contact", id: "sam" },
            }),
        );
        fireEvent.click(screen.getByRole("button", { name: "Open home" }));
        expect(props.onStartingPositionChange).toHaveBeenLastCalledWith({
            app: "home",
            screen: "home",
        });
        rerender(
            <Preview
                sections={exampleSections()}
                context={{ ...context("contacts", "alex"), onStartingPositionChange: undefined }}
            />,
        );
        expect(screen.getByLabelText("Preview application")).toHaveTextContent("phone");
    });
});
