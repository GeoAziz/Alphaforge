# AF-SUBSCRIBER-UI-001 — Application Shell & Navigation

**Programme:** AlphaForge  
**Workstream:** Subscriber UI/UX  
**Baseline:** AF-SUBSCRIBER-UX-001 through AF-SUBSCRIBER-UX-006  
**Status:** READ-ONLY UI/UX SPECIFICATION — IMPLEMENTATION NOT AUTHORIZED  
**Scope:** Subscriber application shell and navigation surfaces  
**Inspection date:** 2026-11-27

## 1. Purpose

This specification describes the exact application-shell surfaces a Subscriber encounters: the terminal layout, desktop sidebar, top bar, notifications, account menu, command palette, mobile navigation, chat drawer, account-context selector, and onboarding shell.

It does not specify financial transaction, exchange, identity or trading behavior. Those contracts remain governed by AF-006 and must not be invented here.

## 2. Evidence labels

- **VERIFIED EXISTING** — the component/behavior is present in source.
- **SPECIFIED — PENDING APPROVAL** — the visual or interaction contract is proposed for design approval.
- **BLOCKED — PRODUCT DECISION** — route or navigation behavior cannot be finalized.
- **BLOCKED — SECURITY/IDENTITY** — backend or identity policy is unresolved.
- **BLOCKED — FINANCIAL/OPERATIONAL** — authoritative financial or operational behavior is unresolved.
- **NOT VERIFIED** — runtime appearance or behavior was not tested.

No browser screenshots or runtime visual checks were performed.

## 2A. Targeted corrections applied

This revision resolves the AF-UI-001 targeted review:

- **CR-01:** Internal-only shell phrases are replaced or qualified as plain Subscriber-facing labels in the proposed specification.
- **CR-02:** Account context placement and ownership safeguards are defined separately from account selection.
- **CR-03:** A complete proposed route/navigation matrix is included below.
- **CR-04:** All seven onboarding steps have individual screen specifications.
- **CR-05:** Mixed Firebase/server-session logout outcomes have an explicit recovery contract.
- **CR-06:** Notification categories, severity, acknowledgement and retention expectations are separated.
- **CR-07:** Branch, HEAD, dirty-worktree evidence and working-tree limitations are recorded.

These corrections are design proposals. They do not approve AF-006 decisions D-01 through D-15.

## 3. Shell architecture

### 3.1 Authenticated terminal shell

**Hierarchy**

1. `html > body`
   1. Global providers
   2. `SidebarProvider`
   3. Root shell container
      1. Noise overlay
      2. Desktop sidebar
      3. Main terminal column
         1. Scroll-progress indicator
         2. Sticky top bar
         3. Scrollable page region
         4. Mobile bottom navigation
         5. Command palette overlay
         6. AlphaAI chat drawer

**Verified source**

- Terminal layout: `src/app/(terminal)/layout.tsx:5-9`
- Shared shell: `src/components/layout/layout-shell.tsx:18-44`
- Root providers/font/theme: `src/app/layout.tsx`
- Subscriber account provider wraps the terminal shell: `src/app/(terminal)/layout.tsx:6-8`

**Layout**

- Full viewport height.
- Sidebar and page column are in a horizontal flex layout.
- The terminal column has no minimum-width block and contains the page scroller.
- Page content scrolls vertically independently of shell chrome.
- Main content has mobile bottom padding and no desktop bottom padding.
- Desktop sidebar is hidden below `lg`; mobile bottom navigation is shown below `lg`.
- The noise overlay and glass surfaces are non-interactive.

**Global shell states**

| State | Visual/interaction contract |
|---|---|
| Loading session/user | Topbar may show an identity loading control; page may show page-specific skeleton. Do not show a verified identity or live account status until verified. |
| No session | Protected terminal routes redirect to login. Public auth page is outside this shell. |
| Authenticated Subscriber | Show Subscriber navigation and account context. Role-specific Creator/Reviewer/Administrator entries remain restricted by D-02. |
| Authenticated but wrong role | Hide role-specific navigation and deny route at server. Never treat menu visibility as authorization. |
| Restricted route | Show disabled navigation label or not render entry; direct route access shows a clear `Restricted` state with return action. |
| Account context loading | Account selector skeleton/progress state; do not imply account data is live. |
| Account data unavailable | Keep shell available; show `Data unavailable` in account-context surfaces, never fabricate a live status dot or balance. |
| Mobile | Fixed bottom navigation, scrollable page, full-width overlays. |

**Information hierarchy**

1. Global identity and current page in topbar.
2. Primary role-approved destinations in sidebar/mobile.
3. Page content.
4. Secondary global utilities: search, notifications, account, AlphaAI chat.

**Backend dependencies**

- Valid HMAC session and UID: `src/middleware.ts:1-32, 92-118`.
- Current role and route entitlement: unresolved.
- Account context: `/v1/subscriber/accounts` with mock fallback; no safe `isLiveBackend` label exists in source (`src/components/subscriber/subscriber-context.tsx:16-67`).

### 3.2 Onboarding shell

**Verified source**

- `LayoutShell` renders a plain full-height main region for `/onboarding`.
- `src/app/(auth)/layout.tsx:1-3` supplies auth-layout background.
- Onboarding page: `src/app/(auth)/onboarding/page.tsx:93-175`.

**Hierarchy**

1. Full viewport auth background.
2. Centered initialization container.
3. AlphaForge mark.
4. Page title.
5. Seven-step progress indicator.
6. Spotlight card.
   1. Step content.
   2. Error banner.
   3. Footer controls.
      1. Back.
      2. Continue or initialize.

**Desktop/tablet/mobile**

- Desktop: max-width 672 px; card centered vertically.
- Tablet/mobile: viewport padding; card fills available width; vertical page scroll replaces clipped `h-screen overflow-hidden` if content exceeds small viewport.
- Minimum touch target: 44×44 px for controls.
- Onboarding should not display terminal sidebar, topbar, mobile nav or AlphaAI chat.

**Buttons**

| Control | Behavior | State |
|---|---|---|
| Back | Return one local step | Hidden on step 1; otherwise enabled |
| Continue | Advance one step | Disabled at step 1 until name is present; otherwise enabled unless step-specific validation |
| Complete Setup | Submit final onboarding | Disabled until all three consent checkboxes are selected; pending label and spinner; show inline error |

**Content and validation**

- Step 1: display name.
- Step 2: exchange choices are informational cards, not actual connection controls.
- Step 3: risk level.
- Step 4: notification preferences.
- Step 5: walkthrough.
- Step 6: paper-trade gate.
- Step 7: regulatory acknowledgement.

**State restrictions**

- Registration success then disclaimer persistence failure currently logs the failure and continues to `/` in source. This is unsafe and must be a visible reconciliation state; design must not imply completion until required consent persistence is confirmed.
- Canonical post-onboarding destination is unresolved: D-01 currently proposes `/overview`, but `/` is also used in source.
- Exchange selection is not an exchange connection.

## 4. Screen: Desktop Sidebar

### 4.1 Component hierarchy

1. Sidebar shell
   1. Header
      1. Brand mark “AF”
      2. AlphaForge wordmark
   2. Scrollable primary navigation group
      1. Overview
      2. Marketplace
      3. My Strategies
      4. Portfolio
      5. Positions
      6. Signals
      7. Executions
      8. Capital
      9. Allocations
      10. Pool Details
      11. Performance
      13. Transactions
      13. Statements
      14. Incidents
      15. Exchanges
      16. Profile
      17. Security
      18. Preferences
   3. Verification group
      1. Proof Center
      2. Creator Portal
   4. Footer
      1. AlphaAI Chat
      2. Service status card
      3. Settings link
      4. Collapse control

**Verified source:** `src/components/layout/sidebar.tsx:27-50, 63-159`.

### 4.2 Layout behavior

| Breakpoint | State |
|---|---|
| 1280 px and above | Expanded by default; width 256 px |
| 1024–1279 px | Collapsed automatically on resize; icon width 48 px |
| Below 1024 px | Sidebar not displayed; mobile bottom nav used |

Sidebar width and icon behavior derive from `src/components/ui/sidebar.tsx:15-24, 34-82`.

