# Review Workflow

Content follows a strict review lifecycle. Nothing is auto-published.

## Lifecycle

```
                      ┌──────────┐
                      │  DRAFT   │
                      └────┬─────┘
                           │ AI Generation
                      ┌────▼─────┐
                      │ AI GEN'D │
                      └────┬─────┘
                           │ Human edit
                      ┌────▼─────┐
                      │  EDITED  │
                      └────┬─────┘
                           │ Submit
                      ┌────▼─────┐
                      │ SUBMITTED│
                      └────┬─────┘
                           │
              ┌────────────┼────────────┐
              │            │            │
         ┌────▼────┐ ┌────▼────┐ ┌────▼────┐
         │  PEER   │ │ QUALITY │ │ FINAL   │
         │ REVIEW  │ │ REVIEW  │ │ APPROVAL│
         └────┬────┘ └────┬────┘ └────┬────┘
              │            │            │
              └────────────┼────────────┘
                           │
                    ┌──────▼──────┐
              ┌─────┤  APPROVED   ├─────┐
              │     └─────────────┘     │
              │ Reject / Changes        │
        ┌─────▼──────┐          ┌──────▼──────┐
        │  RETURNED  │          │  PUBLISHED  │
        └────────────┘          └──────┬──────┘
                                       │
                                  ┌────▼──────┐
                                  │  ARCHIVED │
                                  └───────────┘
```

## Review Types

| Type | Description |
|------|-------------|
| PEER_REVIEW | Another specialist reviews for accuracy |
| QUALITY_REVIEW | Quality assurance check |
| FINAL_APPROVAL | Final sign-off before publishing |

## Review Decisions

| Decision | Effect |
|----------|--------|
| APPROVED | Lesson moves toward next stage |
| CHANGES_REQUESTED | Lesson returns to DRAFT with comments |
| REJECTED | Lesson rejected, creator must re-submit |

## Rules

- Nothing bypasses review (no auto-publish)
- AI generates content — humans review and approve
- Every review action is audited
- Rejection requires a reason/comment
