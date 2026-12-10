import {
    Container,
    Group,
    Stack,
    Tabs,
    Title,
    useMantineTheme,
} from "@mantine/core";
import { useDocumentTitle } from "../../../shared/hooks/useDocumentTitle";
import { useMediaQuery } from "@mantine/hooks";
import { CiAlignBottom, CiBoxList, CiGrid41, CiUser } from "react-icons/ci";
import { PiDatabaseThin } from "react-icons/pi";
import { useLocation, useNavigate } from "react-router-dom";
import SidebarBurger from "../../../shared/components/navigation/SidebarBurger";
import Trackers from "../../trackers/components/Trackers";
import Users from "../../users/components/Users";
import AdminDashboards from "../components/AdminDashboards";
import AdminStats from "../components/AdminStats";
import AdminTrackers from "../components/AdminTrackers";

export default function AdminPanel() {
    useDocumentTitle("Admin");
    const location = useLocation();
    const navigate = useNavigate();
    const currentTab = location.pathname.split("/").pop() || "overview";
    const theme = useMantineTheme();
    const isMobile = useMediaQuery("(max-width: 48em)");

    return (
        <>
            <Stack h="100%" gap="md">
                <Group gap="sm" wrap="nowrap">
                    <SidebarBurger />
                    <Title c={theme.primaryColor} order={2}>
                        Admin panel
                    </Title>
                </Group>
                <Stack flex="1" mih={0}>
                    <Tabs
                        variant="default"
                        keepMounted={false}
                        value={currentTab}
                        onChange={(value) => navigate(`/admin-panel/${value}`)}
                        h="100%"
                    >
                        <Tabs.List style={{ flexWrap: "nowrap" }}>
                            <Tabs.Tab
                                px={isMobile ? "xs" : undefined}
                                value="overview"
                                leftSection={
                                    isMobile ? (
                                        <CiAlignBottom size={20} />
                                    ) : undefined
                                }
                            >
                                {(!isMobile || currentTab === "overview") &&
                                    "Overview"}
                            </Tabs.Tab>
                            <Tabs.Tab
                                px={isMobile ? "xs" : undefined}
                                value="users"
                                leftSection={
                                    isMobile ? <CiUser size={20} /> : undefined
                                }
                            >
                                {(!isMobile || currentTab === "users") &&
                                    "Users"}
                            </Tabs.Tab>
                            <Tabs.Tab
                                px={isMobile ? "xs" : undefined}
                                value="trackers"
                                leftSection={
                                    isMobile ? (
                                        <PiDatabaseThin size={20} />
                                    ) : undefined
                                }
                            >
                                {(!isMobile || currentTab === "trackers") &&
                                    "Trackers"}
                            </Tabs.Tab>
                            <Tabs.Tab
                                px={isMobile ? "xs" : undefined}
                                value="dashboards"
                                leftSection={
                                    isMobile ? (
                                        <CiGrid41 size={20} />
                                    ) : undefined
                                }
                            >
                                {(!isMobile || currentTab === "dashboards") &&
                                    "Dashboards"}
                            </Tabs.Tab>
                            <Tabs.Tab
                                px={isMobile ? "xs" : undefined}
                                value="templates"
                                leftSection={
                                    isMobile ? (
                                        <CiBoxList size={20} />
                                    ) : undefined
                                }
                            >
                                {(!isMobile || currentTab === "templates") &&
                                    "Templates"}
                            </Tabs.Tab>
                        </Tabs.List>

                        <Container
                            fluid
                            flex={1}
                            w="100%"
                            py="md"
                            px={0}
                            mih={0}
                        >
                            <Tabs.Panel value="overview" h="100%">
                                <AdminStats />
                            </Tabs.Panel>
                            <Tabs.Panel value="users" h="100%">
                                <Users />
                            </Tabs.Panel>
                            <Tabs.Panel value="trackers" h="100%">
                                <AdminTrackers />
                            </Tabs.Panel>
                            <Tabs.Panel value="dashboards" h="100%">
                                <AdminDashboards />
                            </Tabs.Panel>
                            <Tabs.Panel value="templates" h="100%">
                                <Trackers isTemplates />
                            </Tabs.Panel>
                        </Container>
                    </Tabs>
                </Stack>
            </Stack>
        </>
    );
}