The active item is highlighted with primary text, 10% primary background, and a right border. Links cover icon and label. The sidebar is keyboard navigable and uses tooltips in collapsed mode.

### 4.3 Recommended navigation information architecture

This is **SPECIFIED — PENDING APPROVAL**:

**Primary Subscriber**

- Home
- Marketplace
- My Subscriptions
- Portfolio
- Positions
- Signals
- Executions
- Capital
- Performance
- Transactions
- Statements
- Account

**Secondary**

- Allocations
- Pool Details
- Incidents
- Exchanges
- Preferences
- Security
- Verification

**Separated role navigation**

- Proof Center, Creator Portal and Reviewer Queue must be outside the Subscriber primary navigation and server-entitled.
- Administrator navigation must be absent from the Subscriber sidebar.

**Blocked dependencies**

- D-01: `/overview` vs `/dashboard` vs `/`.
- D-02: role boundaries.
- D-03: `/strategies` must be clearly Subscriber subscription management.

### 4.4 Interaction states

| State | Specification |
|---|---|
| Default | All role-approved destinations visible in approved grouping |
| Hover | Elevated background, primary icon/label transition |
| Active | Primary background, right border, accessible active indication |
| Disabled/restricted | Omit or render a disabled item with reason; do not navigate |
| Collapsed | Icon only with tooltip/accessible label |
| Loading role | Hide role-specific links until entitlements are verified |
| Restricted | Direct route shows restricted page; no partial financial data |
| Mobile | Sidebar never present; use bottom nav and grouped overflow |

### 4.5 Specific controls

| Control | Current behavior | Proposed contract |
|---|---|---|
| Brand mark | No visible click behavior | Link to canonical signed-in home only |
| Navigation links | Client Next route push | Keep URL, preserve deep link, server-authorized |
| Verification group | Proof and Creator links | Hide unless role/entitlement |
| AlphaAI Chat | Opens drawer | Keep optional; label response as generated assistance, not financial confirmation |
| Service status | Green pulse + “Connected” | Must not be live account status; only show backend-verified health |
| Settings | Links `/settings` | Display Subscriber settings only |
| Collapse | Toggles icon state | Persist with existing cookie behavior; add keyboard label |

## 5. Screen: Top Bar

### 5.1 Component hierarchy

1. Header container
   1. Left area
      1. Activity/status icon
      2. Derived page title
      3. Separator
      4. Command-palette launch button
   2. Right area
      1. Notifications dropdown
      2. Separator
      3. Logged-out login control or account dropdown
         1. Avatar
         2. Username
         3. Verification label
         4. Chevron

**Verified source:** `src/components/layout/topbar.tsx:35-160`.

### 5.2 Layout

- Fixed height: 56 px.
- Sticky to top of terminal page column.
- Backdrop blur and 80% surface background.
- Horizontal padding: 24 px.
- At small widths, hide page title? The current title is hidden below `sm`.
- Command-palette label is hidden below `lg`; search icon and shortcut remain only where space permits.
- Account name is hidden below `lg`; avatar remains.
- Content must retain sufficient right padding for notification and account controls.

### 5.3 Page title

Current behavior derives the title from the last URL segment. This is unreliable for nested routes and IDs.

**Specification**

- Use a route metadata title rather than raw ID.
- `/overview` → `Overview`.
- `/strategies/[id]` → strategy name or `Subscription Workspace`, never raw route ID.
- `/portfolio/positions/[id]` → position instrument or `Position Details`.
- Nested routes should preserve clear page/context and not expose internal identifiers.

### 5.4 Command-palette launch

**Button**

- Icon: Search.
- Desktop label: `Search`.
- Shortcut: `⌘K` / `Ctrl+K`.
- Position: left/top utility.
- Opening behavior: dispatch the existing keyboard event; command palette opens or receives focus.

**States**

- Default.
- Hover/focus.
- Open (palette overlay).
- Restricted items hidden or labeled according to role.
- Disabled when route entitlement has not loaded.

### 5.5 Notifications

**Dropdown hierarchy**

1. Header: `Notifications`.
2. Scroll area.
3. Notification rows.
   1. Critical/unread indicator
   2. Title
   3. Message excerpt

**Desktop**

- Dropdown width: 320 px.
- Maximum height: 320 px.
- Aligned right.
- Max two message lines.

**Mobile**

- Full-width or inset sheet instead of a 320 px dropdown; exact owner approval should confirm.
- Preserve focus/escape behavior.
- Touch targets ≥44 px.

**Every state**

| State | Specification |
|---|---|
| Loading | Skeleton rows, no mock unread badge |
| Empty | “No notifications” and optional description |
| Error | Retry notification load |
| Unread | Badge and unread indicator |
| Critical | Red indicator plus text; never color alone |
| Acknowledged | Persisted server state |
| Mock data | Label as demo; current source notifications are a mock fixture and must not look like real trading outcomes |

**Missing behavior**

Current source initializes fixed mock notifications and exposes no read/acknowledge action. There is no notification list API in this shell. This is a **BLOCKED — FINANCIAL/OPERATIONAL** or product-state issue until notification authority is defined.

### 5.6 Account menu

**Hierarchy**

1. Avatar and account identity.
2. Menu label `Account`.
3. Profile Settings.
4. API Management.
5. Sign out.

**Logged-out state**

- Show `Sign in` or `Continue to sign in` button linking `/login`.
- On small screens show icon/link and no expanded label if space is constrained.

**Loading state**

- Show spinner in login control or skeleton avatar.
- Do not show a verified identity label until verification is authoritative.

**Interaction contract**

| Item | Current source | Required specification |
|---|---|---|
| Profile Settings | Menu item with no visible route/action | Link `/account/profile` or hide until route/role is approved |
| API Management | Menu item with no visible route/action | Hide until an approved API-management surface exists |
| Sign out | Sign out Firebase, delete session, redirect `/login` | Pending `Signing out…`; confirm if local state has pending mutation; handle failure and retry |

**Logout behavior**

1. Disable item.
2. Revoke Firebase and server session.
3. Clear selected account localStorage/client context.
4. Redirect `/login`.
5. If Firebase sign-out succeeds but server-cookie deletion fails, show explicit sign-out/recovery state rather than silently logging success.

This confirmation/persistence behavior is **BLOCKED — SECURITY/IDENTITY**.

## 6. Screen: Account Context Selector

### 6.1 Component hierarchy

1. Context container
   1. `Context` label
   2. Native account select
   3. Custody-model badge
   4. Data-freshness indicator

**Verified source:** `src/components/subscriber/account-context-selector.tsx:1-36`.

### 6.2 Data behavior

- Initial account list is `MOCK_ACCOUNTS`.
- The provider calls `/v1/subscriber/accounts`.
- A nonempty response sets `isLiveBackend=true`; this is not an evidence-bearing label.
- Fetch failure silently keeps mock data and `isLiveBackend=false`.
- Selected ID persists in `localStorage`.

**Specification**

- Replace “Live”/mock inference with explicit states:
  - `Loading`
  - `Authoritative`
  - `Reconciled`
  - `Delayed`
  - `Stale`
  - `Unavailable`
  - `Sample/Demo`
- Show account label and custody model.
- Show source, valuation/as-of timestamp and freshness.
- Never use mock accounts as an authoritative financial context.
- Disable account-mutating controls until a selected account is owner-approved.

**Desktop/tablet**

- Inline compact row: label, select, badge, freshness.
- Wrap if viewport width is constrained.

**Mobile**

- Stack label/select; badges and freshness below.
- Select full width.
- Preserve 44 px touch target.
- Context remains visible near all financial actions.

**Mutating implications**

The selector is read-only context selection. It must not itself reserve, allocate or change balances. Subscription and position mutations must revalidate selected account ownership and server state.

## 7. Screen: Command Palette

### 7.1 Component hierarchy

1. Radix Dialog overlay
2. Command surface
   1. Search header
      1. Search icon
      2. Text input
      3. Mobile close button
   2. Scrollable result list
      1. Empty state
      2. Navigation group
         1. Route item
            1. Icon tile
            2. Name
            3. Keywords/description
   3. Footer
      1. Escape hint
      2. Enter hint
      3. Terminal label

**Verified source:** `src/components/shared/command-palette.tsx:23-112`.

