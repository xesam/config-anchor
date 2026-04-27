# API

## Entry point

```js
const { createAnchor } = require('config-anchor');
```

TypeScript consumers can provide a config shape:

```ts
import { createAnchor } from 'config-anchor';

type AppConfig = {
  server?: {
    port?: number;
  };
};

const anchor = createAnchor<AppConfig>({
  fileName: 'config.json5',
  search: ['upward', 'home']
});
```

## `createAnchor(options)`

Creates an anchor bound to one resolved config file path.

`createAnchor<T>()` returns `ConfigAnchor<T>`.

### Options

- `path`: explicit file path; if present, `fileName` and `search` are not required
- `fileName`: target file name used by search-based resolution
- `name`: app name, required for `xdg` search entries
- `search`: ordered search list; defaults to `['cwd', 'home']`
- `cwd`: base directory for `cwd` search and relative `path`
- `home`: base directory for `home` search
- `xdgDir`: overrides `$XDG_CONFIG_HOME` or `~/.config`
- `sourceDir`: base directory for `source` search

### Search entry types

- `'cwd'`
- `'upward'`
- `'home'`
- `'xdg'`
- `'source'`
- `{ type: 'path', value: string }`

`upward` starts at `cwd` and walks parent directories until it finds the target file.

Resolution returns the first existing candidate. If nothing exists, it falls back to the `cwd` candidate when available, otherwise the first configured candidate.

### Search strategy guidance

Use `'cwd'` when config is expected to live exactly where the command is run.

Use `'upward'` when config should be discovered from a project root while commands may run in nested directories.

Example:

```js
createAnchor({
  fileName: 'config.json5',
  search: ['upward', 'home']
});
```

With that configuration, the resolver:

1. checks `cwd/config.json5`
2. checks each parent directory
3. stops at the first hit
4. falls back to `cwd/config.json5` if nothing exists

Use `'upward'` before `'xdg'` or `'home'` when project-local config should override user-level config.

## ConfigAnchor methods

### `path()`

Returns the resolved config file path.

### `exists()` / `existsSync()`

Checks whether the resolved config file exists.

### `read()` / `readSync()`

Reads the full config object.

- missing files return `{}`
- malformed JSON5 throws

### `get(path, defaultValue)` / `getSync(path, defaultValue)`

Reads a nested value by dot-path or string array.

- missing values return `defaultValue`
- omitted `defaultValue` returns `undefined`

### `has(path)` / `hasSync(path)`

Checks whether a nested path exists.

### `write(value)` / `writeSync(value)`

Replaces the full config document with `value`.

- non-object roots normalize to `{}`

### `set(path, value)` / `setSync(path, value)`

Writes a nested value and persists the full config file.

- missing parent objects are created automatically

### `delete(path)` / `deleteSync(path)`

Deletes a nested value and persists the full config file.

### `update(updater)` / `updateSync(updater)`

Runs a single read-modify-write cycle against the config object.

- `updater` receives a mutable draft object
- if `updater` returns `undefined`, the mutated draft is written
- if `updater` returns an object, that object replaces the draft
- async `update()` supports async updaters
- this is the preferred API for grouped changes

## Serialization rules

- Files are read as JSON5.
- Files are written as normalized JSON5.
- Original comments and formatting are not preserved.
- Parent directories are created automatically.
- Writes are atomic within the target directory.
