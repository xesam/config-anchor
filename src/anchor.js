const path = require('path');
const fs = require('fs');
const json5 = require('json5');

const ENCODING = 'utf-8';
const WINDOWS_ABSOLUTE_PATH_RE = /^[a-zA-Z]:[\\/]/;

function isWindowsAbsolutePath(value) {
    return typeof value === 'string' && WINDOWS_ABSOLUTE_PATH_RE.test(value);
}

function isPlainObject(value) {
    return value != null && typeof value === 'object' && !Array.isArray(value);
}

function ensureObjectRoot(value) {
    return isPlainObject(value) ? value : {};
}

function cloneValue(value) {
    if (Array.isArray(value)) {
        return value.map(cloneValue);
    }
    if (isPlainObject(value)) {
        const next = {};
        for (const key of Object.keys(value)) {
            next[key] = cloneValue(value[key]);
        }
        return next;
    }
    return value;
}

function splitPath(targetPath) {
    if (targetPath == null || targetPath === '') {
        return [];
    }
    if (Array.isArray(targetPath)) {
        return targetPath.filter(part => part !== '');
    }
    if (typeof targetPath !== 'string') {
        throw new TypeError('path must be a string or string[]');
    }
    return targetPath.split('.').filter(part => part !== '');
}

function getValue(source, targetPath) {
    const parts = splitPath(targetPath);
    let current = source;
    for (const part of parts) {
        if (current == null) {
            return undefined;
        }
        current = current[part];
    }
    return current;
}

function hasValue(source, targetPath) {
    const parts = splitPath(targetPath);
    if (!parts.length) {
        return true;
    }

    let current = source;
    for (const part of parts) {
        if (!isPlainObject(current) && typeof current !== 'function') {
            return false;
        }
        if (!Object.prototype.hasOwnProperty.call(current, part)) {
            return false;
        }
        current = current[part];
    }
    return true;
}

function setValue(source, targetPath, value) {
    const parts = splitPath(targetPath);
    if (!parts.length) {
        return value;
    }

    const root = ensureObjectRoot(source);
    let current = root;

    for (let index = 0; index < parts.length - 1; index += 1) {
        const part = parts[index];
        if (!isPlainObject(current[part])) {
            current[part] = {};
        }
        current = current[part];
    }

    current[parts[parts.length - 1]] = value;
    return root;
}

function deleteValue(source, targetPath) {
    const parts = splitPath(targetPath);
    if (!parts.length) {
        return {};
    }

    const root = ensureObjectRoot(source);
    let current = root;

    for (let index = 0; index < parts.length - 1; index += 1) {
        current = current[parts[index]];
        if (!isPlainObject(current)) {
            return root;
        }
    }

    delete current[parts[parts.length - 1]];
    return root;
}

function getHomeDir() {
    return process.env.HOME || process.env.USERPROFILE || '';
}

function getXdgDir() {
    return process.env.XDG_CONFIG_HOME || path.join(getHomeDir(), '.config');
}

function normalizeSearchEntry(entry) {
    if (typeof entry === 'string') {
        return { type: entry };
    }
    return entry || {};
}

function findUpwardPath(startDir, fileName) {
    let currentDir = path.resolve(startDir);

    while (true) {
        const candidate = path.resolve(currentDir, fileName);
        if (fs.existsSync(candidate)) {
            return candidate;
        }

        const parentDir = path.dirname(currentDir);
        if (parentDir === currentDir) {
            return null;
        }
        currentDir = parentDir;
    }
}

function resolveCandidate(entry, options) {
    const current = normalizeSearchEntry(entry);
    const fileName = current.fileName || options.fileName;

    if (!fileName) {
        throw new Error('fileName is required');
    }

    switch (current.type) {
        case 'cwd':
            return path.resolve(options.cwd, fileName);
        case 'upward':
            return findUpwardPath(options.cwd, fileName);
        case 'home':
            return path.resolve(options.home, fileName);
        case 'source':
            if (!options.sourceDir) {
                return null;
            }
            return path.resolve(options.sourceDir, fileName);
        case 'xdg':
            if (!options.name) {
                throw new Error('name is required when using xdg search');
            }
            return path.resolve(options.xdgDir, options.name, fileName);
        case 'path':
            if (!current.value) {
                throw new Error('search entry of type "path" requires a value');
            }
            return path.isAbsolute(current.value) || isWindowsAbsolutePath(current.value)
                ? current.value
                : path.resolve(options.cwd, current.value);
        default:
            throw new Error(`unsupported search type: ${current.type}`);
    }
}

function resolveFallbackCandidate(entry, options) {
    const current = normalizeSearchEntry(entry);
    const fileName = current.fileName || options.fileName;

    if (!fileName) {
        throw new Error('fileName is required');
    }

    switch (current.type) {
        case 'cwd':
        case 'upward':
            return path.resolve(options.cwd, fileName);
        case 'home':
            return path.resolve(options.home, fileName);
        case 'source':
            if (!options.sourceDir) {
                return null;
            }
            return path.resolve(options.sourceDir, fileName);
        case 'xdg':
            if (!options.name) {
                throw new Error('name is required when using xdg search');
            }
            return path.resolve(options.xdgDir, options.name, fileName);
        case 'path':
            if (!current.value) {
                throw new Error('search entry of type "path" requires a value');
            }
            return path.isAbsolute(current.value) || isWindowsAbsolutePath(current.value)
                ? current.value
                : path.resolve(options.cwd, current.value);
        default:
            throw new Error(`unsupported search type: ${current.type}`);
    }
}