### 7.2 Layout

| Viewport | Layout |
|---|---|
| Mobile | Bottom sheet-like dialog: bottom inset, 80% viewport height, rounded top, close button |
| Small tablet | Same mobile behavior or centered sheet if owner approves |
| Desktop | Centered at ~20% viewport height, max-width 672 px |

### 7.3 Interactions

| Action | Contract |
|---|---|
| Open | `⌘K` / `Ctrl+K` or topbar button |
| Search | Filter route name and keywords |
| Navigate | `Enter` or pointer selection |
| Close | `Escape`, close button or outside click |
| Empty | `No matching destination` plus search guidance |
| Restricted route | Hide or disabled with reason |

### 7.4 Navigation list

Current source: Dashboard(`/`), Signals, External Signals, Market Intel, Portfolio, Strategies, Backtesting, Marketplace, Analytics, Settings.

**Specification**

- Dashboard item must resolve to the approved canonical Subscriber home.
- List must be role-filtered.
- Deep links must use the server-authorized destination.
- Creator and Reviewer destinations must not appear in a Subscriber palette.
- Route names should use plain Subscriber terminology, not internal “node” language.

## 8. Screen: AlphaAI Chat Drawer

### 8.1 Component hierarchy

1. Fixed right drawer
   1. Header
      1. AI icon
      2. Title
      3. Sync status
      4. Purge history
      5. Close
   2. Message area
      1. Empty/idle state
      2. Message list
      3. Loading/streaming state
   3. Input
   4. Footer usage indicator

**Verified source:** `src/components/chat/chat-panel.tsx:20-94`.

### 8.2 Layout

- Full viewport width on mobile.
- 400 px width on `sm` and above.
- Fixed right edge.
- Slides in/out.
- Body remains behind the drawer; the drawer should use modal semantics and prevent keyboard focus outside where appropriate.

### 8.3 Interactions

| Control | Behavior | State |
|---|---|---|
| Open chat | Slide drawer over right side | Open/closed |
| Send | Add user message and stream response | Disabled while loading |
| Purge history | Clear local conversation | Confirmation recommended; loading/error result |
| Close | Close drawer | Preserve/clear chat by approved behavior |
| Empty | Show idle guidance | No fabricated AI availability claim |

**Usage indicator**

Current `12 / 5,000 Nodes` and progress bar are source content. Treat as unverified and label as not authoritative until usage is server-backed.

**Safety contract**

- Generated content must be visually marked as AI-assisted.
- AI output must not be a financial confirmation or trading order.
- Chat actions must not mutate financial state implicitly.

## 9. Screen: Mobile Bottom Navigation

### 9.1 Component hierarchy

1. Fixed bottom navigation
   1. Home
   2. Alpha/Signals
   3. Intel/Market Intelligence
   4. Assets/Portfolio
   5. More trigger
      1. Analytics
      2. Strategies

**Verified source:** `src/components/layout/mobile-nav.tsx:13-62`.

### 9.2 Layout

- Fixed height: 64 px plus safe-area bottom.
- `lg:hidden`.
- Surface: 90% surface, backdrop blur.
- Five equal interactive areas.
- Active item: 110% scale, primary indicator bar, icon and label.
- At least 44×44 px target for every item.

### 9.3 Interaction and role behavior

| State | Contract |
|---|---|
| Default | Role-approved primary destinations |
| Active | Top indicator plus primary text/icon |
| Hover/focus | Visible elevation/focus ring |
| Pressed | Feedback without motion exceeding reduced-motion preferences |
| More open | Top-opening dropdown with menu items |
| Restricted | Hide role-specific destinations |
| Loading entitlements | Render neutral shell or a small loading indicator; do not flash unauthorized destinations |

**Pending D-01/D-02**

- Mobile Home should become the approved canonical Subscriber home, not ambiguous `/`.
- More should contain all approved secondary destinations, not only Analytics and Strategies.
- Proposed primary: Home, Marketplace, Portfolio, Signals, More.
- This differs from current source and requires owner approval.

### 9.4 Accessibility

- Use semantic navigation.
- Every icon has a visible label or accessible name.
- The More trigger is a keyboard-operable button.
- Menu items use semantic menu roles or plain navigation links.
- Return focus to the More trigger after Escape.
- Do not rely on the active color alone.
- Respect safe-area insets and horizontal orientation.

## 10. Screen states shared across the shell

### 10.1 Loading

- Use skeleton or spinner only for the region that is loading.
- Keep navigation stable.
- Do not show account balances or transaction values until authoritative data resolves.
- Topbar page title can render from route metadata immediately.

### 10.2 Empty

- Navigation remains usable.
- Notifications: `No notifications`.
- Search palette: `No matching destination`.
- Account context: `No eligible account` plus approved setup/recovery action.
- Chat: idle state.

### 10.3 Error

- Show precise, recoverable message.
- Include `Retry` for session/account/notification loading.
- Do not replace errors with mock fallback data in production UI.
- If a shell utility fails, keep page content and global navigation usable.

### 10.4 Success

- Route navigation is the success state.
- Logout: session cleared and login route.
- Account switching: context update and timestamp/freshness label.
- Avoid green success labels for operational or financial actions without authoritative confirmation.

### 10.5 Disabled

- Disabled controls display a reason in adjacent text or tooltip.
- Account or role-dependent actions remain unavailable when entitlements are unresolved.
- Do not present disabled controls as hidden system bugs.

### 10.6 Restricted

- Hide unauthorized navigation entries.
- Direct route access displays a neutral restricted state with a return-home action.
- Restricted state must not reveal private route metadata or account data.

## 11. Responsive specifications

| Surface | Desktop | Tablet | Mobile |
|---|---|---|---|
| Sidebar | 256 px expanded or 48 px collapsed | 48 px or hidden around 1024 px; current behavior auto-collapses | Hidden |
| Topbar | 56 px, full utilities | 56 px, username hidden below lg | 56 px, avatar/search/bell only as space permits |
| Page scroller | Full remaining width, independent scroll | Full remaining width | Bottom padding plus bottom nav |
| Mobile nav | Hidden | Hidden at lg and above | Fixed 64 px, safe-area aware |
| Command palette | Centered dialog | Responsive dialog/sheet | Bottom 80% sheet |
| Chat drawer | 400 px right drawer | 400 px or full-width tablet policy | Full-width |
| Account context | Inline row | Wrap | Stacked |

Runtime responsive behavior is **NOT VERIFIED**.

## 12. Visual and accessibility specification

**Existing design language**

- Dark institutional palette.
- Inter for UI, JetBrains Mono for numerals/code.
- `3xl`/heading fluid typography only where supported.
- Glass, subtle noise, borders and primary/accent status colors.
- Reduced-motion media rule exists.

**Required behavior**

- Semantic `<nav>`, `<header>`, `<main>`.
- Logical heading hierarchy.
- Visible keyboard focus.
- Dialog focus trap and return.
- Escape closes overlays.
- `aria-label` on icon-only controls.
- Active route exposed with `aria-current="page"`.
- Notifications distinguish state with text/icon, not only color.
- Toast and status text are announced via the existing status/alert mechanism.
- 44×44 px targets where practicable.
- WCAG 2.2 AA target/contrast remains pending D-15.
- Reduced-motion removes shell animations and preserve no essential movement cue.

## 13. Data and permission contract

| Surface | Required data/permission | Current source | Status |
|---|---|---|---|
| Sidebar/mobile/command | Approved role and route entitlements | Valid-session middleware only | BLOCKED — SECURITY/IDENTITY |
| Page title | Route metadata and entity name | URL segment heuristic | NOT VERIFIED |
| Notifications | Authoritative notification records/read state | Mock fixed array | BLOCKED — FINANCIAL/OPERATIONAL |
| Account identity | Authenticated UID/profile | Firebase user/session | PARTIALLY VERIFIED |
| Account menu | Verified profile/verification/session status | Firebase UID and static/partial UI | BLOCKED — SECURITY/IDENTITY |
| Account context | Owner-scoped account list/freshness | Mock fallback plus `/v1/subscriber/accounts` | BLOCKED — FINANCIAL/OPERATIONAL |
| Chat | Authenticated chat/user usage | Local/chat hook | NOT VERIFIED |
| Logout | Server session and Firebase revoke | Both client/server calls | BLOCKED — SECURITY/IDENTITY |

