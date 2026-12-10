# Requirements: quiz-engine
Status: Implemented in Sprint 01

Question selection, shuffling and scoring.

1. The system shall select questions by mode: all, domain, competency, never-answered, incorrect, favorites, smart-review.
2. The system shall not repeat a question within a session.
3. When options are shuffled, the system shall preserve option ids and correct answers.
4. The system shall score multi-answer questions only on exact set match.
5. Selection with the same seed shall be reproducible.
