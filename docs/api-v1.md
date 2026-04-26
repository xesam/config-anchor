# API v1

## Constructor

```js
const cfg = new Config(configPathOrResolver, options?)
```

### Parameters

- `configPathOrResolver`: a string path or a function that returns the final path
- `options`: currently reserved for future extension and ignored

## Path resolution

### `resolve()`

Returns the final resolved config path.

### `getConfigPath(configPath)`

Resolves a path using the library search order:

1. absolute path
2. current working directory
3. home directory
4. source directory

If nothing exists, the result is the path under the current working directory.

## Existence

### `exists()`

Returns a promise that resolves to `true` if the resolved config file exists.

### `existsSync()`

Returns `true` if the resolved config file exists.

## Reading

### `load(...keys)`

Reads and parses the config file asynchronously.

- with no keys: returns the full config object
- with keys: returns the nested value at that path
- if the file does not exist: returns `{}` with no keys, otherwise `undefined`
- if parsing fails: rejects with the parse error

### `loadSync(...keys)`

Synchronous version of `load(...keys)`.

## Key existence

### `has(...keys)`

Checks whether a nested key path exists.

- with no keys: returns whether the config file exists
- if the value is explicitly `undefined` but the key exists: returns `true`

### `hasSync(...keys)`

Synchronous version of `has(...keys)`.

## Writing

### `dump(data, ...keys)`

Writes config data asynchronously.

- with no keys: replaces the whole config object
- with keys: writes the value at the nested path
- missing parent objects are created automatically
- missing parent directories are created automatically
- writes are atomic within the target directory

### `dumpSync(data, ...keys)`

Synchronous version of `dump(data, ...keys)`.

## Serialization behavior

- files are written as JSON5
- writes normalize the full file contents
- original comments and formatting are not preserved

## Compatibility

The v1 API keeps the original `Config` class and existing `load` / `loadSync` / `dump` / `dumpSync` methods. New capabilities are additive.
