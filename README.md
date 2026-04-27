# config-anchor

[简体中文](README.zh-CN.md)

`config-anchor` is a JSON5 config locator and reader/writer for local tools.

It is built around one idea: define where config should be searched, then use one small API to read and update that file.

## Install

```sh
npm install config-anchor
```

## Usage

```js
const { createAnchor } = require('config-anchor');

const anchor = createAnchor({
  name: 'demo-app',
  fileName: 'config.json5',
  search: ['upward', 'xdg', 'home']
});

// anchor is a ConfigAnchor instance
const config = await anchor.read();
const port = await anchor.get('server.port', 3000);

await anchor.update(draft => {
  draft.server = draft.server || {};
  draft.server.port = 8080;
  delete draft.server.host;
});
```

```ts
import { createAnchor } from 'config-anchor';

type AppConfig = {
  server?: {
    port?: number;
    host?: string;
  };
};

const anchor = createAnchor<AppConfig>({
  fileName: 'config.json5',
  search: ['upward', 'xdg', 'home']
});

// anchor is a ConfigAnchor<AppConfig> instance
const config = await anchor.read();
const port = config.server?.port;
```

## Path Resolution

Use either a fixed path or a search strategy.

```js
const anchor = createAnchor({
  path: './config/local.json5'
});
```

```js
const anchor = createAnchor({
  name: 'demo-app',
  fileName: 'config.json5',
  search: ['upward', 'xdg', 'home']
});
```

### Recommended Search Patterns

Use `upward` when config should be shared by a project tree:

```js
const anchor = createAnchor({
  fileName: 'config.json5',
  search: ['upward', 'home']
});
```

This is useful for:

- monorepos
- nested CLI entrypoints
- scripts executed from subdirectories

In that setup, `config-anchor` checks:

1. the current working directory
2. its parent directory
3. the next parent directory
4. continues upward until filesystem root
5. if nothing is found, falls back to `cwd/config.json5`

Use `upward` with `xdg` or `home` when you want project-local config first and user-level config second:

```js
const anchor = createAnchor({
  name: 'demo-app',
  fileName: 'config.json5',
  search: ['upward', 'xdg', 'home']
});
```

Supported search entries:

- `cwd`
- `upward`
- `home`
- `xdg`
- `source`
- `{ type: 'path', value: './relative/or/absolute/path.json5' }`

`xdg` resolves to `$XDG_CONFIG_HOME/<name>/<fileName>` or `~/.config/<name>/<fileName>`.
`upward` starts at `cwd` and walks parent directories until it finds `<fileName>`.

If no configured location exists, `config-anchor` falls back to the `cwd` target when `cwd` or `upward` is part of the search list.

## API

- `createAnchor(options)`
- `ConfigAnchor`
- `anchor.path()`
- `anchor.exists()` / `anchor.existsSync()`
- `anchor.read()` / `anchor.readSync()`
- `anchor.get(path, defaultValue)` / `anchor.getSync(path, defaultValue)`
- `anchor.has(path)` / `anchor.hasSync(path)`
- `anchor.write(value)` / `anchor.writeSync(value)`
- `anchor.set(path, value)` / `anchor.setSync(path, value)`
- `anchor.delete(path)` / `anchor.deleteSync(path)`
- `anchor.update(updater)` / `anchor.updateSync(updater)`

## Behavior

- Missing files read as `{}`.
- Writes create parent directories automatically.
- Nested `set` creates missing parent objects automatically.
- `update` batches related edits into one persisted write.
- Writes are atomic within the target directory.
- Files are serialized as JSON5.
- Writes normalize the full file and do not preserve original comments or formatting.

## Docs

- [Positioning](docs/positioning.md)
- [API](docs/api.md)
- [Roadmap](docs/roadmap.md)
