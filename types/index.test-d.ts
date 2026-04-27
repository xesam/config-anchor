import { createAnchor, resolveAnchorPath, ConfigAnchor } from '../index';

type AppConfig = {
    server?: {
        port?: number;
        host?: string;
    };
    features?: {
        enabled?: boolean;
    };
};

const anchor = createAnchor<AppConfig>({
    fileName: 'config.json5',
    search: ['upward', 'home']
});

const configAnchor: ConfigAnchor<AppConfig> = anchor;

async function assertAsyncTypes() {
    const config = await anchor.read();
    const port: number | undefined = config.server?.port;
    const featureFlag: boolean | undefined = config.features?.enabled;

    const defaultedPort = await anchor.get('server.port', 3000);
    const defaultedHost = await anchor.get('server.host', 'localhost');
    const hasServer: boolean = await anchor.has('server');

    await anchor.write({
        server: {
            port: 8080
        }
    });

    await anchor.update(draft => {
        draft.server = draft.server || {};
        draft.server.port = 9000;
        draft.features = {
            enabled: true
        };
    });

    await anchor.update(async draft => {
        draft.server = draft.server || {};
        draft.server.host = '127.0.0.1';
    });

    return {
        port,
        featureFlag,
        defaultedPort,
        defaultedHost,
        hasServer
    };
}

function assertSyncTypes() {
    const config = anchor.readSync();
    const port: number | undefined = config.server?.port;
    const fallbackPort = anchor.getSync('server.port', 3000);
    const next = anchor.setSync('server.port', 8080);
    const updated = anchor.updateSync(draft => {
        draft.server = draft.server || {};
        draft.server.host = 'localhost';
    });
    const replacement = anchor.updateSync(() => {
        return {
            features: {
                enabled: true
            }
        };
    });
    const resolvedPath: string = resolveAnchorPath({
        fileName: 'config.json5',
        search: ['upward']
    });

    return {
        config,
        port,
        fallbackPort,
        next,
        updated,
        replacement,
        resolvedPath
    };
}

void assertAsyncTypes();
void assertSyncTypes();
void configAnchor;
