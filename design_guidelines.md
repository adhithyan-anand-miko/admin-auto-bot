# Design Guidelines: Scaler Onboarding Admin Dashboard

## Design Approach

**Selected Approach:** Design System-Based (Linear/Modern Admin Dashboard)

**Rationale:** This is a utility-focused, information-dense internal admin tool where efficiency, clarity, and learnability are paramount. The system handles complex workflows (job processing, logs, multi-step onboarding) requiring a clean, professional interface that prioritizes function over visual flair.

**Reference Inspiration:** Linear, Vercel Dashboard, Notion (data views)

**Core Principles:**
- Clarity over decoration
- Information hierarchy through typography and spacing
- Subtle depth through borders, not shadows
- Status-driven color usage (success, pending, error states)
- Responsive tables and data views
- Quick-action accessibility

---

## Color Palette

### Dark Mode (Primary)
**Background Layers:**
- Base: 222 15% 8%
- Card/Panel: 222 15% 11%
- Elevated: 222 15% 14%
- Border: 222 12% 18%

**Text:**
- Primary: 222 5% 95%
- Secondary: 222 5% 65%
- Muted: 222 5% 45%

**Semantic Colors:**
- Success: 142 76% 45% (green)
- Warning: 38 92% 50% (amber)
- Error: 0 84% 60% (red)
- Info: 217 91% 60% (blue)
- Pending: 262 52% 47% (purple)

**Brand/Accent:**
- Primary: 217 91% 60% (professional blue)
- Primary Hover: 217 91% 55%

### Light Mode
**Background Layers:**
- Base: 0 0% 100%
- Card/Panel: 210 20% 98%
- Elevated: 214 32% 95%
- Border: 214 32% 91%

**Text:**
- Primary: 222 47% 11%
- Secondary: 215 16% 47%
- Muted: 215 14% 62%

**Semantic Colors:** (Same hues, adjusted lightness for contrast)
- Success: 142 71% 45%
- Warning: 38 92% 50%
- Error: 0 72% 51%
- Info: 217 91% 60%
- Pending: 262 52% 47%

---

## Typography

**Font Families:**
- Primary: 'Inter', system-ui, sans-serif
- Monospace: 'JetBrains Mono', 'Courier New', monospace (for logs, IDs, emails)

**Scale & Hierarchy:**
- Hero/Page Title: text-3xl (30px), font-semibold, tracking-tight
- Section Header: text-xl (20px), font-semibold
- Card Title: text-base (16px), font-medium
- Body: text-sm (14px), font-normal
- Caption/Meta: text-xs (12px), text-muted
- Monospace Data: text-xs, font-mono (email addresses, IDs, timestamps)

**Line Heights:**
- Tight headings: leading-tight
- Body text: leading-relaxed
- Data tables: leading-normal

---

## Layout System

**Spacing Primitives:** Use Tailwind units of 2, 4, 6, 8, 12, 16 consistently
- Micro spacing: 2, 4 (gaps within components)
- Component padding: 4, 6, 8
- Section spacing: 12, 16
- Page margins: 16, 24

**Container Strategy:**
- Dashboard: max-w-7xl mx-auto px-6
- Detail Pages: max-w-5xl mx-auto px-6
- Modals/Dialogs: max-w-2xl

**Grid System:**
- Dashboard widgets: grid grid-cols-1 lg:grid-cols-3 gap-6
- Job list: Full-width table with horizontal scroll on mobile
- Sidebar navigation: 240px fixed width on desktop, collapsible drawer on mobile

---

## Component Library

### Navigation
**Top Bar:**
- Fixed header with app logo, user menu (avatar + dropdown), theme toggle
- Background: bg-card/50 backdrop-blur-lg border-b border-border
- Height: h-16 (64px)

**Sidebar (Desktop):**
- Dashboard, Jobs, Users, Admin Actions, Settings
- Icon + label, active state with bg-accent/10 and left border accent
- Collapsible with toggle button

### Data Display

**Job Table:**
- Striped rows (bg-muted/5 on alternating rows)
- Columns: Candidate Name | Role | Status | Email | Created | Actions
- Status badges: rounded-full px-3 py-1 text-xs font-medium with semantic colors
- Row hover: bg-muted/10 with smooth transition
- Actions: Icon buttons (view, retry, more) aligned right

**Status Badges:**
- Pending: bg-pending/20 text-pending border border-pending/30
- In Progress: bg-info/20 text-info border border-info/30
- Success: bg-success/20 text-success border border-success/30
- Failed: bg-error/20 text-error border border-error/30

