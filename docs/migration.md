# Migration

## Current migration stance

This version is a compatibility-focused upgrade. Existing consumers of the `Config` class should continue to work.

## What stays the same

- package entry still exports `Config`
- CommonJS usage stays the same
- `load(...keys)` and `loadSync(...keys)` still read nested values
- `dump(data, ...keys)` and `dumpSync(data, ...keys)` still write nested values
- search order stays the same

## What is added

- `resolve()`
- `exists()` and `existsSync()`
- `has()` and `hasSync()`
- safer nested writes
- atomic writes
- automatic parent directory creation

## Behavior clarifications

- `load(...keys)` and `loadSync(...keys)` now return `undefined` for nested reads when the file does not exist.
- writes reformat the entire JSON5 file.
- parse errors are surfaced instead of being hidden.

## Suggested migration steps

1. Keep existing `Config` usage unchanged.
2. Replace ad-hoc file checks with `exists()` or `existsSync()`.
3. Replace value-truthiness checks with `has()` or `hasSync()` when you need to distinguish missing keys from falsy values.
4. If your code depends on original formatting or comments surviving writes, treat current write behavior as destructive normalization.
