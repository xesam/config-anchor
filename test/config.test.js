const Config = require('../src/Config');
const path = require('path');
const fs = require('fs');

const TEMP_DIR = path.resolve(__dirname, 'tmp');

function removeTempDir() {
    fs.rmSync(TEMP_DIR, { recursive: true, force: true });
}

describe('simple', () => {
    beforeEach(() => {
        removeTempDir();
    });

    afterAll(() => {
        removeTempDir();
    });

    it('test getConfigPath', () => {
        const cfg = new Config('');
        expect(cfg.getConfigPath('Config.js')).toEqual(path.resolve(__dirname, '../src/Config.js'));
        expect(cfg.getConfigPath('Config.js')).toEqual(path.resolve(__dirname, '../src/Config.js'));
        expect(cfg.getConfigPath('NotExist.js')).toEqual(path.resolve(process.cwd(), 'NotExist.js'));
        expect(cfg.getConfigPath('/Config.js')).toEqual('/Config.js');
        expect(cfg.getConfigPath('c:/Config.js')).toEqual('c:/Config.js');

    })
    it('test resolve and exists sync', () => {
        const cfg = new Config('config.demo.json5');
        expect(cfg.resolve()).toEqual(path.resolve(process.cwd(), 'config.demo.json5'));
        expect(cfg.existsSync()).toBe(true);
    })
    it('test load sync', () => {
        const cfg = new Config('config.demo.json5');
        expect(cfg.loadSync()).toEqual({
            key_1: 'val_1',
            key_2: {
                key_2_1: {
                    key_2_1_1: 'val_2_1_1'
                },
                key_2_2: 'val_2_2'
            }
        });
        expect(cfg.loadSync('key_2', "key_2_1")).toEqual({
            key_2_1_1: 'val_2_1_1'
        });
    })
    it('test load sync missing key', () => {
        const cfg = new Config('config.demo.json5');
        expect(cfg.loadSync('key_2', 'missing')).toBeUndefined();
    })
    it('test load async 1', () => {
        const cfg = new Config('config.demo.json5');
        return cfg.load().then(data => {
            expect(data).toEqual({
                key_1: 'val_1',
                key_2: {
                    key_2_1: {
                        key_2_1_1: 'val_2_1_1'
                    },
                    key_2_2: 'val_2_2'
                }
            });
        });
    })
    it('test load async 2', () => {
        const cfg = new Config('config.demo.json5');
        return cfg.load('key_2', "key_2_1").then(data => {
            expect(data).toEqual({
                key_2_1_1: 'val_2_1_1'
            });
        });
    })
    it('test exists and has async', () => {
        const cfg = new Config('config.demo.json5');
        return cfg.exists()
            .then(exists => {
                expect(exists).toBe(true);
                return cfg.has('key_2', 'key_2_1');
            })
            .then(hasValue => {
                expect(hasValue).toBe(true);
                return cfg.has('key_2', 'missing');
            })
            .then(hasMissing => {
                expect(hasMissing).toBe(false);
            });
    })
    it('test has sync', () => {
        const cfg = new Config('config.demo.json5');
        expect(cfg.hasSync()).toBe(true);
        expect(cfg.hasSync('key_2', 'key_2_1')).toBe(true);
        expect(cfg.hasSync('key_2', 'missing')).toBe(false);
    })
    it('test missing file semantics', () => {
        const cfg = new Config(path.resolve(TEMP_DIR, 'missing.json5'));
        expect(cfg.existsSync()).toBe(false);
        expect(cfg.loadSync()).toEqual({});
        expect(cfg.loadSync('missing')).toBeUndefined();
        expect(cfg.hasSync('missing')).toBe(false);
    })

    it('test dump async', () => {
        const cfg = new Config(path.resolve(TEMP_DIR, 'config.test.json5'));
        return cfg.dump({val: 100})
            .then(() => {
                return cfg.load();
            }).then(res => {
                return expect(res.val).toBe(100);
            });
    })

    it('test load async', () => {
        const cfg = new Config(path.resolve(TEMP_DIR, 'config.test.json5'));
        cfg.dumpSync({val: 100});
        return expect(cfg.loadSync()).toEqual({val: 100});
    })

    it('test dump creates missing nested path', () => {
        const cfg = new Config(path.resolve(TEMP_DIR, 'nested/config.test.json5'));
        cfg.dumpSync(8080, 'server', 'port');
        expect(cfg.loadSync()).toEqual({
            server: {
                port: 8080
            }
        });
        expect(cfg.hasSync('server', 'port')).toBe(true);
    });
});
