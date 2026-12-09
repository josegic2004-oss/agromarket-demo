import { spawn, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { createServer, request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { resolve } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';

const root = import.meta.dirname;
const generated = resolve(root, '.firebase-local');
const hosting = new URL('http://127.0.0.1:5010');
const local = new URL('http://127.0.0.1:5000');
const api = new URL(process.env.AGROMARKET_API_ORIGIN || 'https://agromarket-demo.onrender.com');

async function main() {
    const firebase = resolve(root, 'node_modules/firebase-tools/lib/bin/firebase.js');
    const assets = resolve(root, 'codigo/public');
    if (!existsSync(firebase)) throw new Error('Ejecuta npm install para preparar Firebase CLI.');
    if (!existsSync(assets)) {
        mkdirSync(resolve(root, 'codigo'), { recursive: true });
        const extraction = spawnSync('tar', ['-xzf', resolve(root, 'agromarket-source.tar.gz'), '-C', resolve(root, 'codigo')], { stdio: 'inherit' });
        if (extraction.status !== 0) throw new Error('No se pudo extraer el c�digo.');
    }
    const published = resolve(generated, 'public');
    mkdirSync(published, { recursive: true });
    for (const name of readdirSync(assets)) {
        if (name.endsWith('.html') || ['css', 'js', 'img'].includes(name)) {
            cpSync(resolve(assets, name), resolve(published, name), { recursive: true });
        }
    }

    const server = createServer(forward);
    server.on('error', error => {
        console.error(error.message);
        emulator.kill();
        process.exitCode = 1;
    });
    const emulator = spawn(process.execPath, [
        firebase, 'emulators:start', '--only', 'hosting', '--project', 'demo-agromarket',
        '--config', resolve(root, 'firebase.local.json'),
    ], { cwd: root, stdio: 'inherit' });
    let stopped = false;
    emulator.once('exit', code => {
        stopped = true;
        server.close();
        if (code) process.exitCode = code;
    });
    process.once('SIGINT', () => { emulator.kill(); server.close(); });
    process.once('SIGTERM', () => { emulator.kill(); server.close(); });

    for (let attempt = 0; attempt < 45 && !stopped; attempt++) {
        try {
            const page = await fetch(hosting, { signal: AbortSignal.timeout(1000) });
            if (page.ok && (await page.text()).includes('AgroMarket Demo')) {
                server.listen(local.port, local.hostname, () => {
                    console.log(`\nAgroMarket Demo: ${local.href}\n`);
                    if (process.platform === 'win32' && process.argv.includes('--abrir')) {
                        spawn('rundll32.exe', ['url.dll,FileProtocolHandler', local.href], { stdio: 'ignore' })
                            .on('error', error => console.error(error.message));
                    }
                });
                return;
            }
        } catch {
            // Firebase Hosting a�n est� arrancando.
        }
        await wait(1000);
    }
    emulator.kill();
    throw new Error('Firebase Hosting no inici�. Revisa si el puerto 5010 est� libre.');
}

function forward(incoming, outgoing) {
    if (incoming.headers.host !== local.host || !incoming.url?.startsWith('/') || incoming.url.startsWith('//')) {
        outgoing.writeHead(400).end();
        return;
    }
    const path = new URL(incoming.url, local);
    const backend = /^\/api\/[a-z-]+$/.test(path.pathname);
    if (backend && incoming.method === 'POST' && incoming.headers.origin && incoming.headers.origin !== local.origin) {
        outgoing.writeHead(403).end();
        return;
    }
    const target = backend ? api : hosting;
    const headers = { ...incoming.headers, host: target.host, connection: 'close' };
    if (!backend) delete headers.cookie;
    const request = target.protocol === 'https:' ? httpsRequest : httpRequest;
    const upstream = request(target, {
        method: incoming.method,
        path: path.pathname + path.search,
        headers,
        timeout: 90000,
    }, response => {
        outgoing.writeHead(response.statusCode, response.headers);
        response.pipe(outgoing);
    });
    upstream.on('timeout', () => upstream.destroy());
    upstream.on('error', () => {
        if (outgoing.headersSent) {
            outgoing.destroy();
            return;
        }
        outgoing.writeHead(502, { 'content-type': 'application/json; charset=utf-8' });
        outgoing.end(JSON.stringify({ error: 'No se pudo conectar con el servidor de AgroMarket.' }));
    });
    incoming.pipe(upstream);
}

main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});

