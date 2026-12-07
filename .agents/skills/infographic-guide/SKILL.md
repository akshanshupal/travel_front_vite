---
name: infographic-guide
description: Create step-by-step infographic guides that explain how to use a product, module, or workflow — visual onboarding pages with flows, numbered steps, colour-coded callouts, and reference tables. Use whenever the user asks for a guide, walkthrough, tutorial, onboarding docs, "how to use X", process explanation, or infographic-style documentation, even if they don't say "guide" or "infographic". Also use to explain an existing codebase's workflows to new users or teammates.
---

# Infographic Guide

Build a guide that a new user can follow without a manual — and that a developer can maintain without it rotting.

The core problem with most "how to use this" pages is that they are a **wall of prose** or a **dump of screenshots**. Neither teaches. A good guide is a *visual sequence*: each step is one card, the sequence is one flow, and every screen the user will meet is named exactly as the app names it.

## The rule that matters most

**Read the code before writing the guide.** A guide written from assumptions is worse than no guide, because it confidently misleads.

Before drafting, gather ground truth for every workflow you describe:

```bash
# Route/page structure
find src/pages -type d | sort

# Real step names in wizards (not invented ones)
grep -rn "stepHeader(" src/pages --include="*.tsx"

# Real tab names
grep -rn 'id: ".*", label:' src/pages --include="*.tsx"

# Real button labels
grep -rno '>[A-Z][a-zA-Z ]\{3,30\}</Button>' src/pages --include="*.tsx" | head -40

# Validation rules and constraints the user will hit
grep -rn "is required\|cannot be\|must be" src/pages src/utils --include="*.tsx" --include="*.ts"
```

Also read the **backend** when behaviour depends on it (ledger signs, permission gates, validation). A guide that says "add a payment" when the API silently caps it at the outstanding balance is actively harmful.

Collect, per workflow: the exact navigation path, the exact screen/tab/step names, the exact button and field labels, and the constraints that will block the user.

## Structure

### 1. Lead with the spine, not the feature list

Open with the shortest possible answer to "what do I do here?" — the lifecycle in 3–5 stages. Then let the sections elaborate. A reader who only needs the overview should leave satisfied after 20 seconds.

For a photography module that spine is:

```
Client → Estimate → Booking → Crew & Inventory → Payments → Profit
```

### 2. One section per task, not per screen

Section = a thing the user is trying to accomplish ("Create an estimate"), not a place they happen to be ("The Estimate page"). Each section gets:

- **Step badge** — number, so progress is visible
- **Lead sentence** — one line on what this accomplishes
- **Flow** — the sequence as visual cards (see below)
- **Details** — numbered instructions, reference tables, callouts
- **Entry point** — a button/link that takes them there

### 3. Visual vocabulary (reuse, don't reinvent)

Build these as small components once, then compose. Never hand-roll a new box style per section.

| Component | Purpose | Rule |
|---|---|---|
| **Flow card** | One step in a sequence | Icon + title + one line. Max ~12 words. |
| **Numbered step** | An instruction | Title, detail, optional note |
| **Callout** | A rule the user will trip on | info / success / warning. Never decorative. |
| **Reference table** | Facts, not prose | Label → value rows |
| **Legend** | What a colour means | Colour → meaning |

See `references/components.md` for a ready-to-adapt React/Tailwind implementation of these primitives.

### 4. Make colour carry meaning

If the product uses colour to signal state, the guide **must** include a legend. Users learn "red = short-staffed" only if you tell them once, in one place.

- Derive the legend from the actual constants in the code, not from memory.
- Reuse the exact same colour tokens the app uses.
- A colour with no legend is noise; a colour with a legend is a shortcut.

### 5. Write for the person who will hit the wall

The highest-value sentence in the whole guide is the one that prevents a confusing failure. Include:

- Which fields are required and what breaks if empty
- Which actions are irreversible
- What the app validates automatically vs. what it silently does
- Where the numbers come from (e.g. "profit = Cr − Dr")

Call these out as **warning** callouts, not as warnings scattered through prose.

## Visual design

- **Brand first.** Pull the real palette from the product's assets/code (logo colours, theme tokens). A guide that looks like a different product loses credibility instantly.
- **Hero with a thesis.** Navy/brand hero, one sentence on what the guide covers, and 2–3 buttons into the top workflows.
- **Step navigator.** A grid of chips at the top that scroll to sections — lets a returning user jump straight to their problem.
- **Density.** Cards and tables, not paragraphs. If a section needs three paragraphs, it needs restructuring, not shortening.
- **Responsive.** Flow grids collapse to one column; tables stay readable or become stacked key/value rows.
- **Accessibility.** Never rely on colour alone — pair every colour with a label. Contrast must pass.

## Reuse the guide as a component library

Extract the building blocks into a separate module (`guide-parts.tsx` or similar) and have the guide import them. Then:

- Adding a section is composing existing parts
- Restyling the whole guide is editing one file
- A future PDF/email version can reuse the same primitives

## Maintenance

A guide is a living artefact. To keep it from rotting:

- Reference the guide **from the app** (nav entry) so people find it in context
- When you change a workflow, update the guide in the same change — treat a stale guide as a bug
- Prefer describing **stable concepts** (ledger signs, colour meanings, required fields) over volatile UI details where possible

## Anti-patterns

| Don't | Do |
|---|---|
| Generic advice ("be careful with dates") | Concrete rules ("GST is a percentage; the amount is derived") |
| Invented labels | Read the real labels from the code |
| Screenshot dumps | Visual flows with named steps |
| Colour with no legend | Colour + always a legend |
| One enormous page | Sections with a jumpable navigator |
| Explaining screens | Explaining tasks the user is trying to finish |

## Checklist before delivering

- [ ] Every label, tab, step and button name matches the code exactly
- [ ] Navigation paths are correct and clickable
- [ ] Constraints/validation that will block the user are called out
- [ ] Colour legend matches the app's real colour tokens
- [ ] Responsive: flow grids collapse, tables stay legible
- [ ] Contrast passes; no meaning carried by colour alone
- [ ] Building blocks extracted into a reusable component module
- [ ] Verified in a browser at desktop and mobile width
- [ ] Guide reachable from the product's own navigation
