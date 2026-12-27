# Requirements: multicertification-core
Status: Implemented in Sprint 01

Shared engine with one configuration per certification.

1. The system shall load each certification from its own configuration (id, name, code, level, body, domains, weights).
2. When a certification is added to the registry, the system shall expose it without changes to core modules.
3. The system shall keep progress, history and settings separated per certification id.
4. Domain weights of each certification shall sum to 100.
