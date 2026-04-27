export type AnchorPath = string | string[];

export type SearchEntry =
    | 'cwd'
    | 'upward'
    | 'home'
    | 'xdg'
    | 'source'
    | { type: 'path'; value: string; fileName?: string }
    | { type: 'cwd' | 'upward' | 'home' | 'xdg' | 'source'; fileName?: string };

export interface AnchorOptions {
    path?: string;
    fileName?: string;
    name?: string;
    search?: SearchEntry[];
    cwd?: string;
    home?: string;
    xdgDir?: string;
    sourceDir?: string;
}

export type AnchorValue = Record<string, unknown>;
export type AnchorUpdater<T extends AnchorValue> = (draft: T) => T | void | Promise<T | void>;

export declare class ConfigAnchor<T extends AnchorValue = AnchorValue> {
    constructor(options: AnchorOptions);

    path(): string;
    exists(): Promise<boolean>;
    existsSync(): boolean;
    read(): Promise<T>;
    readSync(): T;
    get<R = unknown>(path: AnchorPath, defaultValue?: R): Promise<R | unknown>;
    getSync<R = unknown>(path: AnchorPath, defaultValue?: R): R | unknown;
    has(path: AnchorPath): Promise<boolean>;
    hasSync(path: AnchorPath): boolean;
    write(value: T): Promise<void>;
    writeSync(value: T): void;
    set(path: AnchorPath, value: unknown): Promise<T>;
    setSync(path: AnchorPath, value: unknown): T;
    delete(path: AnchorPath): Promise<T>;
    deleteSync(path: AnchorPath): T;
    update(updater: AnchorUpdater<T>): Promise<T>;
    updateSync(updater: AnchorUpdater<T>): T;
}

export declare function createAnchor<T extends AnchorValue = AnchorValue>(options: AnchorOptions): ConfigAnchor<T>;
export declare function resolveAnchorPath(options: AnchorOptions): string;
