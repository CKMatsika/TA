# Accessibility Testing

## Scope

Accessibility testing applies to the frontend (UI) layer. This backend provides the API that powers accessible interfaces. The following guidance ensures frontend implementations meet WCAG 2.1 AA standards.

## Frontend Guidelines

### Keyboard Navigation
- All interactive elements must be reachable via Tab key
- Focus indicators must be visible (minimum 3:1 contrast ratio)
- No keyboard traps in modals, menus, or forms

### Screen Reader Support
- All form inputs must have associated `<label>` elements
- Dynamic content updates must use `aria-live` regions
- Images must have meaningful `alt` text
- Icons must have `aria-hidden="true"` with text alternatives
- Status messages (success/error) must use `role="status"` or `role="alert"`

### Color & Contrast
- Text contrast ratio: minimum 4.5:1 (AA) for normal text, 3:1 for large text
- Non-text elements (icons, charts) must have 3:1 contrast
- Color must not be the sole means of conveying information

### Adaptive Learning Specific

| Component | Accessibility Consideration |
|-----------|---------------------------|
| Knowledge Map | Keyboard-navigable graph nodes, aria for relationships |
| Study Schedule | Clear heading hierarchy, table with proper scope attributes |
| Challenge Leaderboard | Sortable table with aria-sort |
| Coach Chat | ARIA live region for new messages, focus management |
| Certificate Verification | Semantic HTML, proper heading structure |
| Mock Exam Timer | Live region updates for countdown |

### Testing Tools

- **Automated**: axe DevTools, Lighthouse, WAVE
- **Manual**: Keyboard-only navigation, screen reader (NVDA/VoiceOver)
- **Color**: Colour Contrast Analyser, Sim Daltonism

### Acceptance Criteria

- Pass axe-core with zero critical/serious violations
- Fully navigable via keyboard
- Screen reader correctly announces all dynamic content
- No color-only indicators
- Touch targets minimum 44x44px on mobile
