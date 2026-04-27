# Positioning

## One-line definition

`config-anchor` is a JSON5 config locator and reader/writer for projects that want one predictable local config convention.

## What it is for

This library is intended for:

- CLI tools
- developer utilities
- internal SDKs
- small applications with local config files
- tools that may be executed from nested project directories

Its main value is not feature breadth. Its value is turning config discovery into a first-class primitive and standardizing JSON5 as the config format.

## Problems it solves

- Repeating config file search logic across projects
- Repeating upward project-root config discovery
- Mixing config formats between tools
- Repeating simple nested get/set/delete helpers
- Re-implementing the same local config persistence behavior

## Non-goals

This library is not trying to be:

- an environment-aware application config framework
- a schema validation system
- a config layering engine
- a remote config client

## Why JSON5

JSON5 is a practical default for human-edited local config because it allows:

- comments
- trailing commas
- a more forgiving editing experience than strict JSON

The current writer normalizes the file on save, so JSON5 syntax is supported but original formatting is not preserved.

## Comparison to more mature tools

`config-anchor` is intentionally smaller than broader config libraries.

- `node-config`: better when you need environment-based app config and layered deployment rules.
- `convict`: better when you need schema, defaults, validation, and documented config contracts.
- `cosmiconfig`: better when you need flexible config discovery across many file formats and conventions.
- `rc`: better when you want to merge rc files, env vars, and command-line options.

## Product boundary

The core contract of this library is:

1. resolve a config anchor from a search strategy
2. read JSON5 data
3. get, set, and delete nested values
4. persist the result safely

Anything beyond that should be added only if it strengthens that contract.
