import {
    ActionIcon,
    Badge,
    Box,
    Card,
    Divider,
    Group,
    Menu,
    Paper,
    Stack,
    Text,
    Title,
    Tooltip,
    useMantineTheme,
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { FiMoreVertical, FiPlus, FiRefreshCw } from "react-icons/fi";
import {
    MdDelete,
    MdEdit,
    MdHistory,
    MdLinkOff,
    MdVpnKey,
    MdWarning,
} from "react-icons/md";
import { relativeTime } from "../../../shared/utils/relativeTime";
import {
    IntegrationDto,
    IntegrationTargetDto,
    ProviderDto,
} from "../types/IntegrationDto";

interface IntegrationCardProps {
    integration: IntegrationDto;
    provider?: ProviderDto;
    syncingTargetId: string | null;
    syncingIntegration: boolean;
    onAddTarget: () => void;
    onEditTarget: (target: IntegrationTargetDto) => void;
    onDeleteTarget: (target: IntegrationTargetDto) => void;
    onSyncNow: (target: IntegrationTargetDto) => void;
    onResync: (target: IntegrationTargetDto) => void;
    onSyncAll: () => void;
    onChangeSecret: (target: IntegrationTargetDto) => void;
    onDisconnect: () => void;
}

export default function IntegrationCard({
    integration,
    provider,
    syncingTargetId,
    syncingIntegration,
    onAddTarget,
    onEditTarget,
    onDeleteTarget,
    onSyncNow,
    onResync,
    onSyncAll,
    onChangeSecret,
    onDisconnect,
}: IntegrationCardProps) {
    const theme = useMantineTheme();
    const isMobile = useMediaQuery("(max-width: 48em)") ?? false;
    const name = provider?.displayName ?? integration.provider;

    const hasPullTarget = integration.targets.some((t) => t.mode === "Pull");

    const details =
        [
            integration.externalAccountId,
            integration.baseUrl,
            integration.maskedCredential || null,
        ]
            .filter(Boolean)
            .join(" · ") || "Connected";

    const header = (
        <Stack gap="xs" miw={0} flex={isMobile ? undefined : 1}>
            <Group gap="xs" wrap="wrap">
                <Title order={4} lineClamp={1} className="wrapped-text">
                    {name}
                </Title>
                {!integration.isEnabled && (
                    <Badge color="gray" variant="light" size="sm">
                        Paused
                    </Badge>
                )}
            </Group>
            <Text c="dimmed" size="sm" lineClamp={2} className="wrapped-text">
                {details}
            </Text>
        </Stack>
    );

    const headerActions = (
        <Group gap="xs" wrap="nowrap" justify="flex-end">
            {hasPullTarget && (
                <Tooltip label="Check every import for new data" withArrow>
                    <ActionIcon
                        variant="outline"
                        color={theme.primaryColor}
                        size="lg"
                        loading={syncingIntegration}
                        onClick={onSyncAll}
                        aria-label={`Sync everything from ${name} now`}
                    >
                        <FiRefreshCw size={16} />
                    </ActionIcon>
                </Tooltip>
            )}
            <Tooltip label="Import into a tracker" withArrow>
                <ActionIcon
                    variant="outline"
                    color={theme.primaryColor}
                    size="lg"
                    onClick={onAddTarget}
                    aria-label={`Import from ${name} into a tracker`}
                >
                    <FiPlus size={16} />
                </ActionIcon>
            </Tooltip>
            <Tooltip label="Disconnect" withArrow>
                <ActionIcon
                    variant="outline"
                    color="red"
                    size="lg"
                    onClick={onDisconnect}
                    aria-label={`Disconnect ${name}`}
                >
                    <MdLinkOff size={16} />
                </ActionIcon>
            </Tooltip>
        </Group>
    );

    return (
        <Card p="md" radius="md" withBorder>
            <Stack gap="md">
                {isMobile ? (
                    <Stack gap="sm">
                        {header}
                        {headerActions}
                    </Stack>
                ) : (
                    <Group
                        gap="md"
                        wrap="nowrap"
                        justify="space-between"
                        align="flex-start"
                    >
                        {header}
                        {headerActions}
                    </Group>
                )}

                {integration.targets.length === 0 ? (
                    <Text size="sm" c="dimmed" className="wrapped-text">
                        Nothing is being imported yet. Choose a tracker and pick
                        which values fill which fields.
                    </Text>
                ) : (
                    <Stack gap={isMobile ? "xs" : 0}>
                        {integration.targets.map((target, index) => (
                            <TargetRow
                                key={target.id}
                                isMobile={isMobile}
                                first={index === 0}
                                target={target}
                                provider={provider}
                                syncing={
                                    syncingTargetId === target.id ||
                                    (syncingIntegration &&
                                        target.mode === "Pull")
                                }
                                onEdit={() => onEditTarget(target)}
                                onDelete={() => onDeleteTarget(target)}
                                onSyncNow={() => onSyncNow(target)}
                                onResync={() => onResync(target)}
                                onChangeSecret={() => onChangeSecret(target)}
                            />
                        ))}
                    </Stack>
                )}
            </Stack>
        </Card>
    );
}

function TargetRow({
    isMobile,
    first,
    target,
    provider,
    syncing,
    onEdit,
    onDelete,
    onSyncNow,
    onResync,
    onChangeSecret,
}: {
    isMobile: boolean;
    first: boolean;
    target: IntegrationTargetDto;
    provider?: ProviderDto;
    syncing: boolean;
    onEdit: () => void;
    onDelete: () => void;
    onSyncNow: () => void;
    onResync: () => void;
    onChangeSecret: () => void;
}) {
    const theme = useMantineTheme();
    const isPush = target.mode === "Push";
    // A push target is created before its webhook secret exists.
    const needsSecret = isPush && target.hasWebhookSecret === false;
    const secretTooltip = provider?.providerSuppliesSecret
        ? needsSecret
            ? "Add webhook secret"
            : "Update webhook secret"
        : "New webhook secret";

    const info = (
        <Stack gap={4} miw={0} flex={isMobile ? undefined : 1}>
            <Group gap="xs" wrap="wrap">
                {!isMobile && (
                    <Box
                        w={8}
                        h={8}
                        style={{
                            borderRadius: "50%",
                            flexShrink: 0,
                            background: `var(--mantine-color-${statusColor(target)}-6)`,
                        }}
                    />
                )}
                <Text size="sm" fw={500} lineClamp={1} className="wrapped-text">
                    {target.trackerName}
                </Text>
                {!isMobile && (
                    <Badge size="sm" color="gray" variant="light">
                        {isPush ? "Webhook" : "Pull"}
                    </Badge>
                )}
                {!target.isEnabled && (
                    <Badge size="sm" color="gray" variant="light">
                        Paused
                    </Badge>
                )}
            </Group>

            <Text size="xs" c="dimmed" lineClamp={2} className="wrapped-text">
                {summarise(target)}
            </Text>

            {target.lastSyncStatus === "Error" && target.lastSyncError && (
                <Group gap={4} wrap="nowrap" align="flex-start">
                    <MdWarning
                        size={14}
                        style={{
                            marginTop: 2,
                            flexShrink: 0,
                            color: "var(--mantine-color-red-6)",
                        }}
                    />
                    <Text
                        size="xs"
                        c="red"
                        lineClamp={2}
                        className="wrapped-text"
                    >
                        {target.lastSyncError}
                    </Text>
                </Group>
            )}

            {needsSecret && (
                <Group gap={4} wrap="nowrap" align="flex-start">
                    <MdVpnKey
                        size={14}
                        style={{
                            marginTop: 2,
                            flexShrink: 0,
                            color: "var(--mantine-color-yellow-6)",
                        }}
                    />
                    <Text
                        size="xs"
                        c="dimmed"
                        lineClamp={2}
                        className="wrapped-text"
                    >
                        Add the webhook secret from{" "}
                        {provider?.displayName ?? "the provider"} to start
                        receiving data.
                    </Text>
                </Group>
            )}
        </Stack>
    );

    const secretButton = (
        <Tooltip label={secretTooltip} withArrow>
            <ActionIcon
                variant={needsSecret ? "filled" : "outline"}
                color="yellow"
                size="lg"
                onClick={onChangeSecret}
                aria-label={`${secretTooltip} for ${target.trackerName}`}
            >
                <MdVpnKey size={16} />
            </ActionIcon>
        </Tooltip>
    );

    const syncButton = (
        <Tooltip label="Check for new data now" withArrow>
            <ActionIcon
                variant="outline"
                color={theme.primaryColor}
                size="lg"
                loading={syncing}
                onClick={onSyncNow}
                aria-label={`Sync ${target.trackerName} now`}
            >
                <FiRefreshCw size={16} />
            </ActionIcon>
        </Tooltip>
    );

    const editButton = (
        <Tooltip label="Edit mapping" withArrow>
            <ActionIcon
                variant="outline"
                color="green"
                size="lg"
                onClick={onEdit}
                aria-label={`Edit mapping for ${target.trackerName}`}
            >
                <MdEdit size={16} />
            </ActionIcon>
        </Tooltip>
    );

    if (!isMobile) {
        return (
            <>
                {first && <Divider />}
                <Group
                    gap="md"
                    wrap="nowrap"
                    justify="space-between"
                    align="center"
                    py="sm"
                >
                    {info}
                    <Group gap="xs" wrap="nowrap">
                        {isPush ? secretButton : syncButton}
                        {editButton}
                        <Menu shadow="md" position="bottom-end" withinPortal>
                            <Menu.Target>
                                <ActionIcon
                                    variant="outline"
                                    color="gray"
                                    size="lg"
                                    aria-label={`More actions for ${target.trackerName}`}
                                >
                                    <FiMoreVertical size={16} />
                                </ActionIcon>
                            </Menu.Target>
                            <Menu.Dropdown>
                                {!isPush && (
                                    <Menu.Item
                                        leftSection={<MdHistory size={16} />}
                                        disabled={syncing}
                                        onClick={onResync}
                                    >
                                        Re-import all data
                                    </Menu.Item>
                                )}
                                <Menu.Item
                                    color="red"
                                    leftSection={<MdDelete size={16} />}
                                    onClick={onDelete}
                                >
                                    Stop importing
                                </Menu.Item>
                            </Menu.Dropdown>
                        </Menu>
                    </Group>
                </Group>
                <Divider />
            </>
        );
    }

    return (
        <Paper withBorder radius="sm" p="sm">
            <Stack gap="sm">
                {info}

                <Group gap="xs" wrap="nowrap" justify="flex-end">
                    {isPush ? (
                        <Tooltip label={secretTooltip} withArrow>
                            <ActionIcon
                                variant={needsSecret ? "filled" : "outline"}
                                color="yellow"
                                size="lg"
                                onClick={onChangeSecret}
                                aria-label={`${secretTooltip} for ${target.trackerName}`}
                            >
                                <MdVpnKey size={16} />
                            </ActionIcon>
                        </Tooltip>
                    ) : (
                        <>
                            <Tooltip label="Check for new data now" withArrow>
                                <ActionIcon
                                    variant="outline"
                                    color={theme.primaryColor}
                                    size="lg"
                                    loading={syncing}
                                    onClick={onSyncNow}
                                    aria-label={`Sync ${target.trackerName} now`}
                                >
                                    <FiRefreshCw size={16} />
                                </ActionIcon>
                            </Tooltip>
                            {/* Unlike sync, this re-imports records skipped by earlier syncs (e.g. a mapping added later). */}
                            <Tooltip label="Re-import all data" withArrow>
                                <ActionIcon
                                    variant="outline"
                                    color={theme.primaryColor}
                                    size="lg"
                                    disabled={syncing}
                                    onClick={onResync}
                                    aria-label={`Re-import all data for ${target.trackerName}`}
                                >
                                    <MdHistory size={16} />
                                </ActionIcon>
                            </Tooltip>
                        </>
                    )}
                    <Tooltip label="Edit mapping" withArrow>
                        <ActionIcon
                            variant="outline"
                            color="green"
                            size="lg"
                            onClick={onEdit}
                            aria-label={`Edit mapping for ${target.trackerName}`}
                        >
                            <MdEdit size={16} />
                        </ActionIcon>
                    </Tooltip>
                    <Tooltip label="Stop importing" withArrow>
                        <ActionIcon
                            variant="outline"
                            color="red"
                            size="lg"
                            onClick={onDelete}
                            aria-label={`Stop importing into ${target.trackerName}`}
                        >
                            <MdDelete size={16} />
                        </ActionIcon>
                    </Tooltip>
                </Group>
            </Stack>
        </Paper>
    );
}

function statusColor(target: IntegrationTargetDto) {
    if (target.lastSyncStatus === "Error") return "red";
    if (!target.isEnabled || target.lastSyncStatus === "Never") return "gray";
    return "green";
}

function summarise(target: IntegrationTargetDto) {
    const count = target.mappings.length;

    return [
        titleCase(target.resourceType),
        `${count} ${count === 1 ? "field" : "fields"} mapped`,
        status(target),
    ].join(" · ");
}

function status(target: IntegrationTargetDto) {
    const when = relative(target.lastSyncedAt);

    if (target.lastSyncStatus === "Error") {
        return when ? `failed ${when}` : "failed";
    }

    if (target.lastSyncStatus === "Never" || !when) {
        return target.mode === "Push"
            ? "waiting for first delivery"
            : "not synced yet";
    }

    return `updated ${when}`;
}

function titleCase(value: string) {
    return value.charAt(0).toUpperCase() + value.slice(1);
}

const relative = relativeTime;
