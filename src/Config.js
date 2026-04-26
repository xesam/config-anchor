const path = require('path');
const fs = require('fs');
const json5 = require('json5');

const ENCODING = 'utf-8';
const WINDOWS_ABSOLUTE_PATH_RE = /^[a-zA-Z]:[\\/]/;

function isWindowsAbsolutePath(configPath) {
    return typeof configPath === 'string' && WINDOWS_ABSOLUTE_PATH_RE.test(configPath);
}

function resolveConfigPath(configPath) {
    if (path.isAbsolute(configPath) || isWindowsAbsolutePath(configPath)) {
        return configPath;
    }
    const workPath = path.resolve(process.cwd(), configPath);
    if (fs.existsSync(workPath)) {
        return workPath;
    }
    const homePath = path.resolve(process.env.HOME || process.env.USERPROFILE || '', configPath);
    if (fs.existsSync(homePath)) {
        return homePath;
    }
    const dirPath = path.resolve(__dirname, configPath);
    if (fs.existsSync(dirPath)) {
        return dirPath;
    }
    return workPath;
}

function getByKeysSafe(source, ...keys) {
    let current = source;
    for (const key of keys) {
        if (current == null) {
            return undefined;
        }
        current = current[key];
    }
    return current;
}

function hasByKeys(source, ...keys) {
    if (!keys.length) {
        return true;
    }

    let current = source;
    for (const key of keys) {
        if (current == null || (typeof current !== 'object' && typeof current !== 'function')) {
            return false;
        }
        if (!Object.prototype.hasOwnProperty.call(current, key)) {
            return false;
        }
        current = current[key];
    }

    return true;
}

function setByKeysSafe(source, value, ...keys) {
    if (!keys.length) {
        return value;
    }

    if (source == null || typeof source !== 'object') {
        source = {};
    }

    let current = source;
    for (let index = 0; index < keys.length - 1; index += 1) {
        const key = keys[index];
        const next = current[key];
        if (next == null || typeof next !== 'object') {
            current[key] = {};
        }
        current = current[key];
    }

    current[keys[keys.length - 1]] = value;
    return source;
}

function ensureObjectRoot(source) {
    if (source == null || typeof source !== 'object') {
        return {};
    }
    return source;
}

function readConfigFileSync(filePath) {
    const data = fs.readFileSync(filePath, ENCODING);
    return json5.parse(data);
}

async function readConfigFile(filePath) {
    const data = await fs.promises.readFile(filePath, ENCODING);
    return json5.parse(data);
}

function ensureParentDirSync(filePath) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
}

async function ensureParentDir(filePath) {
    await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
}

function writeConfigFileSync(filePath, source) {
    ensureParentDirSync(filePath);
    const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tempPath, json5.stringify(source, null, 4), { encoding: ENCODING });
    fs.renameSync(tempPath, filePath);
}

async function writeConfigFile(filePath, source) {
    await ensureParentDir(filePath);
    const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    await fs.promises.writeFile(tempPath, json5.stringify(source, null, 4), { encoding: ENCODING });
    await fs.promises.rename(tempPath, filePath);
}

class Config {
    constructor(configPath, options = {}) {
        this._options = options;
        if (typeof configPath === 'function') {
            this._path = configPath();
        } else {
            this._path = this.getConfigPath(configPath);
        }
    }

    getConfigPath(configPath) {
        return resolveConfigPath(configPath);
    }

    resolve() {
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

    load(...keys) {
        return this.exists().then(exists => {
            if (!exists) {
                return keys.length ? undefined : {};
            }
            return readConfigFile(this._path)
                .then(res => {
                    return getByKeysSafe(res, ...keys);
                });
        });
    }

    has(...keys) {
        return this.exists().then(exists => {
            if (!exists) {
                return false;
            }
            if (!keys.length) {
                return true;
            }
            return readConfigFile(this._path)
                .then(res => {
                    return hasByKeys(res, ...keys);
                });
        });
    }

    loadSync(...keys) {
        if (!this.existsSync()) {
            return keys.length ? undefined : {};
        }
        return getByKeysSafe(readConfigFileSync(this._path), ...keys);
    }

    hasSync(...keys) {
        if (!this.existsSync()) {
            return false;
        }
        if (!keys.length) {
            return true;
        }
        return hasByKeys(readConfigFileSync(this._path), ...keys);
    }

    dump(data, ...keys) {
        return this.load()
            .then(source => {
                const next = setByKeysSafe(ensureObjectRoot(source), data, ...keys);
                return writeConfigFile(this._path, next);
            });
    }

    dumpSync(data, ...keys) {
        let source = this.loadSync();
        source = setByKeysSafe(ensureObjectRoot(source), data, ...keys);
        writeConfigFileSync(this._path, source);
        return true;
    }
}

module.exports = Config;
