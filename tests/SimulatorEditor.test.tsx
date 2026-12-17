import { useState } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { SimulatorEditor } from "../src/SimulatorEditor";
import type { SimulatorEditorSectionValue } from "../src/editorTypes";

function Workspace({ disabled = false, validity = vi.fn() } = {}) {
    const [sections, setSections] = useState<SimulatorEditorSectionValue[]>([
        { key: "messages", label: "Messages", value: [] },
        { key: "email", label: "Email", value: { messages: [] } },
        { key: "contacts", label: "Contacts", value: [] },
        { key: "internet", label: "Browser pages", value: {} },
    ]);
    return (
        <SimulatorEditor
            sections={sections}
            disabled={disabled}
            onValidityChange={validity}
            validateJson={(value) => value !== null}
            onChange={(key, value) =>
                setSections((previous) =>
                    previous.map((item) => (item.key === key ? { ...item, value } : item)),
                )
            }
            renderPreview={(context) => (
                <div>
                    <output aria-label="Preview target">{context.navigation?.section}</output>
                    <button
                        onClick={() => {
                            context.onShortcutChange("internet");
                            context.onSectionNavigate("internet");
                        }}
                    >
                        Navigate preview to Internet
                    </button>
                </div>
            )}
        />
    );
}
it("keeps preview navigation, shortcut selection and the authoring panel synchronized", () => {
    render(<Workspace />);
    fireEvent.click(screen.getByRole("button", { name: "Email" }));
    expect(screen.getByLabelText("Preview target")).toHaveTextContent("email");
    expect(screen.getByRole("region", { name: "Emails panel" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Navigate preview to Internet" }));
    expect(screen.getByRole("button", { name: "Browser pages" })).toHaveAttribute(
        "aria-current",
        "true",
    );
    expect(screen.getByRole("region", { name: "Browser content panel" })).toBeVisible();
});
it("blocks invalid section JSON, then recovers without losing its draft", () => {
    const validity = vi.fn();
    render(<Workspace validity={validity} />);
    fireEvent.click(screen.getByRole("button", { name: "Email" }));
    fireEvent.click(screen.getByRole("tab", { name: "JSON" }));
    const json = screen.getByLabelText("Simulator content JSON");
    fireEvent.change(json, { target: { value: "{unfinished" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Enter valid JSON");
    expect(validity).toHaveBeenLastCalledWith(false);
    expect(screen.getByRole("button", { name: "Contacts" })).toBeDisabled();
    fireEvent.change(json, { target: { value: "null" } });
    expect(screen.getByRole("alert")).toBeVisible();
    fireEvent.change(json, { target: { value: '{"messages":[]}' } });
    expect(validity).toHaveBeenLastCalledWith(true);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("tab", { name: "JSON" }), { key: "ArrowLeft" });
    expect(screen.getByRole("tab", { name: "Preview" })).toHaveFocus();
});
it("disables authoring but leaves shortcut navigation usable", () => {
    render(<Workspace disabled />);
    fireEvent.click(screen.getByRole("button", { name: "Contacts" }));
    expect(screen.getByRole("button", { name: "Add contacts item" })).toBeDisabled();
    fireEvent.click(screen.getByRole("tab", { name: "JSON" }));
    expect(screen.getByLabelText("Simulator content JSON")).toBeDisabled();
    expect(
        within(screen.getByRole("navigation", { name: "Simulator content sections" })).getByRole(
            "button",
            { name: "Email" },
        ),
    ).not.toBeDisabled();
});

it("reports missing email sent dates as invalid until the author supplies them", () => {
    const validity = vi.fn();
    const props = { onChange: vi.fn(), onValidityChange: validity, renderPreview: () => null };
    const email = {
        key: "email" as const,
        label: "Email",
        value: { messages: [{ id: "mail", subject: "Alert", date_at: "" }] },
    };
    const { rerender } = render(<SimulatorEditor {...props} sections={[email]} />);
    expect(validity).toHaveBeenLastCalledWith(false);
    expect(screen.getByRole("alert")).toHaveTextContent("before saving");
    rerender(
        <SimulatorEditor
            {...props}
            sections={[
                {
                    ...email,
                    value: {
                        messages: [{ ...email.value.messages[0], date_at: "2026-11-08T15:45:00Z" }],
                    },
                },
            ]}
        />,
    );
    expect(validity).toHaveBeenLastCalledWith(true);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

it("follows preview email selection into the matching expanded authoring record", () => {
    const sections: SimulatorEditorSectionValue[] = [
        { key: "messages", label: "Messages", value: [] },
        {
            key: "email",
            label: "Email",
            value: {
                messages: [
                    {
                        id: "one",
                        subject: "First email",
                        body: "First body",
                        date_at: "2026-11-08T15:00:00Z",
                    },
                    {
                        id: "two",
                        subject: "Second email",
                        body: "Second body",
                        date_at: "2026-11-08T16:00:00Z",
                    },
                ],
            },
        },
    ];
    render(
        <SimulatorEditor
            sections={sections}
            onChange={() => undefined}
            renderPreview={(context) => (
                <>
                    <button onClick={() => context.onEmailSelect("one")}>
                        Open first email in preview
                    </button>
                    <button onClick={() => context.onEmailSelect("two")}>
                        Open second email in preview
                    </button>
                    <button onClick={() => context.onEmailSelect(undefined)}>
                        Return to mailbox list
                    </button>
                </>
            )}
        />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Open first email in preview" }));
    expect(screen.getByRole("button", { name: "Email" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByLabelText("Subject")).toHaveValue("First email");
    expect(screen.getByLabelText("Body")).toHaveValue("First body");
    fireEvent.click(screen.getByRole("button", { name: "Collapse emails" }));
    fireEvent.click(screen.getByRole("button", { name: "Open second email in preview" }));
    expect(screen.getByLabelText("Subject")).toBeVisible();
    expect(screen.getByLabelText("Subject")).toHaveValue("Second email");
    fireEvent.click(screen.getByRole("button", { name: "Return to mailbox list" }));
    expect(screen.queryByLabelText("Subject")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Open second email in preview" }));
    expect(screen.getByLabelText("Subject")).toHaveValue("Second email");
});

it("reports unfinished section JSON separately from required email dates for host leave protection", () => {
    const validity = vi.fn();
    const jsonValidity = vi.fn();
    render(
        <SimulatorEditor
            sections={[
                {
                    key: "email",
                    label: "Email",
                    value: { messages: [{ id: "mail", subject: "Alert", date_at: "" }] },
                },
            ]}
            onChange={() => undefined}
            renderPreview={() => null}
            onValidityChange={validity}
            onJsonValidityChange={jsonValidity}
        />,
    );
    expect(validity).toHaveBeenLastCalledWith(false);
    expect(jsonValidity).toHaveBeenLastCalledWith(true);
    fireEvent.click(screen.getByRole("button", { name: "Email" }));
    fireEvent.click(screen.getByRole("tab", { name: "JSON" }));
    fireEvent.change(screen.getByLabelText("Simulator content JSON"), {
        target: { value: "{unfinished" },
    });
    expect(jsonValidity).toHaveBeenLastCalledWith(false);
    fireEvent.change(screen.getByLabelText("Simulator content JSON"), {
        target: { value: '{"messages":[]}' },
    });
    expect(jsonValidity).toHaveBeenLastCalledWith(true);
});

it("combines host properties with Preview and JSON while preserving inputs and preview state", () => {
    const changed = vi.fn();
    render(
        <SimulatorEditor
            sections={[{ key: "messages", label: "Messages", value: [] }]}
            onChange={changed}
            properties={
                <label>
                    Name
                    <input defaultValue="Original" />
                </label>
            }
            renderPreview={() => (
                <input aria-label="Preview state" defaultValue="Selected contact" />
            )}
        />,
    );
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
        "Properties",
        "Preview",
        "JSON",
    ]);
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Edited" } });
    fireEvent.keyDown(screen.getByRole("tab", { name: "Properties" }), { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: "Preview" })).toHaveFocus();
    fireEvent.change(screen.getByLabelText("Preview state"), {
        target: { value: "Another contact" },
    });
    fireEvent.click(screen.getByRole("tab", { name: "Properties" }));
    expect(screen.getByLabelText("Name")).toHaveValue("Edited");
    fireEvent.keyDown(screen.getByRole("tab", { name: "Properties" }), { key: "ArrowLeft" });
    expect(screen.getByRole("tab", { name: "JSON" })).toHaveFocus();
    fireEvent.change(screen.getByLabelText("Simulator content JSON"), { target: { value: "{" } });
    expect(screen.getByRole("tab", { name: "Properties" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Simulator content JSON"), { target: { value: "[]" } });
    fireEvent.click(screen.getByRole("tab", { name: "Preview" }));
    expect(screen.getByLabelText("Preview state")).toHaveValue("Another contact");
});

it("lets the host control the view without changing the selected content", () => {
    const changed = vi.fn();
    const viewChanged = vi.fn();
    const props = {
        sections: [{ key: "messages" as const, label: "Messages", value: [] }],
        onChange: changed,
        properties: <p>Metadata</p>,
        renderPreview: () => <p>Device preview</p>,
        onViewChange: viewChanged,
    };
    const { rerender } = render(<SimulatorEditor {...props} view="properties" />);
    fireEvent.click(screen.getByRole("tab", { name: "Preview" }));
    expect(viewChanged).toHaveBeenLastCalledWith("simulator");
    expect(screen.getByRole("tab", { name: "Properties" })).toHaveAttribute(
        "aria-selected",
        "true",
    );
    rerender(<SimulatorEditor {...props} view="simulator" />);
    expect(screen.getByText("Device preview")).toBeVisible();
    expect(changed).not.toHaveBeenCalled();
});

it("opens the host Page picker from the existing plus without inserting an empty Page", () => {
    const add = vi.fn();
    const changed = vi.fn();
    const props = {
        sections: [{ key: "internet" as const, label: "Browser pages", value: { pages: [] } }],
        sectionExtras: { internet: <span>Default Page settings</span> },
        onAddCollection: { internet: add },
        onChange: changed,
        renderPreview: () => <p>Phone preview</p>,
    };
    const { rerender } = render(<SimulatorEditor {...props} />);
    const collections = screen.getByRole("region", { name: "Simulator collections" });
    fireEvent.click(within(collections).getByRole("button", { name: "Add browser content item" }));
    expect(add).toHaveBeenCalledOnce();
    expect(changed).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Add Pages from Content" })).toBeNull();
    expect(
        within(screen.getByRole("region", { name: "Simulator content editor" })).getByText(
            "Default Page settings",
        ),
    ).toBeVisible();
    rerender(<SimulatorEditor {...props} disabled />);
    expect(screen.getByRole("button", { name: "Add browser content item" })).toBeDisabled();
});