**Timeline Component (Job Detail):**
- Vertical line connecting steps
- Each step: icon (checkmark/spinner/error) + title + timestamp + expandable logs
- Active step highlighted with accent color
- Completed steps: text-muted, success icon

**Log Panel:**
- Background: bg-black/40 (dark terminal aesthetic)
- Text: font-mono text-xs text-green-400
- Scrollable with max-h-96
- Timestamp prefix on each line
- Log levels color-coded: INFO (blue), WARN (amber), ERROR (red)

### Forms & Inputs

**Input Fields:**
- Border: border border-border rounded-md
- Focus: ring-2 ring-accent/50 border-accent
- Padding: px-3 py-2
- Dark mode compatible backgrounds

**Buttons:**
- Primary: bg-accent text-white hover:bg-accent-hover px-4 py-2 rounded-md font-medium
- Secondary: border border-border hover:bg-muted/10 px-4 py-2 rounded-md
- Destructive: bg-error text-white hover:bg-error/90
- Icon-only: p-2 rounded-md hover:bg-muted/10

**Dropdowns & Selects:**
- Match input styling
- Dropdown menu: bg-card border border-border shadow-lg rounded-md
- Items: hover:bg-muted/10 px-3 py-2

### Cards & Panels

**Dashboard Cards:**
- Background: bg-card border border-border rounded-lg p-6
- Header: flex justify-between items-center mb-4
- Stats: Large number (text-3xl font-bold) + label (text-sm text-muted)
- Trend indicator: Small colored badge with arrow icon

**Detail Panel:**
- Two-column layout: Main content (2/3) + Info sidebar (1/3)
- Sidebar: Sticky position, bg-card, rounded-lg, p-4
- Contains: User info, quick actions, metadata

### Modals & Overlays

**Modal:**
- Backdrop: bg-black/60 backdrop-blur-sm
- Content: bg-card rounded-lg shadow-2xl max-w-2xl mx-auto p-6
- Header: text-lg font-semibold mb-4 with close button
- Footer: Flex justify-end gap-2 with action buttons

**Toast Notifications:**
- Fixed bottom-right: bottom-4 right-4
- Variants: Success, Error, Info with appropriate colors
- Auto-dismiss after 5s with progress bar

---

## Page-Specific Layouts

### Login Page
- Centered card on gradient background (subtle gradient from accent/5 to background)
- Logo at top
- "Sign in with Google" button (prominent, with Google icon)
- Footer with app version/build info

### Dashboard
- Grid of stat cards (4 columns on desktop, 2 on tablet, 1 on mobile)
  - Total Onboarding Jobs
  - Pending This Week
  - Failed Jobs (red accent if > 0)
  - Active Users Created
- Recent Jobs table (last 10) with "View All" link
- Quick Actions panel: Suspend User, Deactivate Slack, Override Email buttons

### Jobs List
- Filters bar: Status dropdown, Date range picker, Search by name/email
- Full-width table with pagination
- Bulk actions: Retry failed jobs (checkbox select)

### Job Detail Page
- Breadcrumb: Dashboard > Jobs > [Job ID]
- Two-column layout:
  - Left: Timeline component showing all steps with logs
  - Right: Candidate info card + Quick actions (Retry, Suspend, Deactivate)
- Expandable log entries with syntax highlighting for JSON payloads

### Admin Actions Page
- Form-based interface for manual operations
- Sections: Suspend User, Deactivate Slack, Override Email, Reactivate User
- Each section: Card with form inputs + prominent action button
- Confirmation dialogs before destructive actions

---

## Animations

**Minimal, Performance-Focused:**
- Page transitions: Fade-in opacity (100ms)
- Hover states: Scale 1.02 or bg color change (150ms ease)
- Status badge changes: Color transition (200ms)
- Dropdown/modal appearance: Fade + slight slide-up (200ms)
- Loading states: Subtle spinner (tailwind animate-spin on icon)

**No Animations:**
- Avoid complex scroll-driven effects
- No parallax or floating animations
- No confetti or celebration effects

---

## Accessibility & Dark Mode

- Dark mode is the default, with toggle in top bar
- All colors meet WCAA AA contrast ratios
- Focus states clearly visible (ring-2 ring-accent)
- Keyboard navigation supported throughout
- ARIA labels on icon-only buttons
- Status conveyed through icons + color + text (not color alone)

---

## Images

**No hero images required** - this is a utilitarian admin dashboard

**Icon Usage:**
- Use Heroicons (outline for navigation, solid for inline status)
- Job type icons (Workspace, Slack, Snipe-IT logos as SVG)
- User avatars: Generated initials in colored circles (if no photo)

**Logo:**
- Scaler company logo in top-left of navigation (SVG, height: 32px)
- Maintains visibility in dark/light modes