import { useState } from "react";
import type {
    SimulatorEditorProps,
    SimulatorEditorSectionValue,
    SimulatorEditorSection,
} from "./editorTypes.js";
const MAX_JSON_LENGTH = 4000000;
export function useSimulatorJsonDraft(
    selected: SimulatorEditorSectionValue | undefined,
    onChange: SimulatorEditorProps["onChange"],
    validateJson: SimulatorEditorProps["validateJson"],
    synchronizeJson: boolean,
) {
    const [jsonText, setJsonText] = useState("");
    const [jsonError, setJsonError] = useState("");
    const changeJson = (next: string) => {
        setJsonText(next);
        try {
            if (next.length > MAX_JSON_LENGTH)
                throw new Error("JSON exceeds the editor size limit");
            const value: unknown = JSON.parse(next);
            if (validateJson && !validateJson(value)) throw new Error("Unsupported JSON");
            if (selected) onChange(selected.key, value);
            setJsonError("");
        } catch {
            setJsonError("Enter valid JSON before saving or changing sections.");
        }
    };
    const updateFields = (key: SimulatorEditorSection, value: unknown) => {
        onChange(key, value);
        if (synchronizeJson) setJsonText(JSON.stringify(value, null, 2));
    };
    return { jsonText, setJsonText, jsonError, changeJson, updateFields };
}
