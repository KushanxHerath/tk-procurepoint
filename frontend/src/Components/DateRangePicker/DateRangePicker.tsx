import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import type { CSSProperties, MouseEvent, SyntheticEvent } from "react";
import { createPortal } from "react-dom";
import "./DateRangePicker.css";

/* =====================================================================
 * Public API
 * ===================================================================== */

export type DateRangeType = "all" | "single" | "range";

export interface DateRangeValue {
    type: DateRangeType;
    /** null for "all". For "single", start === end. */
    start: Date | null;
    end: Date | null;
}

/** The default value: "All Time". Use it as the initial state. */
export const ALL_TIME: DateRangeValue = { type: "all", start: null, end: null };

export interface DateRangePickerProps {
    /** Controlled value. Start with ALL_TIME. */
    value: DateRangeValue;
    /** Called on Apply / All Time / outside click, and only when the value actually changed. */
    onChange: (value: DateRangeValue) => void;
    className?: string;
    disabled?: boolean;
    id?: string;
}

/**
 * Formats a Date as YYYY-MM-DD using the LOCAL calendar date.
 * Do not use date.toISOString() for this: it converts to UTC and can shift the day.
 */
export function formatISODate(date: Date): string {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/* =====================================================================
 * Helpers (no date library needed)
 * ===================================================================== */

const MONTHS = [
    "JAN",
    "FEB",
    "MAR",
    "APR",
    "MAY",
    "JUN",
    "JUL",
    "AUG",
    "SEP",
    "OCT",
    "NOV",
    "DEC",
];
const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];
const MIN_YEAR = 2026;
const GAP = 6; // space between input and popup
const MARGIN = 8; // space between popup and viewport edge

type Draft = { start: Date | null; end: Date | null };
type View = { year: number; month: number };
type Pos = { left: number; top?: number; bottom?: number };

const pad = (n: number) => String(n).padStart(2, "0");
const startOfDay = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate());
const sameDay = (a: Date, b: Date) =>
    startOfDay(a).getTime() === startOfDay(b).getTime();
const sameDateOrNull = (a: Date | null, b: Date | null) =>
    a === null || b === null ? a === b : sameDay(a, b);
const getMaxYear = () => Math.max(new Date().getFullYear(), MIN_YEAR);

const formatDisplay = (d: Date) =>
    `${pad(d.getFullYear() % 100)} ${MONTHS[d.getMonth()]} ${pad(d.getDate())}`;

function toDraft(v: DateRangeValue): Draft {
    if (v.type === "all" || !v.start) return { start: null, end: null };
    const start = startOfDay(v.start);
    if (v.type === "single") return { start, end: start };
    return { start, end: startOfDay(v.end ?? v.start) };
}

function draftToValue(d: Draft): DateRangeValue {
    if (!d.start) return ALL_TIME;
    if (!d.end || sameDay(d.start, d.end)) {
        return {
            type: "single",
            start: new Date(d.start),
            end: new Date(d.start),
        };
    }
    const [a, b] = d.start <= d.end ? [d.start, d.end] : [d.end, d.start];
    return { type: "range", start: new Date(a), end: new Date(b) };
}

function draftText(d: Draft): string {
    if (!d.start) return "All Time";
    if (!d.end) return `${formatDisplay(d.start)} - `; // waiting for the end date
    if (sameDay(d.start, d.end)) return formatDisplay(d.start);
    return `${formatDisplay(d.start)} - ${formatDisplay(d.end)}`;
}

const isSameValue = (a: DateRangeValue, b: DateRangeValue) =>
    a.type === b.type &&
    sameDateOrNull(a.start, b.start) &&
    sameDateOrNull(a.end, b.end);