## 14. Explicit content rules

Do not show:

- A verified identity label as a compliance guarantee.
- `Institutional Sync` as evidence of live financial/account synchronization.
- `Core Sync Active` without authoritative chat/service health.
- `Live` from `isLiveBackend=true`; it only means the source returned a nonempty account response.
- Mock notifications as real trade or risk alerts.
- Compute quota until backed by server usage.
- A single account context when it is not owner-verified.
- Creator/Reviewer/Admin destinations in Subscriber navigation.

Use:

- `Loading`, `Connected`, `Reconnecting`, `Data unavailable`, `Restricted`, `Sample/Demo`, `Delayed`, `Stale`, `Reconciliation required`.
- Route names and records matching actual entity names.
- Human-readable explanations in addition to status badges.
- Source/as-of timestamps for account or market context.

## 15. Screen acceptance checklist

| Criterion | Acceptance |
|---|---|
| Shell hierarchy | Sidebar/topbar/page/mobile/chat/command palette have unambiguous layers |
| Navigation | Role-filtered and server-authorized |
| Canonical home | Owner-approved route in all login/onboarding/deep-link flows |
| Account context | Explicit data source/freshness; no silent mock fallback |
| Notifications | Real list/read state or clearly marked demo state |
| Logout | Confirmed server/client session termination and error recovery |
| Mobile | Bottom nav and More menu provide approved destinations with 44 px targets |
| Command palette | Keyboard and pointer access, role filter, empty/restricted states |
| Chat | Clearly AI-generated, no implied financial authority |
| Restricted route | No private data leak and clear return action |
| Motion | Reduced motion supported |
| Responsive runtime | Desktop/tablet/mobile verified in browser; this report is source-only |

## 16. Complete navigation matrix

The route classification below is a **SPECIFIED — PENDING APPROVAL** UX proposal, not a role authorization. “Visible” means a route may be displayed only after server-entitled role/feature checks.

| Navigation group | Display label | Route | Icon | Role/entitlement | Desktop | Mobile | Command palette | Active matching |
|---|---|---|---|---|---|---|---|---|
| Workspace | Home | `/overview` approved canonical Subscriber home | LayoutDashboard | Subscriber | Primary | Primary | Primary | Exact `/overview`; legacy `/dashboard` and `/` redirect only after D-01 |
| Workspace | Marketplace | `/marketplace` | Store | Shared browse; Subscriber subscribe | Primary | Primary or More | Yes | Exact and `/marketplace/*` |
| Workspace | My Subscriptions | `/strategies` | Target | Subscriber own subscriptions | Primary | More | Yes | Exact and `/strategies/*` |
| Trading | Portfolio | `/portfolio` | Wallet | Subscriber own account | Primary | Primary | Yes | Exact and `/portfolio/*` |
| Trading | Positions | `/portfolio/positions` | Activity | Subscriber own account | Secondary | More | Context only | Exact and `/portfolio/positions/*` |
| Trading | Signals | `/signals` | Zap | Subscriber/entitled shared | Primary | Primary | Yes | Exact and `/signals/*` |
| Trading | External Signals | `/external-signals` | Share2 | Entitlement-gated Subscriber | Secondary | More | Yes | Exact |
| Trading | Executions | `/executions` | Cpu | Subscriber own account | Secondary | More | Context only | Exact |
| Capital | Capital | `/capital` | BarChart3 | Subscriber own account | Primary | More | Yes | Exact and `/capital/*` |
| Capital | Allocations | `/capital/allocations` | Share2 | Subscriber own account | Secondary | More | Context only | Exact |
| Capital | Pool Details | `/capital/pools/[id]` | FlaskConical | Subscriber/entitled pool member | Secondary | More | Context only | `/capital/pools/*` |
| Capital | Transactions | `/transactions` | Trophy | Subscriber own account | Secondary | More | Context only | Exact |
| Capital | Statements | `/statements` | GraduationCap | Subscriber own account | Secondary | More | Context only | Exact |
| Insights | Performance | `/performance` | TrendingUp | Subscriber account or explicitly shared model | Secondary | More | Context only | Exact |
| Insights | Analytics | `/analytics` | TrendingUp | Subscriber/role-entitled | Secondary | More | Yes | Exact |
| Insights | Market Intelligence | `/market-intelligence` | BarChart3 | Shared read; entitlements may apply | Secondary | Primary on current source | Yes | Exact |
| Insights | Backtesting | `/backtesting` | FlaskConical | Shared research or entitlement | Secondary | More | Yes | Exact |
| Workspace | Incidents | `/incidents` | ShieldCheck | Own account; platform incidents shared | Secondary | More | Context only | Exact |
| Account | Exchanges | `/account/exchanges` | Settings | Subscriber own account | Account | More | Context only | Exact |
| Account | Profile | `/account/profile` | UserCircle | Own account | Account/footer | Account menu + More | Context only | Exact |
| Account | Security | `/account/security` | ShieldCheck | Own account | Account/footer | More | Context only | Exact |
| Account | Preferences | `/account/preferences` | Settings | Own account | Account/footer | More | Context only | Exact |
| Account | Settings | `/settings` | Settings | Subscriber/role-specific settings | Footer | More | Yes | Exact and `/settings/*` |
| Account | Verification | `/settings/verification` | ShieldCheck | Subscriber identity only; Creator separate | Account footer | More | Context only | `/settings/verification`, `/creator/verification` kept separate |
| Creator | Creator Portal | `/creator/verification` | UserCircle | Creator only | Hidden from Subscriber | Hidden | Hidden | `/creator/*` |
| Reviewer | Reviewer Queue | `/reviewer/queue` | ClipboardCheck | Marketplace Reviewer only | Hidden from Subscriber | Hidden | Hidden | `/reviewer/*` |
| Administrator | Administrator | Approved admin routes only | Shield | Administrator only | Separate app | Separate app | Hidden | D-02 |
| Public | Proof Center | `/proofs` | ShieldCheck | Public or entitlement per route policy | Public/secondary only | More only if public | Optional | `/proofs/*` |

No `/creator/*` or `/reviewer/*` route may appear in the Subscriber shell before D-02 approval and server enforcement.

## 17. Shared route metadata contract

The UI should use one route-metadata object per route. This is a **PROPOSED / RECOMMENDED** contract, not an existing implementation.

| Field | Required value |
|---|---|
| `id` | Stable route identifier |
| `title` | Human-readable page title |
| `breadcrumbs` | Ordered parent names/routes |
| `navGroup` | Workspace, Trading, Capital, Insights, Account or role-specific |
| `routePattern` | Exact route or dynamic pattern |
| `roles` | Allowed formal roles |
| `entitlements` | Optional feature entitlement |
| `desktopVisibility` | Primary, Secondary, Account, Hidden |
| `mobileVisibility` | Primary, More, Hidden |
| `paletteVisibility` | Visible, Hidden, Context |
| `activePatterns` | Exact/prefix patterns |
| `dataSensitivity` | Public, account, financial, security, privileged |
| `serverOwnershipCheck` | Required for every account-sensitive route/action |

The sidebar, mobile navigation, command palette, topbar title and breadcrumbs must consume the same metadata. Page titles must not be derived from raw URL IDs.

## 18. Account-context placement and behavior

### 18.1 Placement

The account-context selector belongs at the top of account-sensitive screens:

- `/overview`
- `/portfolio`
- `/portfolio/positions`
- `/capital`
- `/capital/allocations`
- `/capital/pools/[id]`
- `/performance`
- `/analytics` when account-specific
- `/transactions`
- `/statements`
- `/marketplace/[id]/subscribe`
- `/strategies/[subscriptionId]`
- `/executions`

It is not a global account-switcher for every screen. It should appear only where financial or account ownership scope affects the page.

**Desktop/tablet**

Place in a compact strip below the page heading and above filters or content cards.

**Mobile**

Place below the page heading, stack controls to full width, and preserve context while scrolling through a sticky/summary variant if approved.

### 18.2 Communication

Always show:

