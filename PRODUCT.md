# Product

## Register

product

## Users

Internal back-office staff at a Portuguese telecom/utilities operation. They work
from a desk, in flow, managing the customer book day-to-day: looking up customers,
reviewing and editing their details, services/contracts, and documents. They are
domain-fluent (they know what `operadora`, `tarifário`, `CVP`, `Nº Cliente`, and
`Nº Serviço` mean) and use the tool repeatedly throughout the day. Speed of lookup
and trust in the data matter more than hand-holding. UI language is Portuguese (pt-PT).

## Product Purpose

A CRM that is the single source of truth for customers and the services/contracts
attached to them. Staff find a customer, see everything about them (services with
tariffs/operators/dates, uploaded documents, notes), and keep that record accurate.
Supporting surfaces — dashboard overview, notifications, events — exist to orient,
not to entertain. Success is a staff member finding the right customer and the right
fact in seconds, and trusting that what they see is correct.

## Brand Personality

Calm, efficient, trustworthy. The interface should feel like dependable
infrastructure — quiet, precise, bank/utility-grade. It gets out of the way of the
task. Voice is plain and professional in Portuguese: clear labels, no cleverness,
no marketing tone. Confidence comes from consistency and legibility, not flourish.

## Anti-references

- **Over-animated dashboards** (the user's explicit anti-reference): no gratuitous
  motion, counting-up numbers, or decorative chart choreography that distracts from
  the task. Motion conveys state only.
- **Generic AI-SaaS template**: no gradient text, per-section uppercase eyebrows,
  or endless identical icon-heading-text card grids. (The warm Ivory `#FAF9F5`
  canvas is the chosen Hearth surface, not a decorative cream; see
  `crm-frontend/DESIGN.md`.)
- **Dated enterprise CRM** (Salesforce/SAP-era): no heavy chrome, cluttered
  toolbars, or gray-on-gray density-without-hierarchy.

## Design Principles

- **The tool disappears into the task.** Earned familiarity over novelty. Standard
  affordances for standard jobs (search, table, detail, upload); never reinvent them.
- **Legibility is the brand.** Trust is built by readable data and clear hierarchy,
  not decoration. When in doubt, make it easier to read.
- **One vocabulary everywhere.** Same button, form-control, icon, and state language
  on every screen. Consistency is a feature for daily users.
- **Density with hierarchy.** Show the information staff need (services, dates,
  numbers) at working density (40px controls, 32px in dialogs and tables, 12px
  cell padding with 13px second lines), but always with a clear visual order so
  scanning is fast.
- **Quiet by default, color with meaning.** One accent (Clay) for brand and
  charts; state is carried by tone in text and pills, never by per-card colours.
  Restraint is the floor.

## Accessibility & Inclusion

Target **WCAG 2.1 AA**: body text ≥4.5:1 contrast (large text ≥3:1), visible focus
states on all interactive elements, full keyboard navigation for tables/forms/dialogs,
and `prefers-reduced-motion` honored everywhere. Data tables should remain
screen-reader-sensible (proper headers/labels). Don't rely on color alone to convey
state — pair it with text or icons.