/** Monday-first grid that always starts on a Monday and ends on a Sunday. */
function buildGrid(year: number, month: number): Date[] {
    const offset = (new Date(year, month, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const total = Math.ceil((offset + daysInMonth) / 7) * 7;
    return Array.from(
        { length: total },
        (_, i) => new Date(year, month, 1 - offset + i),
    );
}

/* =====================================================================
 * Small presentational pieces
 * ===================================================================== */

function Chevron({ dir }: { dir: "left" | "right" }) {
    return (
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
            <path
                d={dir === "left" ? "M7.5 2 3.5 6l4 4" : "M4.5 2l4 4-4 4"}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

interface MenuProps {
    items: { value: number; label: string }[];
    selected: number;
    onPick: (value: number) => void;
}

/** Scrollable list that opens with the current item centred. */
function Menu({ items, selected, onPick }: MenuProps) {
    const listRef = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const list = listRef.current;
        const active = list?.querySelector<HTMLElement>('[data-active="true"]');
        if (list && active) {
            list.scrollTop =
                active.offsetTop -
                (list.clientHeight - active.offsetHeight) / 2;
        }
    }, []);

    return (
        <div className="drp-menu" role="listbox" ref={listRef}>
            {items.map((item) => {
                const active = item.value === selected;
                return (
                    <button
                        key={item.value}
                        type="button"
                        role="option"
                        aria-selected={active}
                        data-active={active}
                        className={`drp-option${active ? " drp-option--active" : ""}`}
                        onClick={() => onPick(item.value)}
                    >
                        {item.label}
                    </button>
                );
            })}
        </div>
    );
}

/* =====================================================================
 * Component
 * ===================================================================== */

export function DateRangePicker({
    value,
    onChange,
    className,
    disabled = false,
    id,
}: DateRangePickerProps) {
    const maxYear = useMemo(getMaxYear, []);
    const minDate = useMemo(() => new Date(MIN_YEAR, 0, 1), []);
    const maxDate = useMemo(() => new Date(maxYear, 11, 31), [maxYear]);

    const inputRef = useRef<HTMLInputElement>(null);
    const popupRef = useRef<HTMLDivElement>(null);

    const [open, setOpen] = useState(false);
    const [draft, setDraft] = useState<Draft>({ start: null, end: null }); // uncommitted selection
    const [hover, setHover] = useState<Date | null>(null);
    const [view, setView] = useState<View>({ year: MIN_YEAR, month: 0 });
    const [menu, setMenu] = useState<"month" | "year" | null>(null);
    const [pos, setPos] = useState<Pos | null>(null);

    /* ---------- open / close ---------- */

    const openPicker = () => {
        if (disabled) return;
        const next = toDraft(value);
        const anchor = startOfDay(next.start ?? new Date());
        setDraft(next);
        setHover(null);
        setMenu(null);
        setPos(null);
        setView(
            anchor < minDate
                ? { year: MIN_YEAR, month: 0 }
                : anchor > maxDate
                  ? { year: maxYear, month: 11 }
                  : { year: anchor.getFullYear(), month: anchor.getMonth() },
        );
        setOpen(true);
    };

    const applyAndClose = () => {
        const next = draftToValue(draft);
        setOpen(false);
        if (!isSameValue(next, value)) onChange(next);
    };

    const cancel = () => setOpen(false);

    const chooseAllTime = () => {
        setOpen(false);
        if (value.type !== "all") onChange(ALL_TIME);
    };

    /* ---------- selection ---------- */

    const handleDayClick = (date: Date) => {
        setDraft((prev) => {
            if (prev.start && !prev.end) {
                // second click: finish the range (swap if the user went backwards)
                return date < prev.start
                    ? { start: date, end: prev.start }
                    : { start: prev.start, end: date };
            }
            // first click, or a click after a finished range: start over
            return { start: date, end: null };
        });
        setHover(null);
        if (
            date.getMonth() !== view.month ||
            date.getFullYear() !== view.year
        ) {
            setView({ year: date.getFullYear(), month: date.getMonth() });
        }
    };

    /* ---------- month navigation ---------- */

    const shiftMonth = (delta: number) =>
        setView((v) => {
            const d = new Date(v.year, v.month + delta, 1);
            return { year: d.getFullYear(), month: d.getMonth() };
        });

    const canPrev = view.year > MIN_YEAR || view.month > 0;
    const canNext = view.year < maxYear || view.month < 11;

    /* ---------- popup positioning (below the input, flips above if needed) ---------- */

    const updatePosition = useCallback(() => {
        const input = inputRef.current;
        const popup = popupRef.current;
        if (!input || !popup) return;

        const rect = input.getBoundingClientRect();
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const spaceBelow = vh - rect.bottom - GAP - MARGIN;
        const spaceAbove = rect.top - GAP - MARGIN;
        const flip = popup.offsetHeight > spaceBelow && spaceAbove > spaceBelow;
        const left = Math.max(
            MARGIN,
            Math.min(rect.left, vw - popup.offsetWidth - MARGIN),
        );
        const next: Pos = flip
            ? { left, bottom: vh - rect.top + GAP }
            : { left, top: rect.bottom + GAP };

        setPos((prev) =>
            prev &&
            prev.left === next.left &&
            prev.top === next.top &&
            prev.bottom === next.bottom
                ? prev
                : next,
        );
    }, []);

    // The number of week rows changes with the month, so re-measure when the view changes.
    useLayoutEffect(() => {
        if (open) updatePosition();
    }, [open, view.year, view.month, updatePosition]);

    useEffect(() => {
        if (!open) return;
        window.addEventListener("resize", updatePosition);
        window.addEventListener("scroll", updatePosition, true);
        return () => {
            window.removeEventListener("resize", updatePosition);
            window.removeEventListener("scroll", updatePosition, true);
        };
    }, [open, updatePosition]);

    /* ---------- derived render data ---------- */

    const grid = useMemo(
        () => buildGrid(view.year, view.month),
        [view.year, view.month],
    );
    const years = useMemo(
        () =>
            Array.from(
                { length: maxYear - MIN_YEAR + 1 },
                (_, i) => maxYear - i,
            ),
        [maxYear],
    );

    const { start, end } = draft;
    const pending = !!start && !end;
    const startT = start ? start.getTime() : null;
    const endT = end ? end.getTime() : null;
    const startInView =
        !!start &&
        start.getFullYear() === view.year &&
        start.getMonth() === view.month;

    let previewLo: number | null = null;
    let previewHi: number | null = null;
    if (pending && startT !== null && hover) {
        previewLo = Math.min(startT, hover.getTime());
        previewHi = Math.max(startT, hover.getTime());
    }

    const dayClass = (date: Date, inMonth: boolean) => {
        const t = date.getTime();
        const classes = ["drp-day"];
        if (!inMonth) classes.push("drp-day--outside");

        if (startT !== null && endT !== null) {
            if (t >= startT && t <= endT) classes.push("drp-day--selected");
        } else if (pending && startT !== null) {
            if (inMonth && t === startT) classes.push("drp-day--selected");
            else if (
                previewLo !== null &&
                previewHi !== null &&
                t >= previewLo &&
                t <= previewHi
            ) {
                classes.push("drp-day--preview");
            }
        }

        // Start date lives in another month: show a border-only echo on the same day number.
        if (
            start &&
            !startInView &&
            inMonth &&
            date.getDate() === start.getDate()
        ) {
            classes.push("drp-day--marker");
        }
        return classes.join(" ");
    };

    /* ---------- layer events: nothing may leak to the page underneath ---------- */

    const stop = (e: SyntheticEvent) => e.stopPropagation();
    const onLayerClick = (e: MouseEvent<HTMLDivElement>) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) applyAndClose(); // click landed on the transparent backdrop
    };

    const popupStyle: CSSProperties = pos
        ? { left: pos.left, top: pos.top, bottom: pos.bottom }
        : { visibility: "hidden", left: 0, top: 0 };

    /* ---------- render ---------- */

    return (
        <div className={`drp${className ? ` ${className}` : ""}`}>
            <input
                ref={inputRef}
                id={id}
                type="text"
                readOnly
                autoComplete="off"
                disabled={disabled}
                className={`drp-input${open ? " drp-input--open" : ""}`}
                value={open ? draftText(draft) : draftText(toDraft(value))}
                aria-haspopup="dialog"
                aria-expanded={open}
                onClick={openPicker}
            />

            {open &&
                createPortal(
                    <div
                        className="drp-layer"
                        onClick={onLayerClick}
                        onMouseDown={stop}
                        onPointerDown={stop}
                        onTouchStart={stop}
                    >
                        <div
                            className="drp-popup"
                            ref={popupRef}
                            style={popupStyle}
                            role="dialog"
                            aria-label="Select date range"
                        >
                            <button
                                type="button"
                                className="drp-all"
                                onClick={chooseAllTime}
                            >
                                All Time
                            </button>

                            <div className="drp-header">
                                <button
                                    type="button"
                                    className="drp-nav"
                                    aria-label="Previous month"
                                    disabled={!canPrev}
                                    onClick={() => shiftMonth(-1)}
                                >
                                    <Chevron dir="left" />
                                </button>

                                <div className="drp-selectors">
                                    <div className="drp-select">
                                        <button
                                            type="button"
                                            className="drp-pill"
                                            aria-expanded={menu === "month"}
                                            onClick={() =>
                                                setMenu((m) =>
                                                    m === "month"
                                                        ? null
                                                        : "month",
                                                )
                                            }
                                        >
                                            {MONTHS[view.month]}
                                        </button>
                                        {menu === "month" && (
                                            <Menu
                                                items={MONTHS.map(
                                                    (label, value) => ({
                                                        value,
                                                        label,
                                                    }),
                                                )}
                                                selected={view.month}
                                                onPick={(month) => {
                                                    setView((v) => ({
                                                        ...v,
                                                        month,
                                                    }));
                                                    setMenu(null);
                                                }}
                                            />
                                        )}
                                    </div>

                                    <div className="drp-select">
                                        <button
                                            type="button"
                                            className="drp-pill"
                                            aria-expanded={menu === "year"}
                                            onClick={() =>
                                                setMenu((m) =>
                                                    m === "year"
                                                        ? null
                                                        : "year",
                                                )
                                            }
                                        >
                                            {view.year}
                                        </button>
                                        {menu === "year" && (
                                            <Menu
                                                items={years.map((y) => ({
                                                    value: y,
                                                    label: String(y),
                                                }))}
                                                selected={view.year}
                                                onPick={(year) => {
                                                    setView((v) => ({
                                                        ...v,
                                                        year,
                                                    }));
                                                    setMenu(null);
                                                }}
                                            />
                                        )}
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    className="drp-nav"
                                    aria-label="Next month"
                                    disabled={!canNext}
                                    onClick={() => shiftMonth(1)}
                                >
                                    <Chevron dir="right" />
                                </button>
                            </div>

                            <div className="drp-weekdays" aria-hidden="true">
                                {WEEKDAYS.map((w, i) => (
                                    <span key={i} className="drp-weekday">
                                        {w}
                                    </span>
                                ))}
                            </div>

                            <div
                                className="drp-grid"
                                onMouseLeave={() => setHover(null)}
                            >
                                {grid.map((date) => {
                                    const inMonth =
                                        date.getMonth() === view.month;
                                    const outOfLimits =
                                        date < minDate || date > maxDate;
                                    return (
                                        <button
                                            key={date.getTime()}
                                            type="button"
                                            className={dayClass(date, inMonth)}
                                            disabled={outOfLimits}
                                            aria-label={date.toDateString()}
                                            onClick={() => handleDayClick(date)}
                                            onMouseEnter={() => {
                                                if (pending && !outOfLimits)
                                                    setHover(date);
                                            }}
                                        >
                                            {pad(date.getDate())}
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="drp-footer">
                                <button
                                    type="button"
                                    className="drp-btn drp-btn--cancel"
                                    onClick={cancel}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    className="drp-btn drp-btn--apply"
                                    onClick={applyAndClose}
                                >
                                    Apply
                                </button>
                            </div>
                        </div>
                    </div>,
                    document.body,
                )}
        </div>
    );
}

export default DateRangePicker;