- Account label.
- Custody model if operationally relevant.
- Source/provenance.
- As-of or last-updated timestamp.
- Freshness state.
- Currency for financial values.

Never imply that changing local selection establishes ownership or authorization.

### 18.3 State behavior

| State | Specification |
|---|---|
| Loading | Selector disabled/skeleton; no account-specific values |
| No eligible account | Explain setup; provide owner-approved onboarding action |
| Sample/demo | Explicit `Sample/Demo` label; disable mutations |
| Authoritative/reconciled | Show source and as-of timestamp |
| Delayed/stale | Persistent warning and no silent current-value assumption |
| Unavailable | Disable affected account mutations; preserve read-only page shell |
| Restricted | Remove unauthorized account options; do not reveal private names |

Every mutation must independently verify that the selected account belongs to the authenticated subscriber and that the action is permitted. Client selection/localStorage is not authorization.

## 19. Seven individual onboarding screen specifications

The onboarding shell is one flow; each step must be screen-specifiable.

### 19.1 Screen 1 — Identity

**Purpose:** capture a Subscriber display name/identity label.

**Hierarchy**

1. Shield icon.
2. `Identity` heading.
3. Short explanation.
4. Display-name label and input.
5. Privacy/audit note.
6. Back hidden.
7. Continue.

**Controls**

- Text input is autofocused.
- Continue disabled until a valid required name exists.
- Plain, non-internal copy replaces “institutional node identifier” and “node anchor”.

**States**

- Empty, valid, invalid/length error, submit/registration failure.
- Back is hidden on step 1.

**Responsive**

- Full width on mobile; 400 px max input or full card width.
- Input and button are at least 44 px high.

**Dependency**

- D-13/D-14 control mandatory profile fields and server-persisted consent/identity evidence.

### 19.2 Screen 2 — Exchange overview

**Purpose:** explain and optionally preselect a future exchange setup without claiming a connection.

**Hierarchy**

1. Globe icon.
2. `Exchange Setup` heading.
3. Clear statement that no exchange is connected.
4. Exchange cards: Binance, Bybit, OKX, Kraken.
5. Informational connection-safety block.
6. Back.
7. Continue.

**Controls**

- Cards are informational by default, not `<div>`s styled as clickable cards.
- If selection is introduced, use explicit radio/checkbox controls and persist intent only if approved.
- Continue should not imply that the exchange is connected.

**States**

- No selection, selected intent, unavailable exchange, de-scoped permission.

**Dependency**

- D-12 governs supported exchanges and credential/connection lifecycle.
- Current cards are **VERIFIED EXISTING**, but actual connection is **NOT IMPLEMENTED**.

### 19.3 Screen 3 — Risk preference

**Purpose:** collect a non-binding preferred risk regime or required user policy only if approved.

**Hierarchy**

1. Risk icon.
2. `Risk Preference`.
3. Explanation.
4. Conservative/Balanced/Aggressive radio cards.
5. Disclaimer.
6. Back/Continue.

**Controls**

- One radio selection.
- Default Balanced only if approved.
- A clear statement that risk selection is preference/position-sizing setup, not financial advice or a guarantee.

**States**

- Loading previous preference, no selection, selected, save/reconciliation failure.
- Restricted risk policy may supersede a selected preference.

**Dependency**

- D-04/D-05/D-06 and D-07/D-12 for operational risk behavior.

### 19.4 Screen 4 — Notification preferences

**Purpose:** collect signal/trade/risk/system notification preferences.

**Hierarchy**

1. Bell icon.
2. `Notifications`.
3. Description.
4. Four labelled checkbox rows.
5. Back/Continue.

**Controls**

- Signal alerts.
- Trade executions.
- Risk warnings.
- System updates.

**States**

- Unsaved changes, saving, save failed, retry and continue policy.
- Continue must not falsely persist preferences unless each required preference save is confirmed.

**Dependency**

- CR-06 notification classification and retention.

### 19.5 Screen 5 — Platform walkthrough

**Purpose:** explain core product areas without claiming features are live or completed.

**Hierarchy**

1. Book icon.
2. `Product Overview`.
3. Five feature rows.
4. Command-palette tip.
5. Back/Continue.

**Controls**

- Informational only.
- Continue enabled.

**States**

- Static content, empty or unavailable feature preview if entitlement-specific.

**Dependency**

- D-02 role navigation and D-03 `/strategies` meaning.

### 19.6 Screen 6 — Paper-trade/validation gate

**Purpose:** explain the validation requirement and whether paper trading is mandatory.

**Hierarchy**

1. Microscope icon.
2. `Validation Period`.
3. Phase timeline.
4. Current implementation status.
5. Back/Continue.

**Controls**

- Informational only in source.
- Continue may proceed while owner policy may require a completed gate.

**States**

- Product copy not yet verified.
- `Complete`, `In Progress`, `Pending`, `Unavailable`, `Failed`.
- No fabricated 4-week or Sharpe threshold until D-05/D-11/D-12 confirms policy.

**Dependency**

- Marketplace/strategy eligibility and any proof that paper trading is authoritative.

### 19.7 Screen 7 — Regulatory and risk acknowledgement

**Purpose:** obtain the required versioned consent with durable evidence.

**Hierarchy**

1. Scale/risk icon.
2. `Acknowledgements`.
3. Scrollable risk/disclosure body.
4. GDPR/privacy checkbox.
5. Authorized-person/sanctions checkbox.
6. Risk acknowledgement checkbox.
7. Inline error.
8. Back/Complete Setup.

**Controls**

- Risk disclaimer checkbox is enabled only after disclosure is read/scrollable as policy requires.
- Final action is disabled until required checkboxes are true and no submission is pending.
- The UI must show consent document/version IDs, effective date and acceptance status.

**States**

- Loading disclosure versions.
- Reading/scroll required.
- Unsaved accepted state.
- Register pending.
- Consent persistence pending.
- Consent persistence failed: remain on step, retry.
- Registration failed: keep entered values and allow retry.
- Partially successful: show reconciliation required, never redirect.
- Complete: route to D-01-approved destination.

**Dependency**

- D-13/D-14 require mandatory security/identity fields, consent versions, persistence and retention.

## 20. Logout recovery contract

### 20.1 Normal outcome

1. Disable logout and show `Signing out…`.
2. Re-authenticate or confirm only if there are pending mutations.
3. Delete server session cookie.
4. Sign out Firebase session.
5. Clear account-context localStorage and sensitive client caches.
6. Redirect `/login` only after the confirmed cleanup policy succeeds.

### 20.2 Outcomes matrix

| Firebase sign-out | Server deletion | UI result |
|---|---|---|
| Success | Success | Confirmed signed out; redirect login |
| Success | Failure/unknown | Show `Local sign-out complete; secure cleanup incomplete`; offer retry server cleanup; do not show confirmed global logout |
| Failure/unknown | Success | Show `Server session ended; local sign-out incomplete`; offer retry Firebase sign-out or privacy-safe account switch |
| Failure | Failure | Show `Could not sign out`; preserve access and offer retry/support; do not redirect to public session |

The server must invalidate/revoke the session independently of UI success. Cookie deletion alone is not sufficient if server-side session validity remains.

**Permissions**

- Logout must not require account role checks.
- It must clear only the current principal's client context.
- It must not disclose server-session internals.

**Source mismatch**

Current source signs out Firebase and attempts server-session deletion before redirect, but redirects in a `finally` regardless of server result. That behavior must be corrected by an approved security contract.

## 21. Notification category and state matrix

The current topbar notification array is a mock fixture (`src/components/layout/topbar.tsx:24-27`). It must not be presented as authoritative.

| Category | Typical severity | Authoritative source | Read/acknowledgement | Retention proposal |
|---|---|---|---|---|
| Account | Info/Warning/Critical | Identity/session/account service | Mark read; security acknowledgement may be separate | Account security policy |
| Security | Warning/Critical | Identity/session/MFA/audit service | Explicit acknowledgement for recovery-critical actions | Security retention requirement |
| Platform | Info/Warning | Platform status/incident service | Read; optionally dismiss | Policy-defined incident history |
| Subscription | Info/Warning/Critical | Subscription/lifecycle service | Read; state-aware action; lifecycle event remains distinct | Subscription term/retention |
| Financial | Critical/Warning/Info | Ledger/payment/capital reconciliation | Read plus reconciliation acknowledgement if required | Financial audit/statement retention |
| Trading | Info/Warning/Critical | Execution/exchange/position service | Read; no auto-acknowledge of rejected/partial fills | Trade/audit retention |
| Critical Incident | Critical | Incident/reconciliation/operations service | Explicit acknowledge and escalation status | Incident and support retention |

