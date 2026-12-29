import { useMemo, useState } from "react";
import {
    AlertTriangle,
    BarChart3,
    BookOpen,
    Clock,
    CreditCard,
    Droplets,
    FileText,
    Info,
    Keyboard,
    Lightbulb,
    Package,
    Printer,
    Search,
    ShieldCheck,
    ShoppingCart,
    Users,
} from "lucide-react";
import { useAuthStore } from "../../../stores/authStore";
import { usePermissionStore } from "../../../stores/permissionStore";
import "./Documentation.css";

interface DocSection {
    id: string;
    title: string;
    icon: React.ReactNode;
    keywords: string;
    render: () => React.ReactNode;
}

function Documentation() {
    const userRole = useAuthStore((state) => state.user?.role) ?? "Cashier";
    const isOwner = userRole === "Owner";
    const can = usePermissionStore((state) => state.can);

    const [searchQuery, setSearchQuery] = useState("");
    const [activeId, setActiveId] = useState<string>("getting-started");

    const sections = useMemo<DocSection[]>(() => {
        const list: DocSection[] = [
            {
                id: "getting-started",
                title: "Getting Started",
                icon: <BookOpen size={15} />,
                keywords: "login password navigation tabs sinhala profile",
                render: () => (
                    <>
                        <h2 className="docs-section-title">
                            <BookOpen size={20} />
                            <span>Getting Started ({userRole} Guide)</span>
                        </h2>
                        <p className="docs-p">
                            Welcome to <strong>TK ProcurePoint</strong>. This
                            manual only shows the pages and actions currently
                            enabled for your <strong>{userRole}</strong> account.
                        </p>
                        <ul className="docs-list">
                            <li>
                                On the Login screen, type your username and
                                press <kbd className="docs-kbd">Enter</kbd> to
                                jump straight to the password box. Press{" "}
                                <kbd className="docs-kbd">Enter</kbd> again to
                                sign in.
                            </li>
                            <li>
                                Click your name/avatar at the top right to open{" "}
                                <span className="docs-highlight">Profile</span>{" "}
                                (update avatar, name, or password) or{" "}
                                <span className="docs-highlight">Logout</span>.
                            </li>
                            <li>
                                Use the Sinhala / Singlish search everywhere:
                                for example, typing <code>rabar</code> or{" "}
                                <code>rubber</code> finds{" "}
                                <strong>Rubber | රබර්</strong>, and typing{" "}
                                <code>kiri</code> finds{" "}
                                <strong>Rubber Latex | රබර් කිරි</strong>.
                            </li>
                        </ul>
                        <div className="docs-callout docs-callout--tip">
                            <Lightbulb size={18} style={{ flexShrink: 0 }} />
                            <div>
                                <strong>Tip:</strong> The top-right indicator
                                shows <strong>Printing Client Ready</strong>{" "}
                                when QZ Tray is connected for direct silent
                                receipt printing, or{" "}
                                <strong>Printing Client Offline</strong> when
                                the browser print dialog will be used instead.
                            </div>
                        </div>
                    </>
                ),
            },
            {
                id: "pob-billing",
                title: "POB & Creating Bills",
                icon: <ShoppingCart size={15} />,
                keywords: "pob billing invoice cash credit supplier pay issue print",
                render: () => (
                    <>
                        <h2 className="docs-section-title">
                            <ShoppingCart size={20} />
                            <span>
                                POB — Creating Bills (බිල්පත් නිකුත් කිරීම)
                            </span>
                        </h2>
                        <p className="docs-p">
                            Use the <strong>POB</strong> tab to record raw
                            material purchases from suppliers (සැපයුම්කරුවන්).
                        </p>

                        <div className="docs-mockup">
                            <div className="docs-mockup-bar">
                                <span>POB Header Bar Preview</span>
                                <span>Keyboard-first workflow</span>
                            </div>
                            <div className="docs-mockup-body">
                                <div className="docs-mock-row">
                                    <span className="docs-mock-pill mono">
                                        Invoice ID: 281226-ab1cd
                                    </span>
                                    <span className="docs-mock-pill">
                                        Supplier: Kamal Perera
                                    </span>
                                    <span className="docs-mock-pill--amber docs-mock-pill">
                                        Purchase Type: Cash / Credit
                                    </span>
                                    <span style={{ flexGrow: 1 }} />
                                    <span className="docs-mock-pill">
                                        Save as Draft
                                    </span>
                                    <span className="docs-mock-pill--orange docs-mock-pill">
                                        Pay &amp; Print / Issue &amp; Print
                                    </span>
                                </div>
                                <span className="docs-mock-note">
                                    Select an Item → enter Qty (ප්‍රමාණය) →
                                    verify Billed U.Price (ඒකක මිල) → press
                                    Enter to move to the next row.
                                </span>
                            </div>
                        </div>

                        <ul className="docs-list">
                            {can("issueCashPurchase") && (
                                <li>
                                    <strong>
                                        Cash Purchase (අත්පිට මිලදී ගැනීම):
                                    </strong>{" "}
                                    Paid immediately on the spot. Pressing{" "}
                                    <span className="docs-highlight">
                                        Pay &amp; Print
                                    </span>{" "}
                                    records it in Purchase History and prints
                                    the receipt with{" "}
                                    <strong>Payment Status: PAID</strong>.
                                </li>
                            )}
                            <li>
                                <strong>
                                    Credit Purchase (ණයට මිලදී ගැනීම):
                                </strong>{" "}
                                Goods are received now and paid later. Select{" "}
                                <span className="docs-highlight">Credit</span>{" "}
                                under <strong>Purchase Type</strong>. A real
                                supplier is required (cannot be <em>Unknown</em>
                                ), and only credit-purchasable items (e.g.{" "}
                                <em>Rubber (රබර්)</em>,{" "}
                                <em>Rubber Latex (රබර් කිරි)</em>) can be added.
                                Pressing{" "}
                                <span className="docs-highlight">
                                    Issue &amp; Print
                                </span>{" "}
                                prints a slip marked{" "}
                                <strong>CREDIT PURCHASE</strong>.
                            </li>
                            <li>
                                Clicking any Qty or Billed U.Price input once
                                highlights the whole number so you can type the
                                new value immediately.
                            </li>
                            <li>
                                If a Billed U.Price turns{" "}
                                <strong style={{ color: "#dc2626" }}>
                                    red
                                </strong>
                                , it is outside the allowed Min/Max range
                                (hover or focus to see the blue/red tooltip).
                            </li>
                        </ul>

                        <div className="docs-callout docs-callout--important">
                            <Info size={18} style={{ flexShrink: 0 }} />
                            <div>
                                <strong>Switching Cash → Credit:</strong> If
                                Cash-only items (like{" "}
                                <em>Arecanut (පුවක්)</em> or{" "}
                                <em>Coconut Midrib (පොල් ඉරටු)</em>) are already
                                on the bill, a popup lets you move those items
                                to a separate Draft Bill, remove them, or stay
                                on Cash.
                            </div>
                        </div>

                        <table className="docs-table">
                            <thead>
                                <tr>
                                    <th style={{ width: "160px" }}>Shortcut</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td>
                                        <kbd className="docs-kbd">Enter</kbd>
                                    </td>
                                    <td>
                                        Advance from Qty → Billed U.Price → Next
                                        row Item dropdown
                                    </td>
                                </tr>
                                <tr>
                                    <td>
                                        <kbd className="docs-kbd">
                                            Shift + Enter
                                        </kbd>
                                    </td>
                                    <td>
                                        Trigger <strong>Pay &amp; Print</strong>{" "}
                                        / <strong>Issue &amp; Print</strong>
                                    </td>
                                </tr>
                                <tr>
                                    <td>
                                        <kbd className="docs-kbd">Alt + S</kbd>
                                    </td>
                                    <td>Focus Supplier dropdown</td>
                                </tr>
                                <tr>
                                    <td>
                                        <kbd className="docs-kbd">Alt + D</kbd>
                                    </td>
                                    <td>Save / Update Draft Bill</td>
                                </tr>
                                <tr>
                                    <td>
                                        <kbd className="docs-kbd">Alt + N</kbd>
                                    </td>
                                    <td>Create New Bill</td>
                                </tr>
                            </tbody>
                        </table>
                    </>
                ),
            },
            {
                id: "rubber-latex",
                title: "Rubber Latex (රබර් කිරි)",
                icon: <Droplets size={15} />,
                keywords: "latex rubber metrolac gross tare dry mass drc කිට් කිරි",
                render: () => (
                    <>
                        <h2 className="docs-section-title">
                            <Droplets size={20} />
                            <span>
                                Weighing Rubber Latex (රබර් කිරි කිරා බැලීම)
                            </span>
                        </h2>
                        <p className="docs-p">
                            <strong>Rubber Latex | රබර් කිරි</strong> is a
                            parametric item priced by{" "}
                            <strong>Total Dry Mass (වියළි බර)</strong>. When
                            selected in POB, the parameter window opens
                            automatically:
                        </p>

                        <div className="docs-mockup">
                            <div className="docs-mockup-bar">
                                <span>Rubber Latex Parameter Form</span>
                                <span>Auto-calculates Dry Mass</span>
                            </div>
                            <div className="docs-mockup-body">
                                <div className="docs-mock-row">
                                    <span className="docs-mock-pill mono">
                                        Gross Weight (මුළු බර): 20.00 kg
                                    </span>
                                    <span className="docs-mock-pill mono">
                                        Tare Weight (භාජනයේ බර): 1.30 kg
                                    </span>
                                    <span className="docs-mock-pill--green docs-mock-pill mono">
                                        Latex Mass (ශුද්ධ කිරි බර): 18.70 kg
                                    </span>
                                </div>
                                <div className="docs-mock-row">
                                    <span className="docs-mock-pill">
                                        Metrolac (මෙට්‍රොලැක්): 150 (DRC 0.34)
                                    </span>
                                    <span className="docs-mock-pill--amber docs-mock-pill mono">
                                        Dry Mass (වියළි බර): 6.35 kg
                                    </span>
                                </div>
                            </div>
                        </div>

                        <ul className="docs-list">
                            <li>
                                <strong>Gross Weight (මුළු බර):</strong> Total
                                weight of the latex together with the
                                bucket/can (කෑන් / බාල්දිය).
                            </li>
                            <li>
                                <strong>Tare Weight (භාජනයේ බර):</strong>{" "}
                                Starts <strong>blank</strong> on purpose so it
                                is never forgotten. Press{" "}
                                <kbd className="docs-kbd">Enter</kbd> to skip
                                temporarily while saving a draft, or type{" "}
                                <code>0</code> explicitly if pre-tared.
                            </li>
                            <li>
                                <strong>
                                    Metrolac Reading (මෙට්‍රොලැක් අගය):
                                </strong>{" "}
                                Pick from <code>150</code> down to{" "}
                                <code>70</code>. Total Dry Mass is automatically
                                multiplied by the DRC factor.
                            </li>
                            <li>
                                <strong>Saving While Waiting:</strong> You can
                                enter Gross &amp; Tare weights now, save the
                                bill as a <strong>Draft Bill</strong>, serve
                                another supplier, and come back later to enter
                                the Metrolac reading!
                            </li>
                        </ul>

                        <div className="docs-callout docs-callout--warning">
                            <AlertTriangle size={18} style={{ flexShrink: 0 }} />
                            <div>
                                <strong>Warning:</strong> Issuing the final
                                receipt is blocked until both{" "}
                                <strong>Tare Weight</strong> and{" "}
                                <strong>Metrolac Reading</strong> have been
                                entered intentionally.
                            </div>
                        </div>
                    </>
                ),
            },
            {
                id: "draft-bills",
                title: "Draft Bills (කෙටුම්පත්)",
                icon: <FileText size={15} />,
                keywords: "draft bills pending save resume delete",
                render: () => (
                    <>
                        <h2 className="docs-section-title">
                            <FileText size={20} />
                            <span>Draft Bills (තාවකාලික බිල්පත්)</span>
                        </h2>
                        <ul className="docs-list">
                            <li>
                                Unfinished Cash or Credit bills (including
                                Rubber Latex rows waiting for Tare or Metrolac
                                readings) can be saved using{" "}
                                <span className="docs-highlight">
                                    Save as Draft
                                </span>
                                .
                            </li>
                            <li>
                                Drafts are sorted by{" "}
                                <strong>Last Modified</strong> with the latest
                                bill at the top. Credit drafts carry an orange{" "}
                                <strong>Credit</strong> badge.
                            </li>
                            <li>
                                Click the Edit icon to load a draft back into
                                POB, or the Delete icon to remove it after
                                confirmation.
                            </li>
                        </ul>
                    </>
                ),
            },
        ];

        if (can("viewCreditPurchases")) {
            list.push({
                id: "credit-purchases",
                title: "Credit Purchases (ණය බිල්)",
                icon: <Clock size={15} />,
                keywords: "credit purchases unpaid settle pay later filter chips",
                render: () => (
                    <>
                        <h2 className="docs-section-title">
                            <Clock size={20} />
                            <span>Credit Purchases (ණයට මිලදී ගැනීම්)</span>
                        </h2>
                        <p className="docs-p">
                            This page lists all{" "}
                            <strong>unpaid Credit Purchases</strong> waiting for
                            settlement (ගෙවීමට ඇති ණය බිල්).
                        </p>

                        <div className="docs-mockup">
                            <div className="docs-mockup-bar">
                                <span>Credit Purchases Multi-Item Filter</span>
                                <span>Hover chip to reveal X</span>
                            </div>
                            <div className="docs-mockup-body">
                                <div className="docs-mock-row">
                                    <span className="docs-mock-pill">
                                        Supplier: All
                                    </span>
                                    <span className="docs-mock-pill">
                                        Date: Range Picker
                                    </span>
                                    <span className="docs-mock-pill">
                                        Item(s): Select item...
                                    </span>
                                </div>
                                <div className="docs-mock-row">
                                    <span className="docs-mock-chip">
                                        Rubber Latex | රබර් කිරි &times;
                                    </span>
                                    <span className="docs-mock-chip">
                                        Rubber | රබර්
                                    </span>
                                    <span className="docs-mock-note">
                                        Matches bills containing ANY selected
                                        item.
                                    </span>
                                </div>
                            </div>
                        </div>

                        <ul className="docs-list">
                            <li>
                                Tick one or more unpaid bills in the checkbox
                                column (or use the top header checkbox to select
                                all displayed rows) — an orange footer displays
                                the selected <strong>Total Credit Value</strong>
                                , and clicking{" "}
                                <span className="docs-highlight">
                                    Settle Credit Purchase(s)
                                </span>{" "}
                                settles all selected bills in one step.
                            </li>
                            <li>
                                Click{" "}
                                <span className="docs-highlight">View</span> on
                                any unpaid bill to open{" "}
                                <strong>View Bill</strong>. It displays an amber
                                status bar saying{" "}
                                <em>&ldquo;not paid yet&rdquo;</em>.
                            </li>
                            <li>
                                Press{" "}
                                <span className="docs-highlight">
                                    Pay and Print
                                </span>{" "}
                                when the supplier comes to collect money.{" "}
                                {can("settleCreditPurchase")
                                    ? "Confirm with your own password."
                                    : "Ask a Manager or Owner to enter their username and password to authorize payment."}
                            </li>
                            <li>
                                Once paid, the bill automatically moves to{" "}
                                <strong>Purchase History</strong> with the
                                exact payment timestamp as{" "}
                                <strong>Paid On</strong> and prints a{" "}
                                <strong>PAID</strong> receipt showing both{" "}
                                <em>Issued On</em> and <em>Paid On</em> dates.
                            </li>
                        </ul>
                    </>
                ),
            });
        }

        if (
            can("viewPurchaseHistoryDirect") ||
            can("useAuthorizedPurchaseHistory")
        ) {
            list.push({
                id: "purchase-history",
                title: "Purchase History",
                icon: <Keyboard size={15} />,
                keywords: "history paid bills authorized view duplicate copy reprint",
                render: () => (
                    <>
                        <h2 className="docs-section-title">
                            <Keyboard size={20} />
                            <span>Purchase History (මිලදී ගැනීම් ඉතිහාසය)</span>
                        </h2>
                        <ul className="docs-list">
                            {can("viewPurchaseHistoryDirect") ? (
                                <li>
                                    You have <strong>direct access</strong> to
                                    view all paid Cash and settled Credit bills,
                                    filter by Supplier &amp; Date Range, sort,
                                    and reprint duplicate copies.
                                </li>
                            ) : (
                                <li>
                                    Purchase History is locked by default. Click
                                    the blue{" "}
                                    <span className="docs-highlight">
                                        Authorized View
                                    </span>{" "}
                                    button and ask an Owner to enter their
                                    credentials to unlock it temporarily (30
                                    minutes). Click <strong>Lock View</strong>{" "}
                                    when finished.
                                </li>
                            )}
                            <li>
                                Reprinting from <strong>View Bill</strong>{" "}
                                prints a{" "}
                                <strong>DUPLICATE COPY</strong> watermark (and
                                keeps <strong>CREDIT PURCHASE</strong> on
                                settled credit receipts).
                            </li>
                        </ul>
                    </>
                ),
            });
        }

        list.push({
            id: "items-pricing",
            title: "Items & Unit Prices",
            icon: <Package size={15} />,
            keywords: "items unit price edit multiple bulk daily reminder min max",
            render: () => (
                <>
                    <h2 className="docs-section-title">
                        <Package size={20} />
                        <span>
                            Items &amp; Daily Price Updates (භාණ්ඩ සහ මිල
                            යාවත්කාලීන)
                        </span>
                    </h2>
                    <ul className="docs-list">
                        <li>
                            Each morning, POB displays the{" "}
                            <strong>Welcome to a new day!</strong> reminder.
                            Click{" "}
                            <span className="docs-highlight">
                                Let&apos;s Go
                            </span>{" "}
                            to open <strong>Edit Multiple Prices</strong>
                            {can("markDailyPricesDone")
                                ? ", or click Already if today's prices are already up to date."
                                : "."}
                        </li>
                        <li>
                            {can("editItemUnitPriceDirect") ? (
                                <>
                                    You can update Default Unit Prices directly
                                    (orange <strong>Update</strong> button).
                                </>
                            ) : (
                                <>
                                    Changing Default Unit Prices requires{" "}
                                    <strong>Manager / Owner credentials</strong>{" "}
                                    (blue <strong>Update</strong> button).
                                </>
                            )}
                        </li>
                        {can("addItem") && (
                            <li>
                                Use <strong>+ Add Item</strong> to register new
                                products.
                            </li>
                        )}
                        {can("editItemLimitsDirect") && (
                            <li>
                                You can also edit{" "}
                                <strong>Min / Max Unit Price</strong> limits
                                directly in both Edit Item and Edit Multiple
                                Prices.
                            </li>
                        )}
                        {can("deleteItemDirect") && (
                            <li>
                                Deleting an item requires confirming with your
                                password and displays a red analytics warning.
                            </li>
                        )}
                    </ul>
                </>
            ),
        });

        list.push({
            id: "suppliers",
            title: "Suppliers (සැපයුම්කරුවන්)",
            icon: <Users size={15} />,
            keywords: "suppliers phone contact add edit delete",
            render: () => (
                <>
                    <h2 className="docs-section-title">
                        <Users size={20} />
                        <span>Suppliers (සැපයුම්කරුවන්)</span>
                    </h2>
                    <ul className="docs-list">
                        <li>
                            Search suppliers by name or phone number (spaces are
                            formatted automatically as <code>XXX XXX XXXX</code>
                            ).
                        </li>
                        {can("addSupplier") && (
                            <li>
                                Use <strong>+ Add Supplier</strong> to add a new
                                supplier.
                            </li>
                        )}
                        {can("editSupplier") && (
                            <li>
                                Edit existing supplier names and contact numbers
                                with the Edit icon.
                            </li>
                        )}
                        {can("deleteSupplier") && (
                            <li>
                                Remove unused suppliers with the Delete icon.
                            </li>
                        )}
                    </ul>
                </>
            ),
        });

        if (can("viewReports")) {
            list.push({
                id: "reports",
                title: "Reports & Analytics",
                icon: <BarChart3 size={15} />,
                keywords: "reports analytics kpi export csv pdf credit settled",
                render: () => (
                    <>
                        <h2 className="docs-section-title">
                            <BarChart3 size={20} />
                            <span>Reports &amp; Analytics (වාර්තා)</span>
                        </h2>
                        <p className="docs-p">
                            Filter by date preset (Today, This Week, This Month,
                            Last 30 Days, YTD, Custom) and Supplier to monitor:
                        </p>
                        <ul className="docs-list">
                            <li>
                                <strong>KPIs:</strong> Total Spend, Paid Bills,
                                AOV, Active Suppliers, Total Qty,{" "}
                                <strong>Credit Bills Settled</strong> (count +
                                value during selected range), and{" "}
                                <strong>Unpaid Credit Total</strong>.
                            </li>
                            <li>
                                Export executive summaries using{" "}
                                <strong>Export CSV</strong> or{" "}
                                <strong>Export PDF Summary</strong>.
                            </li>
                        </ul>
                    </>
                ),
            });
        }

        list.push({
            id: "printing-config",
            title: "Printing Setup (QZ Tray)",
            icon: <Printer size={15} />,
            keywords: "printer qz tray thermal format certificate preview",
            render: () => (
                <>
                    <h2 className="docs-section-title">
                        <Printer size={20} />
                        <span>Printing Configuration (QZ Tray)</span>
                    </h2>
                    <ul className="docs-list">
                        <li>
                            Verify QZ Tray status, detect installed printers,
                            and choose between <strong>Thermal 80mm</strong> and{" "}
                            <strong>Standard Voucher (A4/A5)</strong>.
                        </li>
                        <li>
                            Use the live preview buttons to inspect{" "}
                            <strong>Cash</strong>,{" "}
                            <strong>Credit (Unpaid)</strong>,{" "}
                            <strong>Credit (Paid)</strong>, and{" "}
                            <strong>Duplicate Copy</strong> layouts before
                            sending a <strong>Test Print</strong>.
                        </li>
                    </ul>
                </>
            ),
        });

        if (isOwner) {
            list.push(
                {
                    id: "credit-items-config",
                    title: "Credit Items Config",
                    icon: <CreditCard size={15} />,
                    keywords: "credit items allowed cash only tick config owner",
                    render: () => (
                        <>
                            <h2 className="docs-section-title">
                                <CreditCard size={20} />
                                <span>
                                    Credit Items Configuration (Owner Only)
                                </span>
                            </h2>
                            <p className="docs-p">
                                Open{" "}
                                <span className="docs-highlight">
                                    Configurations &rarr; Credit Items
                                </span>{" "}
                                to tick which items can be bought on Credit
                                (default: <em>Rubber Latex</em> and{" "}
                                <em>Rubber</em> only). Unticked items show a{" "}
                                <strong>(Cash Only)</strong> tag in POB when
                                Credit mode is active and cannot be added to a
                                Credit bill.
                            </p>
                        </>
                    ),
                },
                {
                    id: "role-permissions-config",
                    title: "Role Permissions & Staff",
                    icon: <ShieldCheck size={15} />,
                    keywords: "permissions roles cashier manager owner manage admins",
                    render: () => (
                        <>
                            <h2 className="docs-section-title">
                                <ShieldCheck size={20} />
                                <span>
                                    Role Permissions &amp; Manage Admins (Owner
                                    Only)
                                </span>
                            </h2>
                            <ul className="docs-list">
                                <li>
                                    Use{" "}
                                    <span className="docs-highlight">
                                        Role Permissions
                                    </span>{" "}
                                    to customize what Cashiers and Managers can
                                    do directly (e.g., settling Credit bills,
                                    viewing Purchase History, editing prices,
                                    managing suppliers, or viewing Reports).
                                    Changes take effect live on the backend and
                                    refresh automatically on open staff tabs.
                                </li>
                                <li>
                                    Use{" "}
                                    <span className="docs-highlight">
                                        Manage Admins
                                    </span>{" "}
                                    to add or remove staff accounts.
                                </li>
                            </ul>
                        </>
                    ),
                },
            );
        }

        return list;
    }, [userRole, isOwner, can]);

    const filteredSections = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return sections;
        return sections.filter(
            (s) =>
                s.title.toLowerCase().includes(q) ||
                s.keywords.toLowerCase().includes(q),
        );
    }, [sections, searchQuery]);

    const scrollToSection = (id: string) => {
        setActiveId(id);
        const el = document.getElementById(`doc-section-${id}`);
        el?.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    return (
        <div className="docs-page">
            {/* Sidebar TOC */}
            <aside className="docs-sidebar" aria-label="Documentation Contents">
                <div className="docs-sidebar-head">
                    <span className="docs-role-chip">
                        <ShieldCheck size={13} />
                        <span>{userRole} User Manual</span>
                    </span>
                    <div className="docs-search-wrap">
                        <Search size={14} />
                        <input
                            type="text"
                            className="docs-search-input"
                            placeholder="Search guide..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                </div>

                <nav className="docs-toc-list">
                    {filteredSections.map((sec) => (
                        <button
                            key={sec.id}
                            type="button"
                            className={`docs-toc-btn${activeId === sec.id ? " active" : ""}`}
                            onClick={() => scrollToSection(sec.id)}
                        >
                            {sec.icon}
                            <span>{sec.title}</span>
                        </button>
                    ))}
                </nav>
            </aside>

            {/* Reading Pane */}
            <div className="docs-content">
                {filteredSections.length === 0 ? (
                    <p className="docs-p" style={{ color: "#8b7d75" }}>
                        No documentation topics matched &ldquo;{searchQuery}
                        &rdquo;.
                    </p>
                ) : (
                    filteredSections.map((sec) => (
                        <section
                            key={sec.id}
                            id={`doc-section-${sec.id}`}
                            className="docs-section"
                        >
                            {sec.render()}
                        </section>
                    ))
                )}
            </div>
        </div>
    );
}

export default Documentation;
