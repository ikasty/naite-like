# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.0] - 2026-11-17

Synced with upstream [cartanova-ai/sonamu@8e8aa01](https://github.com/cartanova-ai/sonamu/tree/8e8aa0185bff42ac096c4205f873c3dbb33881a7/modules/sonamu/src/naite).

### Added

- `Naite.getAllTraces()` exporting traces as `SerializedTrace[]` (JSON-coerced, with a warning for non-serializable values)
- `isSerializable()` utility
- `NaiteEventRegistry` interface for typed keys via module augmentation
- Generic `NaiteQuery<Payload>`; `result()` returns `NaiteResult<Payload>`, `first()`/`last()`/`at()` return `Payload`
- `NaiteData`, `NaiteResult`, `SerializedTrace`, `SerializableCheckResult` type exports

### Fixed

- `where()` ordering operators (`>`, `<`, `>=`, `<=`) now only match when both values are numbers or strings (e.g. `null >= 0` no longer matches)
- `where('includes')` now requires both values to be strings

### Removed

- **BREAKING**: `Naite.d()`, `Naite.i()`, `Naite.w()`, `Naite.e()` logging methods (removed upstream; they logged unconditionally, even outside tests)

## [0.1.0] - 2025-12-02

### Added

- Initial release of Naite test framework
- Core tracing functionality with `Naite.t()`
- Query system with `NaiteQuery` class
  - `.result()`, `.first()`, `.last()`, `.at()` methods
  - `.fromFile()` for file-based filtering
  - `.fromFunction()` for function-based filtering
  - `.where()` for conditional filtering
  - `.getTraces()` for raw trace access
- AsyncLocalStorage-based context management
  - `runWithContext()` for creating new contexts
  - `runWithExistingContext()` for shared contexts
  - `getContext()` for accessing current context
- Wildcard pattern matching for trace keys
- Stack trace collection for each trace
- Zero runtime dependencies
- Full TypeScript support with type definitions
- Comprehensive test suite (76 tests)
- Complete documentation with examples

### Features

- **Zero Dependencies**: Uses only Node.js built-in modules
- **Type Safe**: Full TypeScript support with strict typing
- **Test Isolated**: AsyncLocalStorage ensures test isolation
- **Pattern Matching**: Wildcard support for hierarchical keys
- **Production Ready**: Dead code elimination removes traces in production
- **Node.js 12.17+**: Compatible with Node.js >= 12.17.0

### Documentation

- Comprehensive README with API documentation
- Usage examples for common scenarios
- Examples directory with runnable code
- JSDoc comments throughout the codebase
