import { MantineProvider, v8CssVariablesResolver } from "@mantine/core";
import { Notifications } from "@mantine/notifications";
import { observer } from "mobx-react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import App from "./App.tsx";
import "./index.css";
import { LoadingProvider } from "./shared/context/LoadingContext.tsx";
import navigationStore from "./shared/stores/NavigationStore.ts";
import { theme } from "./theme.ts";

// A dashboard can force its own color scheme while it's open; clearing it falls back to the user's choice.
const ThemedRoot = observer(() => (
    <MantineProvider
        theme={theme}
        cssVariablesResolver={v8CssVariablesResolver}
        forceColorScheme={navigationStore.boardChrome?.colorScheme}
    >
        <Notifications position="bottom-right" pauseResetOnHover="notification" />
        <App />
    </MantineProvider>
));

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <LoadingProvider>
            <ThemedRoot />
        </LoadingProvider>
    </StrictMode>,
);
