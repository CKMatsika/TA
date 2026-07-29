# Curriculum Structure

The platform supports both ZIMSEC and Cambridge curricula with a unified hierarchical structure.

## Hierarchy

```
Authority (ZIMSEC / Cambridge)
  └── Curriculum Framework (e.g. "ZIMSEC O-Level")
       └── Programme (e.g. "Ordinary Level")
            └── Level (e.g. "Form 3-4")
                 └── Subject (e.g. "Mathematics")
                      └── Unit (e.g. "Algebra")
                           └── Topic (e.g. "Linear Equations")
                                └── Lesson (e.g. "Introduction to Linear Equations")
                                     └── Resources
```

## Curriculum Codes

Each lesson has a unique curriculum code following the pattern:
`{AUTHORITY}-{LEVEL}-{SUBJECT}-UNIT{UNIT}-TOPIC{TOPIC}-LESSON{NO}`

Example: `ZIMSEC-O-LEVEL-MATH-UNIT1-TOPIC2-LESSON3`

## Versioning

- `SyllabusVersion` tracks syllabus revisions with validity periods
- `CurriculumLessonVersion` tracks every edit to a lesson
- Rollback to any previous version is supported

## Models

| Model | Description |
|-------|-------------|
| CurriculumAuthority | ZIMSEC, Cambridge, etc. |
| CurriculumFramework | Curriculum grouping within an authority |
| CurriculumProgramme | O-Level, A-Level, etc. |
| CurriculumLevel | Form/grade levels |
| SubjectOffering | Subjects offered at a level |
| Syllabus | Subject syllabus |
| SyllabusVersion | Versioned syllabus document |
| CurriculumLesson | Individual curriculum-authoritative lesson |
