const path = require('path');
const fs = require('fs');
const os = require('os');
const { createAnchor, resolveAnchorPath, ConfigAnchor } = require('../index');

const TEMP_DIR = path.resolve(__dirname, 'tmp');
const FIXTURES_DIR = path.resolve(__dirname, 'fixtures');

function removeTempDir() {
    fs.rmSync(TEMP_DIR, { recursive: true, force: true });
}

describe('config-anchor', () => {
    beforeEach(() => {
        removeTempDir();
    });

    afterAll(() => {
        removeTempDir();
    });

    it('exports createAnchor and ConfigAnchor', () => {
        expect(typeof createAnchor).toBe('function');
        expect(typeof ConfigAnchor).toBe('function');
    });

    it('resolves from cwd before other locations', () => {
        const anchor = createAnchor({
            fileName: 'config.demo.json5',
            cwd: FIXTURES_DIR,
            home: TEMP_DIR,
            search: ['cwd', 'home']
        });

        expect(anchor.path()).toEqual(path.resolve(FIXTURES_DIR, 'config.demo.json5'));
    });

    it('falls back to the cwd candidate when nothing exists', () => {
        const filePath = resolveAnchorPath({
            fileName: 'missing.json5',
            cwd: TEMP_DIR,
            home: os.homedir(),
            search: ['cwd', 'home']
        });

        expect(filePath).toEqual(path.resolve(TEMP_DIR, 'missing.json5'));
    });

    it('supports upward search entries', () => {
        const rootDir = path.resolve(TEMP_DIR, 'workspace');
        const nestedDir = path.join(rootDir, 'apps/demo/src');
        fs.mkdirSync(nestedDir, { recursive: true });
        fs.writeFileSync(path.join(rootDir, 'config.json5'), '{ name: "demo" }');

        const anchor = createAnchor({
            fileName: 'config.json5',
            cwd: nestedDir,
            search: ['upward', 'home']
        });

        expect(anchor.path()).toEqual(path.join(rootDir, 'config.json5'));
        expect(anchor.getSync('name')).toBe('demo');
    });

    it('falls back to cwd target when upward search misses', () => {
        const nestedDir = path.resolve(TEMP_DIR, 'workspace/apps/demo');
        fs.mkdirSync(nestedDir, { recursive: true });

        const filePath = resolveAnchorPath({
            fileName: 'config.json5',
            cwd: nestedDir,
            search: ['upward', 'home']
        });

        expect(filePath).toEqual(path.join(nestedDir, 'config.json5'));
    });

    it('supports a direct path override', () => {
        const filePath = resolveAnchorPath({
            path: 'nested/custom.json5',
            cwd: TEMP_DIR
        });

        expect(filePath).toEqual(path.resolve(TEMP_DIR, 'nested/custom.json5'));
    });

    it('supports xdg search entries', () => {
        const xdgDir = path.resolve(TEMP_DIR, '.config');
        const targetDir = path.join(xdgDir, 'demo-app');
        fs.mkdirSync(targetDir, { recursive: true });
        fs.writeFileSync(path.join(targetDir, 'settings.json5'), '{ port: 9000 }');

        const anchor = createAnchor({
            name: 'demo-app',
            fileName: 'settings.json5',
            cwd: path.resolve(TEMP_DIR, 'cwd'),
            xdgDir,
            search: ['xdg', 'cwd']
        });

        expect(anchor.path()).toEqual(path.join(targetDir, 'settings.json5'));
        expect(anchor.getSync('port')).toBe(9000);
    });

    it('reads full config and nested values', async () => {
        const anchor = createAnchor({
            fileName: 'config.demo.json5',
            cwd: FIXTURES_DIR,
            search: ['cwd']
        });

        await expect(anchor.read()).resolves.toEqual({
            key_1: 'val_1',
            key_2: {
                key_2_1: {
                    key_2_1_1: 'val_2_1_1'
                },
                key_2_2: 'val_2_2'
            }
        });
        await expect(anchor.get('key_2.key_2_1.key_2_1_1')).resolves.toBe('val_2_1_1');
    });

    it('returns defaults for missing values', () => {
        const anchor = createAnchor({
            fileName: 'config.demo.json5',
            cwd: FIXTURES_DIR,
            search: ['cwd']
        });

        expect(anchor.getSync('key_2.missing', 42)).toBe(42);
    });

    it('supports string and array paths', () => {
        const anchor = createAnchor({
            fileName: 'config.demo.json5',
            cwd: FIXTURES_DIR,
            search: ['cwd']
        });

        expect(anchor.getSync(['key_2', 'key_2_1', 'key_2_1_1'])).toBe('val_2_1_1');
        expect(anchor.hasSync(['key_2', 'key_2_1'])).toBe(true);
    });

    it('writes full config for missing files', () => {
        const anchor = createAnchor({
            fileName: 'settings.json5',
            cwd: TEMP_DIR,
            search: ['cwd']
        });

        anchor.writeSync({
            app: {
                port: 3000
            }
        });

        expect(anchor.existsSync()).toBe(true);
        expect(anchor.readSync()).toEqual({
            app: {
                port: 3000
            }
        });
    });

    it('sets nested values and creates parent objects', () => {
        const anchor = createAnchor({
            fileName: 'nested/settings.json5',
            cwd: TEMP_DIR,
            search: ['cwd']
        });

        const next = anchor.setSync('server.port', 8080);

        expect(next).toEqual({
            server: {
                port: 8080
            }
        });
        expect(anchor.readSync()).toEqual({
            server: {
                port: 8080
            }
        });
    });

    it('deletes nested values', async () => {
        const anchor = createAnchor({
            fileName: 'settings.json5',
            cwd: TEMP_DIR,
            search: ['cwd']
        });

        anchor.writeSync({
            server: {
                port: 8080,
                host: 'localhost'
            }
        });

        await anchor.delete('server.port');

        expect(anchor.readSync()).toEqual({
            server: {
                host: 'localhost'
            }
        });
        expect(anchor.hasSync('server.port')).toBe(false);
    });

    it('updates config in one read-modify-write cycle', async () => {
        const anchor = createAnchor({
            fileName: 'settings.json5',
            cwd: TEMP_DIR,
            search: ['cwd']
        });

        anchor.writeSync({
            server: {
                port: 8080
            }
        });

        const next = await anchor.update(draft => {
            draft.server.host = 'localhost';
            draft.features = { enabled: true };
        });

        expect(next).toEqual({
            server: {
                port: 8080,
                host: 'localhost'
            },
            features: {
                enabled: true
            }
        });
        expect(anchor.readSync()).toEqual(next);
    });

    it('supports updateSync return replacement', () => {
        const anchor = createAnchor({
            fileName: 'settings.json5',
            cwd: TEMP_DIR,
            search: ['cwd']
        });

        anchor.writeSync({
            old: true
        });

        const next = anchor.updateSync(() => {
            return {
                fresh: true
            };
        });

        expect(next).toEqual({ fresh: true });
        expect(anchor.readSync()).toEqual({ fresh: true });
    });

    it('returns an empty object for missing files', async () => {
        const anchor = createAnchor({
            fileName: 'missing.json5',
            cwd: TEMP_DIR,
            search: ['cwd']
        });

        await expect(anchor.read()).resolves.toEqual({});
        await expect(anchor.exists()).resolves.toBe(false);
    });

    it('throws for malformed json5', () => {
        const filePath = path.resolve(TEMP_DIR, 'broken.json5');
        fs.mkdirSync(TEMP_DIR, { recursive: true });
        fs.writeFileSync(filePath, '{ broken: ');

        const anchor = createAnchor({
            fileName: 'broken.json5',
            cwd: TEMP_DIR,
            search: ['cwd']
        });

        expect(() => anchor.readSync()).toThrow();
    });
});