Notification states:

- `Loading`
- `Unread`
- `Read`
- `Acknowledgement-required`
- `Acknowledged`
- `Action-required`
- `Reconciliation-required`
- `Expired`
- `Delivery-failed`
- `Unavailable`
- `Sample/Demo`

Read and acknowledgement are independent. Opening a notification must not automatically acknowledge a financial, trading or security action unless policy says otherwise.

Critical notifications must include text and icon plus a clear action. Color cannot carry severity.

Retentions and source ownership are **BLOCKED — SECURITY/IDENTITY** and **BLOCKED — FINANCIAL/OPERATIONAL** until D-10, D-12, D-13 and D-14 are resolved.

## 22. Updated evidence and reproducibility

**Git baseline**

- Branch: `feature/af-ai-initiative`
- HEAD: `50ca7561281430ac4df9ed58e509d80a2c244998`
- Worktree: dirty.
- No source modifications or runtime operations were performed for this review.

**Committed-source evidence vs working-tree evidence**

- HEAD alone is not sufficient to reproduce the shell because relevant shell and Subscriber files are modified or untracked.
- Tracked shell evidence includes modified `src/components/layout/sidebar.tsx`, `topbar.tsx`, `src/middleware.ts`, `src/app/(terminal)/layout.tsx`, and login/register files.
- Untracked shell/Subcriber evidence includes onboarding participation setup, account pages, shell context files and `backend/routes/subscriber_routes.py`.
- No patch archive, clean worktree snapshot or source hash for each dirty file was created.

**Relevant dirty paths**

- `src/components/layout/sidebar.tsx`
- `src/components/layout/topbar.tsx`
- `src/components/layout/mobile-nav.tsx`
- `src/components/layout/layout-shell.tsx`
- `src/components/subscriber/account-context-selector.tsx`
- `src/components/subscriber/subscriber-context.tsx`
- `src/components/subscriber/status-badges.tsx`
- `src/middleware.ts`
- `src/app/(auth)/onboarding/page.tsx`
- `src/app/(terminal)/layout.tsx`
- `src/app/(terminal)/marketplace/[id]/subscribe/page.tsx`
- `src/app/(terminal)/strategies/[subscriptionId]/page.tsx`
- `src/app/(terminal)/portfolio/positions/[id]/page.tsx`
- `src/app/(terminal)/account/exchanges/page.tsx`
- `backend/routes/subscriber_routes.py`

No browser appearance, accessibility scanner, keyboard-only browser run, mobile device rendering or live API result was verified.

## 23. Updated AF-006 dependency register

| AF-006 decision | Shell impact | Status |
|---|---|---|
| D-01 landing | Topbar, sidebar, mobile Home, auth return, onboarding completion | APPROVED |
| D-02 role navigation | Sidebar, mobile More, command palette, restricted route state | APPROVED WITH CONDITIONS |
| D-03 subscription workspace | Sidebar/strategies/workspace naming and active matching | APPROVED |
| D-04 allocation and activation | Account context, subscription entry, status/confirmation | APPROVED WITH CONDITIONS |
| D-05 subscription financial sequence | Request -> review -> reserve -> settle -> provision -> activate | APPROVED WITH CONDITIONS |
| D-06/D-08/D-09 lifecycle/termination/close | Status, notifications and contextual actions | OPEN |
| D-10/D-11 financial truth | Account context, top-level values, notification severity | OPEN |
| D-12 exchange | Exchange account status and shell banners | OPEN |
| D-13/D-14 security/verification | Account menu, logout, onboarding, verification | OPEN |
| D-15 accessibility/mobile | Shell breakpoints, overlays, target sizes and browser support | OPEN |

No AF-006 decision is resolved by this report.

## 25. Final shell correction — CR-08 current versus proposed navigation

### 25.1 Verified existing implementation

The current sidebar implementation is evidence of the worktree, not a role-approved Subscriber IA:

- `navItems` contains Overview, Marketplace, My Strategies, Portfolio, Positions, Signals, Executions, Capital, Allocations, Pool Details, Performance, Transactions, Statements, Incidents, Exchanges, Profile, Security and Preferences (`src/components/layout/sidebar.tsx:27-45`).
- `advancedItems` currently contains Proof Center and Creator Portal (`src/components/layout/sidebar.tsx:48-50`).
- The sidebar renders both items for any valid session without a role or entitlement gate (`src/components/layout/sidebar.tsx:91-159`).
- `/proofs` is public in middleware (`src/middleware.ts:49-77`) and should not be inferred to be Subscriber-private or entitlement-gated.
- `/creator/verification` and `/reviewer/queue` are role-sensitive surfaces. They must not appear in Subscriber navigation unless an owner explicitly grants a cross-role capability.
- Administrator destinations were not found in the Subscriber shell evidence. They must remain in a separate app/navigation if created.

### 25.2 Proposed Subscriber sidebar

The proposal is not current implementation:

| Group | Destinations |
|---|---|
| Workspace | Home, Marketplace, My Subscriptions |
| Trading | Portfolio, Positions, Signals, External Signals, Executions |
| Capital | Capital, Allocations, Pool Details, Transactions, Statements |
| Insights | Performance, Analytics, Market Intelligence, Backtesting |
| Account | Exchanges, Profile, Security, Preferences, Verification, Settings |

Proof Center may remain as a public/evidence destination only if route policy keeps it public or as a separate entitlement-gated resource. It is not an approved Subscriber-private “verification node.”

The current `Node Status` card is not a confirmed account or platform status. Proposed labels are `Loading`, `Service connected`, `Service degraded`, `Unavailable` or `Restricted`, sourced only from an authoritative health service.

## 26. Final shell correction — CR-09 mobile navigation closure

The mobile shell must use one five-destination contract:

| Position | Display | Route | Icon | More |
|---|---|---|---|---|
| 1 | Home | Canonical `/overview` pending D-01 | LayoutDashboard | No |
| 2 | Marketplace | `/marketplace` | Store | No |
| 3 | Portfolio | `/portfolio` | Wallet | No |
| 4 | Signals | `/signals` | Zap | No |
| 5 | More | Approved overflow menu | Menu | Yes |

The More menu groups all remaining approved Subscriber destinations:

- **Trading:** Positions, External Signals, Executions.
- **Capital:** Capital, Allocations, Pools, Transactions, Statements.
- **Insights:** Performance, Analytics, Market Intelligence, Backtesting.
- **Account:** Exchanges, Profile, Security, Preferences, Verification, Settings.
- **Other:** Incidents and any approved public evidence/resource page.

The current source’s six-item/four-primary-plus-two-overflow layout is not the final proposal. It must be reconciled to the five-destination contract and role-filtered. The mobile label proposal replaces `Alpha`, `Intel`, and `Assets` with recognizable product names.

Desktop and mobile nav are allowed to differ, but route metadata must supply both `desktopVisibility` and `mobileVisibility`.

## 27. Final shell correction — CR-10 AF-006 dependency mapping

The original AF-006 decision register is corrected as follows:

| Concern | AF-006 decision | Shell effect |
|---|---|---|
| Mandatory onboarding fields, profile persistence, consent retention | D-13 and D-14 | Onboarding/Account Security/Verification |
| Canonical landing and post-onboarding return | D-01 | Onboarding completion, login, `/overview`, `/dashboard`, `/` |
| Role navigation and route entitlements | D-02 | Sidebar, Mobile, palette, direct-route restricted state |
| `/strategies*` route purpose | D-03 | Workspace nav/active matching |
| Allocation economics | D-04 | Subscription review/account-context surface |
| Subscription approval/payment/reservation/settlement | D-05 | Marketplace review, status, notifications |
| State dimensions and provisioning retry | D-06 | Subscription/workspace/position status |
| Pause semantics | D-07 | Workspace pause/resume confirmation |
| Termination and residual capital release | D-08 | Termination confirmation, progress and final state |
| Position closure | D-09 | Position detail close states |
| Financial truth and reporting | D-10, D-11 | All account/capital/performance/statement context |
| Exchange disconnection/revocation | D-12 | Exchange page and status banners |
| MFA/password/session/lock/support | D-13 | Security/account menu/logout |
| Verification/consent/evidence | D-14 | Verification/onboarding/consent |
| Mobile/accessibility acceptance | D-15 | Shared shell and overlays |

