# Accessibility Audit & Remediation Report (WCAG 2.1 AA)

## Scope
This audit covers the StellarKraal frontend pages and interactive components:
- Landing page (`app/page.tsx`)
- Investor Loan Marketplace (`app/investor/page.tsx`)
- Farmer Kraal Dashboard & Register Animal Modal (`app/farmer/page.tsx`)
- Livestock Card (`components/AnimalCard.tsx`)
- Wallet Connection & Mobile Wallet Modal (`components/WalletButton.tsx`, `components/MobileWalletModal.tsx`)

Automated checks are enforced in CI via `@axe-core/playwright` (`wcag2a`, `wcag2aa` rulesets) in `e2e/scenarios/10-accessibility-audit.spec.ts`, complemented by React Testing Library / Jest unit tests in `components/__tests__/accessibility.test.tsx`.

---

## Initial Audit Findings & Severity

| ID | Location | WCAG 2.1 AA Criterion | Severity | Finding |
|----|----------|----------------------|----------|---------|
| A11Y-01 | `app/investor/page.tsx` | 1.3.1 Info and Relationships | **Serious** | Data table `<th>` headers lacked `scope="col"` and the table lacked a `<caption>` or `aria-label`. |
| A11Y-02 | `app/investor/page.tsx`, `components/AnimalCard.tsx` | 1.3.1 Info and Relationships / 1.1.1 Non-text Content | **Serious** | Numeric financial values (appraised value, loan principal, LTV) omitted currency/ratio units (`USDC`, `loan-to-value`) in accessible text/labels. |
| A11Y-03 | `app/investor/page.tsx`, `components/AnimalCard.tsx` | 1.4.1 Use of Color / 4.1.2 Name, Role, Value | **Serious** | Status badges (`ACTIVE`, `REPAID`, `LIQUIDATED`, `VERIFIED`, `PENDING`, `LOCKED`) relied on visual styling without explicit `aria-label` status context. |
| A11Y-04 | `app/farmer/page.tsx` | 4.1.2 Name, Role, Value / 2.1.2 No Keyboard Trap / 2.4.3 Focus Order | **Critical** | The Register Animal modal lacked `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `Escape` key dismissal, focus trapping, and focus restoration to `#btn-register-animal` on close. |
| A11Y-05 | `components/MobileWalletModal.tsx` | 2.4.3 Focus Order | **Serious** | Modal supported `Escape` dismissal and initial focus, but did not trap `Tab`/`Shift+Tab` focus within the dialog or restore focus to the triggering button on close. |
| A11Y-06 | `app/page.tsx`, `app/investor/page.tsx`, `app/farmer/page.tsx`, `components/AnimalCard.tsx` | 1.4.3 Contrast (Minimum) | **Serious** | `text-gray-500` (`#6b7280`, ~3.60:1) and `text-gray-600` (`#4b5563`, ~2.31:1) on `#0f1a0f` / `#111a11` dark backgrounds failed the 4.5:1 minimum contrast ratio for normal text. |
| A11Y-07 | `app/investor/page.tsx`, `app/farmer/page.tsx`, `components/WalletButton.tsx`, `app/page.tsx` | 2.4.7 Focus Visible / 1.1.1 Non-text Content | **Moderate** | Interactive buttons and links lacked explicit visible focus rings; decorative emojis (`🐄`, `🌾`, `💰`) and status dots were exposed to screen readers. |

---

## Remediation Applied

1. **Semantic Data Tables (`app/investor/page.tsx`)**
   - Added `aria-label` and `<caption className="sr-only">` describing the loan marketplace table.
   - Added `scope="col"` to all `<th>` column headers.
   - Added screen-reader units (`<span className="sr-only"> USDC</span>` and `<span className="sr-only"> loan-to-value</span>`) to monetary and percentage cells.
   - Added descriptive `aria-label` on `Fund Loan` action buttons and an accessible empty-state row.
   - Added `role="status"` and `aria-busy="true"` to loading skeletons.

2. **Status Badges (`app/investor/page.tsx`, `components/AnimalCard.tsx`)**
   - Added `aria-label={`Loan status: ${loan.status}`}` and `aria-label={`Verification status: ${animal.verificationStatus}`}` so status is explicitly announced regardless of color perception.

3. **Modal Focus Management (`lib/useFocusTrap.ts`, `app/farmer/page.tsx`, `components/MobileWalletModal.tsx`)**
   - Created a shared `useFocusTrap` hook that moves focus into the dialog on open, traps `Tab` / `Shift+Tab` within focusable dialog elements, closes on `Escape`, and restores focus to the triggering element on close.
   - Added `role="dialog"`, `aria-modal="true"`, and `aria-labelledby="register-animal-modal-title"` to the Register Animal modal in `app/farmer/page.tsx`.

4. **Color Contrast, Focus Rings & Decorative Content (`app/page.tsx`, `app/investor/page.tsx`, `app/farmer/page.tsx`, `components/AnimalCard.tsx`, `components/WalletButton.tsx`)**
   - Replaced `text-gray-500` and `text-gray-600` on dark surfaces with `text-gray-400` / `text-gray-300` (>6.6:1 contrast ratio on `#0f1a0f`).
   - Added `focus:outline-none focus:ring-2` styles to all buttons, links, inputs, and selects.
   - Marked decorative emojis and indicator dots with `aria-hidden="true"`.

5. **CI Verification**
   - Added `e2e/scenarios/10-accessibility-audit.spec.ts` using `@axe-core/playwright` (`wcag2a`, `wcag2aa`) to fail the CI E2E job if any critical, serious, or other WCAG 2.1 AA violations are introduced.
   - Added `components/__tests__/accessibility.test.tsx` to verify semantic table markup, unit announcements, status labels, and modal focus trapping in Jest.
