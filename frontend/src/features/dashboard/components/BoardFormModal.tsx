import {
    Button,
    Group,
    Modal,
    SegmentedControl,
    Stack,
    Switch,
    Text,
    TextInput,
    UnstyledButton,
    useMantineTheme,
} from "@mantine/core";
import { useState } from "react";
import { FaCircle } from "react-icons/fa";
import IconPicker from "../../trackers/components/IconPicker";
import { DashboardDto, DashboardWidth } from "../types/DashboardDto";

const widthOptions = [
    { label: "Full", value: String(DashboardWidth.Full) },
    { label: "Wide", value: String(DashboardWidth.Wide) },
    { label: "Narrow", value: String(DashboardWidth.Narrow) },
];

const colorOptions = [
    "indigo",
    "blue",
    "cyan",
    "grape",
    "green",
    "lime",
    "orange",
    "pink",
    "red",
    "teal",
    "yellow",
    "violet",
];

interface Props {
    board?: DashboardDto;
    onClose: () => void;
    onSubmit: (values: {
        name: string;
        color?: string;
        icon?: string;
        freeLayout?: boolean;
        width?: DashboardWidth;
    }) => Promise<void>;
}

export default function BoardFormModal({ board, onClose, onSubmit }: Props) {
    const theme = useMantineTheme();
    const [name, setName] = useState(board?.name ?? "");
    const [color, setColor] = useState(board?.color ?? "indigo");
    const [icon, setIcon] = useState<string | undefined>(board?.icon);
    const [width, setWidth] = useState(board?.width ?? DashboardWidth.Full);
    const [freeLayout, setFreeLayout] = useState(board?.freeLayout ?? false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async () => {
        if (!name.trim() || isSubmitting) return;
        setIsSubmitting(true);
        try {
            await onSubmit({ name: name.trim(), color, icon, width, freeLayout });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Modal
            opened
            onClose={onClose}
            title={board ? "Edit dashboard" : "New dashboard"}
            centered
        >
            <Stack gap="md">
                <TextInput
                    label="Dashboard name"
                    value={name}
                    onChange={(e) => setName(e.currentTarget.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                    autoFocus
                />
                <Stack gap="xs">
                    <Text size="sm" fw={500}>
                        Dashboard color
                    </Text>
                    <Group gap="xs">
                        {colorOptions.map((c) => (
                            <UnstyledButton
                                key={c}
                                onClick={() => setColor(c)}
                                style={{
                                    borderRadius: "50%",
                                    padding: 2,
                                    border:
                                        color === c
                                            ? `2px solid ${theme.colors[c]?.[6]}`
                                            : "2px solid transparent",
                                    lineHeight: 0,
                                }}
                            >
                                <FaCircle
                                    size={22}
                                    color={theme.colors[c]?.[6]}
                                />
                            </UnstyledButton>
                        ))}
                    </Group>
                </Stack>
                <IconPicker value={icon} onChange={setIcon} color={color} />
                {board && (
                    <>
                        <Stack gap="xs">
                            <Text size="sm" fw={500}>
                                Width on large screens
                            </Text>
                            <SegmentedControl
                                color={color}
                                data={widthOptions}
                                value={String(width)}
                                onChange={(v) => setWidth(Number(v) as DashboardWidth)}
                            />
                        </Stack>
                        <Switch
                            color={color}
                            label="Free placement"
                            description="Widgets stay where you drop them instead of moving up to fill gaps."
                            checked={freeLayout}
                            onChange={(e) => setFreeLayout(e.currentTarget.checked)}
                        />
                    </>
                )}
                <Group justify="flex-end">
                    <Button variant="default" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button
                        color={color}
                        disabled={!name.trim()}
                        loading={isSubmitting}
                        onClick={handleSubmit}
                    >
                        {board ? "Save" : "Create"}
                    </Button>
                </Group>
            </Stack>
        </Modal>
    );
}