function resolveAnchorPath(input) {
    if (!input || typeof input !== 'object') {
        throw new TypeError('anchor options must be an object');
    }

    if (input.path) {
        return path.isAbsolute(input.path) || isWindowsAbsolutePath(input.path)
            ? input.path
            : path.resolve(input.cwd || process.cwd(), input.path);
    }

    if (!input.fileName) {
        throw new Error('fileName is required when path is not provided');
    }

    const options = {
        cwd: input.cwd || process.cwd(),
        home: input.home || getHomeDir(),
        xdgDir: input.xdgDir || getXdgDir(),
        sourceDir: input.sourceDir || null,
        name: input.name || null,
        fileName: input.fileName,
        search: input.search || ['cwd', 'home']
    };

    for (const entry of options.search) {
        const candidate = resolveCandidate(entry, options);
        if (!candidate) {
            continue;
        }
        if (fs.existsSync(candidate)) {
            return candidate;
        }
        const entryType = normalizeSearchEntry(entry).type;
        if (entryType === 'cwd' || entryType === 'upward') {
            options.cwdFallback = resolveFallbackCandidate(entry, options);
        }
    }

    if (options.cwdFallback) {
        return options.cwdFallback;
    }

    const firstCandidate = resolveFallbackCandidate(options.search[0], options);
    if (!firstCandidate) {
        throw new Error('unable to resolve anchor path');
    }
    return firstCandidate;
}

function readFileSync(filePath) {
    const content = fs.readFileSync(filePath, ENCODING);
    return json5.parse(content);
}

async function readFile(filePath) {
    const content = await fs.promises.readFile(filePath, ENCODING);
    return json5.parse(content);
}

function ensureParentDirSync(filePath) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
}

async function ensureParentDir(filePath) {
    await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
}

function writeFileSync(filePath, value) {
    ensureParentDirSync(filePath);
    const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tempPath, json5.stringify(value, null, 4), { encoding: ENCODING });
    fs.renameSync(tempPath, filePath);
}

async function writeFile(filePath, value) {
    await ensureParentDir(filePath);
    const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    await fs.promises.writeFile(tempPath, json5.stringify(value, null, 4), { encoding: ENCODING });
    await fs.promises.rename(tempPath, filePath);
}

class ConfigAnchor {
    constructor(options) {
        this._options = Object.assign({}, options);
        this._path = resolveAnchorPath(options);
    }

    path() {
        return this._path;
    }

    exists() {
        return fs.promises.access(this._path, fs.constants.F_OK)
            .then(() => true)
            .catch(() => false);
    }

    existsSync() {
        return fs.existsSync(this._path);
    }

    read() {
        return this.exists().then(exists => {
            if (!exists) {
                return {};
            }
            return readFile(this._path);
        });
    }

    readSync() {
        if (!this.existsSync()) {
            return {};
        }
        return readFileSync(this._path);
    }

    get(targetPath, defaultValue) {
        return this.read().then(source => {
            const value = getValue(source, targetPath);
            return value === undefined ? defaultValue : value;
        });
    }

    getSync(targetPath, defaultValue) {
        const value = getValue(this.readSync(), targetPath);
        return value === undefined ? defaultValue : value;
    }

    has(targetPath) {
        return this.read().then(source => hasValue(source, targetPath));
    }

    hasSync(targetPath) {
        return hasValue(this.readSync(), targetPath);
    }

    write(value) {
        return writeFile(this._path, ensureObjectRoot(value));
    }

    writeSync(value) {
        writeFileSync(this._path, ensureObjectRoot(value));
    }

    set(targetPath, value) {
        return this.read()
            .then(source => setValue(source, targetPath, value))
            .then(next => {
                return writeFile(this._path, ensureObjectRoot(next)).then(() => next);
            });
    }

    setSync(targetPath, value) {
        const next = setValue(this.readSync(), targetPath, value);
        writeFileSync(this._path, ensureObjectRoot(next));
        return next;
    }

    delete(targetPath) {
        return this.read()
            .then(source => deleteValue(source, targetPath))
            .then(next => {
                return writeFile(this._path, ensureObjectRoot(next)).then(() => next);
            });
    }

    deleteSync(targetPath) {
        const next = deleteValue(this.readSync(), targetPath);
        writeFileSync(this._path, ensureObjectRoot(next));
        return next;
    }

    update(updater) {
        if (typeof updater !== 'function') {
            return Promise.reject(new TypeError('updater must be a function'));
        }

        return this.read()
            .then(source => {
                const draft = cloneValue(source);
                return Promise.resolve(updater(draft)).then(result => {
                    return result === undefined ? draft : result;
                });
            })
            .then(next => {
                const normalized = ensureObjectRoot(next);
                return writeFile(this._path, normalized).then(() => normalized);
            });
    }

    updateSync(updater) {
        if (typeof updater !== 'function') {
            throw new TypeError('updater must be a function');
        }

        const draft = cloneValue(this.readSync());
        const result = updater(draft);
        const next = result === undefined ? draft : result;
        const normalized = ensureObjectRoot(next);
        writeFileSync(this._path, normalized);
        return normalized;
    }
}

function createAnchor(options) {
    return new ConfigAnchor(options);
}

module.exports = {
    ConfigAnchor,
    createAnchor,
    resolveAnchorPath
};
