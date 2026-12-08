import { createContext } from "react";

export type WidgetSurface = "panel" | "bare" | "emphasized";

/** Set by the dashboard around a placement; anything outside a board reads "panel". */
export const WidgetSurfaceContext = createContext<WidgetSurface>("panel");
