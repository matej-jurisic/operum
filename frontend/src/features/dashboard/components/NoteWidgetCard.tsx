import { ActionIcon, ScrollArea, Text, Textarea } from "@mantine/core";
import { useEffect, useRef, useState } from "react";
import { MdEdit } from "react-icons/md";
import {
    cardBodyProps,
    useCardLayout,
} from "../../analytics/components/cardSizing";
import { WidgetShell } from "../../analytics/components/WidgetShell";
import { useDashboard } from "../context/DashboardContext";
import { TextWidgetConfig } from "../types/DashboardDto";
import { useAutoHeight } from "./autoHeight";

// Kept in step with DataLimits.MaxNoteTextLength on the backend, same as EditTextWidgetModal.
const MAX_LENGTH = 500;

interface Props {
    widgetId: string;
    config: TextWidgetConfig | null;
    color: string | undefined;
    isConfiguring: boolean;
    flat?: boolean;
    onRemove?: (itemId: string) => void;
    onEdit?: (itemId: string) => void;
}

/** Edited in place: saves on blur or Ctrl/Cmd+Enter, Escape drops the change. Arrange mode
 *  routes to the same dialog a Header widget uses instead, since the body isn't clickable there. */
export function NoteWidgetCard({
    widgetId,
    config,
    color,
    isConfiguring,
    flat,
    onRemove,
    onEdit,
}: Props) {
    const layout = useCardLayout(true);
    const { bodyRef, contentRef } = useAutoHeight();
    const { setTextContent } = useDashboard();

    const text = config?.text ?? "";
    const [isEditing, setIsEditing] = useState(false);
    const [draft, setDraft] = useState(text);
    const [isSaving, setIsSaving] = useState(false);
    // Set just before the field is blurred by Escape, so the blur that follows drops the
    // change instead of saving it — blur is the one path a commit ever runs through.
    const cancelRef = useRef(false);
    const fieldRef = useRef<HTMLTextAreaElement>(null);

    // Outside of an active edit the field tracks the widget's stored text, so a change
    // saved from the Arrange-mode dialog still shows through here.
    useEffect(() => {
        if (!isEditing) setDraft(text);
    }, [text, isEditing]);

    // Land the cursor at the end of the existing text rather than selecting all of it.
    useEffect(() => {
        if (!isEditing) return;
        const field = fieldRef.current;
        if (!field) return;
        field.focus();
        field.setSelectionRange(field.value.length, field.value.length);
    }, [isEditing]);

    const startEditing = () => {
        if (isConfiguring) return;
        setDraft(text);
        setIsEditing(true);
    };

    const commit = async () => {
        if (cancelRef.current) {
            cancelRef.current = false;
            setDraft(text);
            setIsEditing(false);
            return;
        }

        const trimmed = draft.trim();
        // Nothing changed, or the note was cleared — drop back to display without a request.
        if (!trimmed || trimmed === text) {
            setDraft(text);
            setIsEditing(false);
            return;
        }

        setIsSaving(true);
        try {
            await setTextContent(widgetId, trimmed);
            setIsEditing(false);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <WidgetShell
            layout={layout}
            fillHeight
            flat={flat}
            isConfiguring={isConfiguring}
            color={color}
            itemId={widgetId}
            onRemove={onRemove}
            onEdit={onEdit}
            title="Note"
            headerActions={
                !isConfiguring && !isEditing ? (
                    <ActionIcon
                        size="md"
                        color={color}
                        variant="outline"
                        aria-label="Edit note"
                        style={{ pointerEvents: "auto" }}
                        onClick={startEditing}
                    >
                        <MdEdit size={18} />
                    </ActionIcon>
                ) : undefined
            }
        >
            <ScrollArea
                ref={bodyRef}
                style={{
                    ...cardBodyProps(true).style,
                    // Not a drag control, but arrange mode still takes over pointer gestures inside it.
                    pointerEvents: isConfiguring ? "none" : "auto",
                }}
            >
                <div ref={contentRef}>
                {isEditing ? (
                    <Textarea
                        ref={fieldRef}
                        autosize
                        minRows={3}
                        maxRows={12}
                        maxLength={MAX_LENGTH}
                        value={draft}
                        disabled={isSaving}
                        onChange={(event) =>
                            setDraft(event.currentTarget.value)
                        }
                        onBlur={commit}
                        onKeyDown={(event) => {
                            if (event.key === "Escape") {
                                event.preventDefault();
                                cancelRef.current = true;
                                event.currentTarget.blur();
                            } else if (
                                event.key === "Enter" &&
                                (event.metaKey || event.ctrlKey)
                            ) {
                                event.preventDefault();
                                event.currentTarget.blur();
                            }
                        }}
                    />
                ) : (
                    <Text
                        size="sm"
                        c={text ? undefined : "dimmed"}
                        onClick={startEditing}
                        style={{
                            whiteSpace: "pre-wrap",
                            cursor: isConfiguring ? "default" : "text",
                        }}
                    >
                        {text ||
                            (isConfiguring
                                ? "This note is empty."
                                : "Empty note. Click to add text.")}
                    </Text>
                )}
                </div>
            </ScrollArea>
        </WidgetShell>
    );
}