No earlier report should map D-08 to onboarding completion or mandatory profile fields. D-08 is termination, closure and capital release.

## 28. Final shell correction — CR-11 logout/session recovery

### 28.1 Required state model

| State | Meaning | UI behavior |
|---|---|---|
| `SignedIn` | Firebase and application session both valid | Normal shell |
| `SignOutRequested` | Subscriber confirmed or initiated sign-out | Disable sign-out; show `Signing out` |
| `LocalSignOutComplete` | Firebase sign-out succeeded | No redirect until server cleanup/result is known |
| `ServerSessionRevoked` | Application session invalidated server-side | Protected routes deny access |
| `CleanupInProgress` | Server and client cleanup is running | Preserve restricted shell, suppress sensitive values |
| `CleanupFailed` | One cleanup step failed or result unknown | Restricted recovery state; retry server cleanup/privacy-safe action |
| `SignedOut` | Independent Firebase and server revocation confirmed | Clear sensitive client state and redirect login |
| `RestrictedRecovery` | Session state cannot be trusted | Hide account values and navigation; show retry, privacy-safe local action and support |

### 28.2 Authoritative server behavior

The current `DELETE /api/auth/session` handler returns success and expires the `__session` cookie (`src/app/api/auth/session/route.ts:82-90`). It does not maintain a server-side session allowlist or revoke a separate session from a different browser. HMAC cookie validity is stateless. Independent server revocation therefore must be defined by an approved session policy rather than inferred from cookie deletion.

Required server contract:

1. Revoke the current session identifier or invalidate server session state.
2. If supported, revoke all sessions for the account with separate confirmation.
3. Return revocation evidence and session-generation/epoch information.
4. Firebase sign-out and server revocation remain independently reported.
5. Never redirect to public login while a recovery outcome is unknown and protected account data remains accessible.

### 28.3 Outcome matrix

| Firebase | Server | Required UI |
|---|---|---|
| Success | Revoked | `SignedOut`; clear sensitive state; `/login` |
| Success | Unknown/failure | `RestrictedRecovery`; retry server revoke; do not claim global sign-out |
| Failure/unknown | Revoked | `RestrictedRecovery`; server is secure, offer local Firebase retry and redirect only when policy permits |
| Failure/unknown | Unknown/failure | `RestrictedRecovery`; keep navigation restricted; offer retry/support; do not expose account data |

### 28.4 Sensitive client cleanup

On sign-out, clear or isolate:

- selected account ID;
- cached account/position/subscription/statement data;
- notification cache;
- chat history if it is session-scoped;
- provider or draft mutation state;
- role/entitlement cache;
- deep-link return state except a privacy-safe login redirect.

Browser storage must be cleared only for the current principal and must not display success before the server/session policy confirms.

## 29. Final shell correction — CR-12 route matching, aliases and breadcrumbs

### 29.1 Matching precedence

Apply route metadata in this order:

1. Exact public/auth route.
2. Exact terminal route.
3. Highest-specificity dynamic route.
4. Approved alias/redirect.
5. Longest matching ancestor breadcrumb.
6. Restricted/unknown route fallback.

Dynamic routes must match by segment, for example:

- `/marketplace/[id]`
- `/marketplace/[id]/subscribe`
- `/strategies/[subscriptionId]`
- `/portfolio/positions/[id]`
- `/capital/pools/[id]`

`/marketplace/[id]/subscribe` must not match `/marketplace/[id]` for active-state or breadcrumb purposes; exact route metadata takes precedence.

### 29.2 Alias rules

| Current or proposed route | Proposed alias behavior | Approval |
|---|---|---|
| `/dashboard` | Redirect to D-01-approved Subscriber home unless assigned another persona | OPEN |
| `/` | Public marketing while not authenticated; signed-in Home behavior only after D-01 | OPEN |
| `/overview` | Canonical proposed Subscriber home | OPEN |
| `/strategies/[subscriptionId]` | Subscription workspace only; Creator routes remain separate | OPEN |

Aliases use server-side redirects only after role/ownership authorization. Unauthorized deep links remain a restricted state, not a redirect that reveals private entity details.

### 29.3 Breadcrumb contract

Provide route metadata with:

- `breadcrumbLabel`
- `breadcrumbParent`
- `dynamicLabelResolver`
- `activePatterns`
- `aliases`
- `role`
- `entitlement`

Breadcrumbs must show product names, not IDs. Example:

- Marketplace > Strategy Name > Subscription Review
- Portfolio > Positions > Instrument Name
- Strategies > Strategy Name
- Capital > Pools > Pool Name

The page title and breadcrumb label resolve from server/entity metadata, never `pathname` last segment or raw route ID.

### 29.4 Active precedence

An item is active only when:

1. exact `activePatterns` match the current route;
2. dynamic descendant patterns match only after the parent route is valid;
3. the route is within an approved context, not merely a URL prefix;
4. no role entitlement is missing.

Avoid broad prefix matching that marks `/portfolio` active for every `/portfolio/positions/[id]` route unless D-02/D-03 explicitly approve grouped active context.

## 30. Final shell correction — CR-13 notification state and data contract

### 30.1 Separate dimensions

Notifications must separate:

| Dimension | States |
|---|---|
| Delivery | `QUEUED`, `DELIVERED`, `FAILED`, `EXPIRED`, `UNAVAILABLE` |
| Reading | `UNREAD`, `READ` |
| Acknowledgement | `NOT_REQUIRED`, `ACKNOWLEDGED` or `ACKNOWLEDGEMENT_REQUIRED` |
| Action | `NONE`, `ACTION_AVAILABLE`, `ACTION_COMPLETED`, `ACTION_EXPIRED` |
| Resolution | `OPEN`, `IN_PROGRESS`, `RECONCILIATION_REQUIRED`, `RESOLVED`, `FAILED` |

Opening a notification marks it read only if policy separates reading. It must not acknowledge financial, trading or security operations implicitly.

### 30.2 Notification data contract

Each notification must carry:

- stable notification ID;
- owner/principal ID;
- category;
- severity;
- title/message;
- source system;
- event/correlation ID;
- created and event timestamps;
- delivery state;
- read state and timestamp;
- acknowledgement requirement/state;
- action type/target;
- resolution state;
- retention/expiry;
- accessibility text and action label.

The current `Notification` type has only `id`, `userId`, `type`, `title`, `message`, `read`, `critical`, `createdAt`. It is insufficient for the required separation.

The current topbar array is fixed mock data. It must be labeled `Sample/Demo` or removed; it is not an authoritative notification feed.

### 30.3 Category matrix

| Category | Resolution authority | Acknowledgement | Operational effect |
|---|---|---|---|
| Account | Identity/account service | Read normally; security-sensitive changes may require acknowledgement | No trading effect |
| Security | Identity/MFA/session/audit service | Explicit acknowledgement | May require reauthentication or session action |
| Platform | Platform status/incident service | Read/dismiss | May block features globally |
| Subscription | Subscription lifecycle service | Read; action to workspace; lifecycle remains distinct | No cancellation unless explicit action |
| Financial | Ledger/payment/capital reconciliation | Read plus reconciliation acknowledgement if required | May freeze duplicate capital operations |
| Trading | Execution/position/exchange service | Read; partial/rejected fills not auto-acknowledged | May affect position/order context |
| Critical incident | Incident/Operations service | Explicit acknowledgement/escalation | May block, terminate or require intervention |

No notification category may imply that a state is resolved until its authoritative service confirms it.

## 31. Final shell correction — CR-14 icon semantics and grouping

Use recognizable names and semantic icons. Avoid branding jargon and decorative status cues.

