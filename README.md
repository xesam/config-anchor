# @xesam/config

`@xesam/config` is a small Node.js library for locating and reading JSON5 config files with a fixed search convention.

It is designed for CLIs, local tools, and small applications that want one shared rule for:

- where config files are searched
- how config files are stored
- how config values are read and written

## Why

Many projects repeat the same setup:

- resolve a config path from a few common locations
- parse user-editable config files
- read nested values
- write updates back to disk

This library standardizes that flow around JSON5.

## Install

```sh
npm install @xesam/config
```

## Default Search Order

When `configPath` is not absolute, the library resolves it in this order:

1. current working directory
2. home directory
3. source directory

If nothing exists, it falls back to the path under the current working directory.

## Usage

```js
const Config = require('@xesam/config');

const cfg = new Config('config.demo.json5');

const all = cfg.loadSync();
const nested = cfg.loadSync('key_2', 'key_2_1');

console.log(all);
console.log(nested);
console.log(cfg.existsSync());
console.log(cfg.resolve());
```

```js
const Config = require('@xesam/config');

const cfg = new Config('config.demo.json5');

cfg.dumpSync({ port: 8080 }, 'server');
console.log(cfg.loadSync('server', 'port')); // 8080
console.log(cfg.hasSync('server', 'port')); // true
```

## API Overview

- `new Config(configPathOrResolver, options?)`
- `resolve()`
- `exists()` / `existsSync()`
- `load(...keys)` / `loadSync(...keys)`
- `has(...keys)` / `hasSync(...keys)`
- `dump(data, ...keys)` / `dumpSync(data, ...keys)`

Writes re-serialize the full JSON5 file and do not preserve original comments or formatting.

## Docs

- [Positioning](docs/positioning.md)
- [API v1](docs/api-v1.md)
- [Migration](docs/migration.md)
- [Roadmap](docs/roadmap.md)
