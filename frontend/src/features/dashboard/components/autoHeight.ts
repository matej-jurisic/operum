import { createContext, useContext, useEffect, useRef } from "react";

/** Set around a widget sized to its content; receives the pixel height its cell needs. */
export const AutoHeightContext = createContext<((px: number) => void) | null>(null);

/** Attach `bodyRef` to the card's scrolling body and `contentRef` to the element inside it
    holding the content. The cell needs its current height, minus the body's, plus the
    content's natural height. */
export function useAutoHeight<
    B extends HTMLElement = HTMLDivElement,
    C extends HTMLElement = HTMLDivElement,
>() {
    const report = useContext(AutoHeightContext);
    const bodyRef = useRef<B>(null);
    const contentRef = useRef<C>(null);

    useEffect(() => {
        const body = bodyRef.current;
        const content = contentRef.current;
        const cell = body?.closest<HTMLElement>(".dashboard-widget");
        if (!report || !body || !content || !cell) return;

        const measure = () =>
            report(cell.offsetHeight - body.offsetHeight + content.offsetHeight);
        const observer = new ResizeObserver(measure);
        observer.observe(content);
        observer.observe(cell);
        return () => observer.disconnect();
    }, [report]);

    return { bodyRef, contentRef };
}