| Area | Proposed icon | Meaning |
|---|---|---|
| Home | LayoutDashboard | Overview |
| Marketplace | Store | Strategy discovery |
| Subscriptions | Target or Repeat | Own subscribed strategies |
| Portfolio | Wallet | Account exposure and positions |
| Positions | Activity or ListTree | Position records |
| Signals | Zap | Signals |
| External Signals | Share2 | External ingestion |
| Executions | ListChecks or Cpu | Orders/fills |
| Capital | Landmark or BarChart3 | Account capital |
| Allocations | PieChart or Share2 | Capital assignment |
| Pools | Layers | Managed pools |
| Performance | TrendingUp | Performance |
| Analytics | ChartNoAxesCombined | Analytics |
| Transactions | ArrowLeftRight | Ledger history |
| Statements | FileText | Reports |
| Exchanges | Cable or Link | Connections |
| Profile | UserCircle | Account identity |
| Security | ShieldCheck | Security |
| Preferences | SlidersHorizontal | Personal settings |
| Settings | Settings | Configuration |
| Incidents | AlertTriangle | Account/operational incidents |
| Notifications | Bell | Notifications |
| Search | Search | Route/search |
| Chat | MessageSquare | AI assistant |
| Logout | LogOut | Sign out |

Icons must always accompany an accessible name and must not be the sole severity/action signal.

## 32. Final corrected acceptance checklist

| Criterion | Closure |
|---|---|
| Existing vs proposed navigation separated | Complete |
| Single mobile five-destination contract | Complete for specification; owner approval pending |
| D-08 dependency corrected | Complete |
| Logout server-independent recovery | Complete as proposed; implementation unverified |
| Route precedence/dynamic aliases/breadcrumbs | Complete as proposed |
| Notification dimensions/data | Complete as proposal |
| Icon semantics/grouping | Complete for specification |
| Role/entitlement authorization | APPROVED WITH CONDITIONS — D-02 |
| Canonical landing | APPROVED — D-01 |
| Subscription/financial/exchange behavior | D-04/D-05 partly approved; D-06 through D-12 open |
| Runtime appearance/accessibility | NOT VERIFIED |

AF-006 D-01, D-02 and D-03 are approved; D-04 is approved with conditions; D-05 sequence and mandatory review are approved with financial mechanics open. D-06 through D-15 remain open unless separately approved.

## 33. Final repository evidence

- `src/app/layout.tsx`
- `src/app/(auth)/layout.tsx`
- `src/app/(auth)/onboarding/page.tsx`
- `src/app/(terminal)/layout.tsx`
- `src/components/layout/layout-shell.tsx`
- `src/components/layout/sidebar.tsx`
- `src/components/layout/topbar.tsx`
- `src/components/layout/mobile-nav.tsx`
- `src/components/shared/command-palette.tsx`
- `src/components/chat/chat-panel.tsx`
- `src/components/subscriber/account-context-selector.tsx`
- `src/components/subscriber/subscriber-context.tsx`
- `src/components/subscriber/status-badges.tsx`
- `src/components/ui/sidebar.tsx`
- `src/middleware.ts`
- `src/app/globals.css`
- `backend/routes/subscriber_routes.py`

No source, schema, migration, configuration or deployment was modified.

## 34. Final CR-15 through CR-19 closure

### CR-15 — Independent authentication and application-session operations

Logout is split into four independent operations:

1. **Unsaved local mutation check:** Identify draft, pending request and unsaved preference state.
2. **Application-session invalidation:** Revoke or invalidate the server-side application session. Current source deletes the HMAC `__session` cookie, but that does not independently prove server allowlist or refresh-token revocation.
3. **Firebase client sign-out:** Sign out the browser Firebase auth state.
4. **Optional provider/token revocation:** Refresh tokens or provider-level sessions require a separate approved operation. It must not be inferred from Firebase `signOut()` or cookie deletion.

The UI must report these dimensions separately where they differ. A successful application-session revocation makes account routes unavailable even if a Firebase client state remains; a successful Firebase sign-out does not prove the application cookie was revoked.

### CR-16 — Unsaved versus in-flight state

Before sign-out:

| State | UI behavior |
|---|---|
| Unsaved local changes only | Offer `Save`, `Discard and sign out`, or `Cancel`; do not initiate server logout until choice |
| In-flight read-only query | Cancel/ignore where safe; retain no account state after logout |
| In-flight mutation | Disable sign-out or require explicit discard/cancel policy; never let an unknown financial mutation leave as if cancelled |
| Server-confirmed mutation complete | Clear sensitive caches and continue sign-out |
| Unknown/timeout mutation | Enter `RestrictedRecovery`; require reconciliation/support before destructive client cleanup |

Draft data from onboarding/preferences/chat must be separated from financial mutations. Clearing local draft storage must not imply that the server operation was cancelled.

### CR-17 — Canonical route metadata schema

Route metadata has one canonical object. Legacy fields in navigation components must be derived from it, not maintained separately.

```text
RouteMetadata {
  id
  routePattern
  canonicalPath
  aliases[]
  title
  breadcrumbLabel
  breadcrumbParentId
  dynamicLabelSource?
  navGroup
  roles[]
  entitlements[]
  desktopVisibility
  mobileVisibility
  paletteVisibility
  activePatterns[]
  exactMatchOnly
  sensitiveDataClass
  ownerCheckRequired
  icon
  keywords[]
}
```

Rules:

- `canonicalPath` is the approved public facing route.
- `aliases` are only server-reviewed alternate paths.
- `activePatterns` are normalized from route metadata and take precedence over raw pathname prefix logic.
- `breadcrumbParentId` establishes hierarchy independently of URL segments.
- `dynamicLabelSource` resolves entity names without exposing raw IDs.
- `roles`, `entitlements`, `ownerCheckRequired` and `sensitiveDataClass` are authorization/display metadata; they never replace backend enforcement.
- Sidebar, mobile, palette, topbar title and breadcrumbs consume this object.

No second route-name/active-state schema may be maintained in separate components.

### CR-18 — Onboarding navigation and completion separation

Onboarding has four independent concerns:

1. **Navigation:** current step/back/continue state is local to the wizard.
2. **Preference persistence:** risk and notification choices may be saved independently; failure must not be reported as consent or account completion.
3. **Mandatory consent persistence:** GDPR/privacy, sanctions/authorization and risk acknowledgement are separate versioned evidence. Failure keeps completion unavailable.
4. **Onboarding completion:** canonical completion record exists only after all D-13/D-14 mandatory prerequisites and required persistence calls succeed.

The seven steps must not call the final action “Initialize Node Cluster” or imply a complete terminal handshake merely because local checkboxes are checked.

Post-completion destination:

- D-01 remains OPEN.
- Proposed destination is `/overview`.
- `/` remains public marketing or ambiguity is resolved separately.
- Any consent/registration partial success produces `Reconciliation required`, not redirect-to-success.

### CR-19 — Navigation numbering and terminology

Final terminology and numbering rules:

- Use `Desktop sidebar`, `Top bar`, `Mobile bottom navigation`, `Command palette`, `Chat drawer`, `Account context`, `Notifications`.
- Use `Overview`, `Marketplace`, `Subscriptions`, `Portfolio`, `Positions`, `Signals`, `External Signals`, `Executions`, `Capital`, `Allocations`, `Pools`, `Performance`, `Analytics`, `Transactions`, `Statements`, `Exchanges`, `Profile`, `Security`, `Preferences`, `Settings`.
- Avoid “Node”, “Handshake”, “Traverse”, “Institutional Sync”, “Core Sync” in functional labels.
- Preserve AlphaForge brand styling only; it does not authorize internal terminology in controls.
- Section numbering is sequential in this report. The former duplicated “24” repository-evidence heading is removed by treating repository evidence as section 33 and corrections as sections 34+.

### Final closure status

AF-SUBSCRIBER-UI-001 is the closed application-shell design baseline only for structure and state presentation. The following remain outside approval:

- D-01 canonical landing.
- D-02 role navigation.
- D-04/D-05 allocation and subscription economics.
- D-10/D-11 financial reporting.
- D-12 exchange lifecycle.
- D-13/D-14 security/verification/consent.
- D-15 mobile/browser/accessibility acceptance.

These decisions must remain OPEN until separate owner evidence exists.
