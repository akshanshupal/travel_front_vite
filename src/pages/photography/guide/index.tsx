import { useState } from "react";
import { useNavigate } from "react-router";
import { DefaultLayout } from "@/layouts/DefaultLayout";
import { Button } from "@/components/base/buttons/button";
import { Badge } from "@/components/base/badges/badges";
import { Flow, FlowCard, GuideSection, GuideShell, Reference, Steps, Tip } from "@/pages/photography/guide/guide-parts";
import {
    BarChart01,
    Calendar,
    Camera01,
    CurrencyRupee,
    Package,
    Ticket01,
    User01,
    Users01,
    Wallet01,
} from "@untitledui/icons";

const TABS = [
    { id: "start", label: "1 · Getting started" },
    { id: "setup", label: "2 · One-time setup" },
    { id: "estimate", label: "3 · Estimates" },
    { id: "booking", label: "4 · Bookings" },
    { id: "crew", label: "5 · Crew & events" },
    { id: "inventory", label: "6 · Inventory" },
    { id: "money", label: "7 · Payments & profit" },
    { id: "reports", label: "8 · Dashboard & reports" },
];

export default function PhotographyGuidePage() {
    const navigate = useNavigate();
    const [tab, setTab] = useState("start");

    const jump = (path: string) => navigate(path);

    return (
        <DefaultLayout>
            <div className="space-y-5">
                {/* Hero */}
                <div className="rounded-2xl bg-[#12284B] p-6 text-white md:p-8">
                    <Badge size="sm" color="orange">
                        Photography Guide
                    </Badge>
                    <h1 className="mt-3 text-2xl font-bold md:text-3xl">How to run a photography shoot</h1>
                    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#D0D5DD]">
                        From first enquiry to final receipt — every screen in the Photography module, in the order you will actually use it.
                        Follow the eight steps below, or jump straight to what you need.
                    </p>
                    <div className="mt-5 flex flex-wrap gap-2">
                        <Button color="primary" onClick={() => jump("/photography/dashboard")}>
                            Open dashboard
                        </Button>
                        <Button color="secondary" onClick={() => jump("/photography/events")}>
                            View events
                        </Button>
                        <Button color="secondary" onClick={() => jump("/photography/estimate/add")}>
                            New estimate
                        </Button>
                    </div>
                </div>

                {/* Step navigator */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {TABS.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                                setTab(item.id);
                                document.getElementById(`guide-${item.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
                            }}
                            className={
                                tab === item.id
                                    ? "rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-left text-xs font-semibold text-brand-700"
                                    : "rounded-lg border border-secondary bg-primary px-3 py-2 text-left text-xs font-medium text-secondary transition hover:bg-secondary"
                            }
                        >
                            {item.label}
                        </button>
                    ))}
                </div>

                <GuideShell>
                    {/* 1 */}
                    <div id="guide-start">
                        <GuideSection
                            step="1"
                            title="Getting started"
                            lead="The Photography module is separate from travel bookings — it has its own clients, crew, estimates and stock."
                        >
                            <Flow columns={4}>
                                <FlowCard icon={<User01 className="size-5" />} title="Add the client" detail="Name, phone, email and address. Needed before anything else." />
                                <FlowCard icon={<Package className="size-5" />} title="Build an estimate" detail="Quote the events, crew and price. This becomes the booking." />
                                <FlowCard icon={<Calendar className="size-5" />} title="Run the booking" detail="Assign crew, hand out kit, track what is paid." />
                                <FlowCard icon={<Wallet01 className="size-5" />} title="Close the loop" detail="Record payouts as debits and see the real profit." />
                            </Flow>

                            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                                <Reference
                                    title="What lives where"
                                    rows={[
                                        ["Clients", "Photography → Client"],
                                        ["Quotes", "Photography → Estimate"],
                                        ["Confirmed work", "Photography → Bookings"],
                                        ["Date-wise schedule", "Photography → Events"],
                                        ["Team", "Photography → Crew"],
                                        ["Gear", "Photography → Inventory"],
                                        ["Money", "Photography → Payments"],
                                    ]}
                                />
                                <div className="space-y-3">
                                    <Tip tone="info">
                                        Photography uses its <strong>own branding</strong> (name, logo, GST, address) kept separate from the travel
                                        company — so mails and WhatsApp messages go out with the photography brand.
                                    </Tip>
                                    <Tip tone="warning">
                                        Crew roles are <strong>Photographer</strong> and <strong>Videographer</strong> only. Drone and gimbal are
                                        equipment add-ons with a quantity — the same person can operate them.
                                    </Tip>
                                </div>
                            </div>
                        </GuideSection>
                    </div>

                    {/* 2 */}
                    <div id="guide-setup">
                        <GuideSection
                            step="2"
                            title="One-time setup"
                            lead="Do these once per company. Everything else depends on them being in place."
                        >
                            <Steps
                                items={[
                                    {
                                        title: "Photography company info",
                                        detail: "Company name, GST number, address, location, logo and favicon.",
                                        note: "Photography → More → Company Info. These details are used in photography e-mails and WhatsApp messages.",
                                    },
                                    {
                                        title: "Payment modes",
                                        detail: "Add the ways money moves — cash, bank transfer, UPI, card.",
                                        note: "Photography → More → Payment Store. Every payment is tagged with one of these.",
                                    },
                                    {
                                        title: "Deliverables",
                                        detail: "What the client receives — Raw Data, Edited Photos, Instagram Reels, Album, Drone Shots.",
                                        note: "Photography → More → Deliverables. Drag them onto an event when quoting.",
                                    },
                                    {
                                        title: "Shoot templates",
                                        detail: "Reusable event presets — Wedding, Birthday Shoot, Engagement, Haldi & Mehndi.",
                                        note: "Photography → More → Template. Applying one fills in deliverables and crew requirements.",
                                    },
                                    {
                                        title: "Inventory items",
                                        detail: "Your gear — camera, lens, drone, gimbal, lighting — with quantity and serial numbers.",
                                        note: "Photography → Inventory. Items here are what you hand out to an event head.",
                                    },
                                    {
                                        title: "Crew",
                                        detail: "Add each team member with their role and employment type (Permanent / Outsourced).",
                                        note: "Photography → Crew. Only Photographer and Videographer can be assigned to an event.",
                                    },
                                    {
                                        title: "Mailers (optional)",
                                        detail: "SMTP credentials so booking and estimate mails can be sent automatically.",
                                        note: "Settings → Mailer. Pick the “Photography Booking Voucher Mail” preset for the right template.",
                                    },
                                ]}
                            />
                        </GuideSection>
                    </div>

                    {/* 3 */}
                    <div id="guide-estimate">
                        <GuideSection
                            step="3"
                            title="Creating an estimate"
                            lead="The estimate wizard walks you through five steps. Nothing is saved until the last one."
                        >
                            <Flow columns={3}>
                                <FlowCard icon={<User01 className="size-5" />} title="Basic details" detail="Client, agent, estimate date and valid-until date." />
                                <FlowCard icon={<Calendar className="size-5" />} title="Events" detail="Add each event: name, date, start time, duration, address." />
                                <FlowCard icon={<Users01 className="size-5" />} title="Crew & equipment" detail="How many photographers/videographers, plus drone and gimbal units." />
                                <FlowCard icon={<Package className="size-5" />} title="Deliverables" detail="What the client gets for each event." />
                                <FlowCard icon={<CurrencyRupee className="size-5" />} title="Pricing & GST" detail="Package cost per event and GST as a percentage." />
                                <FlowCard icon={<Ticket01 className="size-5" />} title="Preview & send" detail="Review, then save, export PDF, or send to the client." />
                            </Flow>

                            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                                <div className="space-y-3">
                                    <Tip tone="success">
                                        <strong>GST is a percentage.</strong> Enter 18 and the amount is calculated from the base. On the preview the
                                        client sees base, GST and grand total separately.
                                    </Tip>
                                    <Tip tone="info">
                                        <strong>Per-event price breakup</strong> is a switch on the pricing step. When on, the client sees each
                                        event's cost; when off, they only see the grand total.
                                    </Tip>
                                    <Tip tone="warning">
                                        Estimates are not bookings. A client can hold several estimates at once — convert the one they
                                        accept.
                                    </Tip>
                                </div>
                                <Reference
                                    title="Estimate actions"
                                    rows={[
                                        ["Duplicate", "Copies events, crew and price into a fresh estimate dated today"],
                                        ["Send Mail", "Emails the estimate using the photography template"],
                                        ["Send WhatsApp", "Opens WhatsApp with the estimate summary prefilled"],
                                        ["Convert To Booking", "Turns the accepted estimate into a confirmed booking"],
                                    ]}
                                />
                            </div>
                        </GuideSection>
                    </div>

                    {/* 4 */}
                    <div id="guide-booking">
                        <GuideSection
                            step="4"
                            title="From estimate to booking"
                            lead="Conversion copies the estimate into a booking. You can also create one from scratch."
                        >
                            <Flow columns={4}>
                                <FlowCard icon={<Ticket01 className="size-5" />} title="Convert" detail="Open the estimate and choose Convert To Booking." />
                                <FlowCard icon={<Calendar className="size-5" />} title="Confirm dates" detail="Set the event date, start time and duration." />
                                <FlowCard icon={<Wallet01 className="size-5" />} title="Set token" detail="Optional advance amount collected at signing." />
                                <FlowCard icon={<Users01 className="size-5" />} title="Assign the crew" detail="Pick the head and the team for every event." />
                            </Flow>

                            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                                <Reference
                                    title="Booking tabs"
                                    rows={[
                                        ["Booking Details", "Dates, amounts, client and every event"],
                                        ["Payments", "Credits, debits, receipts and profit"],
                                        ["Crew & Requirements", "Assign head, crew, call times and notes"],
                                        ["Inventory", "Hand kit to the head and receive it back"],
                                    ]}
                                />
                                <div className="space-y-3">
                                    <Tip tone="info">
                                        <strong>Token amount</strong> is the advance. It is recorded automatically as a credit and reduces the
                                        outstanding balance.
                                    </Tip>
                                    <Tip tone="warning">
                                        An event cannot be saved with an empty crew row, and the head must be one of the assigned crew.
                                    </Tip>
                                </div>
                            </div>
                        </GuideSection>
                    </div>

                    {/* 5 */}
                    <div id="guide-crew">
                        <GuideSection
                            step="5"
                            title="Crew, head and events"
                            lead="Every event needs a lead, and a lead cannot exist without an assigned team."
                        >
                            <Flow columns={3}>
                                <FlowCard icon={<Users01 className="size-5" />} title="Add crew rows" detail="Add a row per person needed, then choose who fills it." />
                                <FlowCard icon={<Camera01 className="size-5" />} title="Pick the head" detail="The head leads the shoot and owns the kit." />
                                <FlowCard icon={<BarChart01 className="size-5" />} title="Watch the gap" detail="Understaffed events turn red automatically." />
                            </Flow>

                            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                                <div className="space-y-3">
                                    <Tip tone="info">
                                        <strong>One person on the event?</strong> They are the head automatically — no separate head
                                        selection is needed.
                                    </Tip>
                                    <Tip tone="success">
                                        <strong>Call time and notes belong to the head</strong>, not to each crew member. Individual rows
                                        only carry the person and their role.
                                    </Tip>
                                    <Tip tone="warning">
                                        <strong>Clear</strong> empties a crew member. If that person was the head, the head is cleared too.
                                        Removing the row entirely works the same way.
                                    </Tip>
                                </div>
                                <Reference
                                    title="Colour key on Events"
                                    rows={[
                                        ["Purple", "Event head assigned"],
                                        ["Blue", "Crew assigned"],
                                        ["Purple badge", "Kit issued to the head"],
                                        ["Grey", "Nothing assigned yet"],
                                        ["Red", "Crew is short of the required count"],
                                        ["Red + count", "Exactly how many are missing, e.g. Videographer 0/1"],
                                    ]}
                                />
                            </div>

                            <Steps
                                items={[
                                    {
                                        title: "Open the booking → Crew & Requirements tab",
                                        detail: "Each event has its own block with the requirement badges.",
                                    },
                                    {
                                        title: "Add a crew row per person",
                                        detail: "Use the + Photographer / + Videographer buttons, then choose the member for each row.",
                                    },
                                    {
                                        title: "Choose the head",
                                        detail: "With two or more crew, pick the lead from the assigned team and set their call time and notes.",
                                    },
                                    {
                                        title: "Save Assignments",
                                        detail: "Rows without a member block the save — remove or complete them first.",
                                    },
                                ]}
                            />
                        </GuideSection>
                    </div>

                    {/* 6 */}
                    <div id="guide-inventory">
                        <GuideSection
                            step="6"
                            title="Inventory and kit handover"
                            lead="Equipment is issued to the event head and comes back at the end of the shoot."
                        >
                            <Flow columns={4}>
                                <FlowCard icon={<Package className="size-5" />} title="Stock" detail="Cameras, lenses, drones, lights — with quantities." />
                                <FlowCard icon={<Users01 className="size-5" />} title="Hand out" detail="Booking → Inventory → Hand Out, against the event head." />
                                <FlowCard icon={<Ticket01 className="size-5" />} title="Track" detail="Every assignment is logged with a receipt number." />
                                <FlowCard icon={<Calendar className="size-5" />} title="Receive" detail="Return kit, flag damage or loss." />
                            </Flow>

                            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                                <div className="space-y-3">
                                    <Tip tone="info">
                                        <strong>Kit is issued per event</strong>, not per booking — the same lens can go to two events on
                                        different days.
                                    </Tip>
                                    <Tip tone="warning">
                                        The picker shows free stock only. Handing out more than is available is blocked, and only managers
                                        and admins can issue or receive kit.
                                    </Tip>
                                </div>
                                <Reference
                                    title="Kit statuses"
                                    rows={[
                                        ["Out with head", "Issued and not yet returned"],
                                        ["Returned", "Back in stock, no issues"],
                                        ["Damaged", "Returned but needs attention"],
                                        ["Lost", "Never came back"],
                                    ]}
                                />
                            </div>
                        </GuideSection>
                    </div>

                    {/* 7 */}
                    <div id="guide-money">
                        <GuideSection
                            step="7"
                            title="Payments, credits and profit"
                            lead="Photography uses the same ledger idea as travel bookings: credits in, debits out, profit is the difference."
                        >
                            <Flow columns={3}>
                                <FlowCard icon={<Wallet01 className="size-5" />} title="To Company (Cr)" detail="Money received from the client." tone="success" />
                                <FlowCard icon={<CurrencyRupee className="size-5" />} title="For Service (Dr)" detail="Money paid out — crew, vendors, gear hire." tone="warning" />
                                <FlowCard icon={<BarChart01 className="size-5" />} title="Profit" detail="Cr − Dr, shown per booking and in total." tone="brand" />
                            </Flow>

                            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                                <Steps
                                    items={[
                                        {
                                            title: "Booking → Payments → Add Payment",
                                            detail: "Pick To Company or For Service, choose a payment mode, add the amount.",
                                            note: "A client payment cannot exceed the outstanding balance. A service payout can.",
                                        },
                                        {
                                            title: "Record every payout",
                                            detail: "Crew wages, freelance fees and equipment hire belong here as debits.",
                                            note: "Without recording payouts, the profit shown is the revenue, not the profit.",
                                        },
                                        {
                                            title: "Check the summary",
                                            detail: "Credits, debits and profit sit above the payments table on the booking.",
                                        },
                                    ]}
                                />
                                <div className="space-y-3">
                                    <Tip tone="success">
                                        <strong>Profit is per booking.</strong> It compares the money received for that booking against the
                                        money paid out for it.
                                    </Tip>
                                    <Tip tone="info">
                                        Every payment gets a receipt number and a printable receipt page you can send to the client.
                                    </Tip>
                                    <Tip tone="warning">
                                        Payments belong to the <strong>booking</strong>, never to a single event — so the Events screen
                                        groups them by booking.
                                    </Tip>
                                </div>
                            </div>
                        </GuideSection>
                    </div>

                    {/* 8 */}
                    <div id="guide-reports">
                        <GuideSection
                            step="8"
                            title="Dashboard and daily use"
                            lead="Two screens you will live in: the dashboard for the business, Events for the day."
                        >
                            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                                <div className="space-y-3">
                                    <div className="rounded-xl border border-secondary bg-primary p-4 shadow-xs">
                                        <div className="flex items-center gap-2">
                                            <BarChart01 className="size-5 text-brand-secondary" />
                                            <span className="text-sm font-semibold text-primary">Photography Dashboard</span>
                                        </div>
                                        <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-tertiary">
                                            <li>• Revenue, payouts and profit at a glance</li>
                                            <li>• Cash flow chart over 7 / 30 / 90 days</li>
                                            <li>• Booking payment status breakdown</li>
                                            <li>• Crew coverage — how many events are short-staffed</li>
                                            <li>• Estimate conversion rate</li>
                                            <li>• Kit utilisation and upcoming events</li>
                                        </ul>
                                    </div>
                                </div>
                                <div className="space-y-3">
                                    <div className="rounded-xl border border-secondary bg-primary p-4 shadow-xs">
                                        <div className="flex items-center gap-2">
                                            <Calendar className="size-5 text-brand-secondary" />
                                            <span className="text-sm font-semibold text-primary">Photography Events</span>
                                        </div>
                                        <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-tertiary">
                                            <li>• Every event grouped by date, one row each</li>
                                            <li>• Client, booking, head, crew and kit on a single line</li>
                                            <li>• Short-staffed events flagged in red</li>
                                            <li>• Manage button to assign crew or hand out kit without leaving the page</li>
                                            <li>• Payments tab for the money side, grouped per booking</li>
                                        </ul>
                                    </div>
                                    <Tip tone="info">
                                        Need a quick printable receipt? Open the booking → Payments → <strong>Receipt</strong>, then print or
                                        save as PDF.
                                    </Tip>
                                </div>
                            </div>
                        </GuideSection>
                    </div>
                </GuideShell>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-secondary bg-primary p-4">
                    <div className="text-sm text-tertiary">Ready to start?</div>
                    <div className="flex flex-wrap gap-2">
                        <Button color="secondary" onClick={() => jump("/photography/client/add")}>
                            Add a client
                        </Button>
                        <Button color="primary" onClick={() => jump("/photography/estimate/add")}>
                            Create an estimate
                        </Button>
                    </div>
                </div>
            </div>
        </DefaultLayout>
    );
}
