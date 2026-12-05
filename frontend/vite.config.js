import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import os from 'node:os'
import fs from 'node:fs'
import path from 'node:path'
import { spawn, spawnSync } from 'node:child_process'

function isPrivateLanIp(ip) {
  return (
    ip.startsWith('192.168.') ||
    ip.startsWith('10.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)
  );
}

function getLanIp() {
  const interfaces = os.networkInterfaces();
  const virtualPattern = /(vethernet|wsl|virtualbox|vmware|hyper-v|bluetooth|vpn|mcafee|tailscale|zerotier|loopback|local area connection\*)/i;
  const preferredPattern = /(wi-?fi|wlan|ethernet)/i;
  const candidates = [];

  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name] || []) {
      const isIPv4 = iface.family === 'IPv4' || iface.family === 4;
      if (!isIPv4 || iface.internal) continue;
      if (!iface.address || iface.address.startsWith('169.254.')) continue;

      let score = 0;
      if (isPrivateLanIp(iface.address)) score += 10;
      if (preferredPattern.test(name)) score += 5;
      if (virtualPattern.test(name)) score -= 20;
      candidates.push({ address: iface.address, score });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates.length > 0 ? candidates[0].address : 'localhost';
}

function getTunnelLogPath() {
  return path.resolve(process.cwd(), '..', 'tunnel.log');
}

function appendTunnelLog(line) {
  try {
    fs.appendFileSync(getTunnelLogPath(), `${new Date().toISOString()} ${line}\n`);
  } catch {
    // ignore log write failures
  }
}

function killOrphanCloudflared() {
  if (process.platform !== 'win32') return;
  try {
    spawnSync('taskkill', ['/F', '/IM', 'cloudflared.exe'], {
      encoding: 'utf8',
      windowsHide: true,
    });
  } catch {
    // ignore
  }
}

const tunnelState = {
  provider: 'lhr', // 'lhr' (localhost.run) | 'cloudflare'
  proc: null,
  url: null,
  status: 'stopped', // 'stopped' | 'connecting' | 'connected' | 'reconnecting' | 'error'
  error: null,
  startedAt: 0,
  reconnectTimer: null,
  stopping: false,
};

function stopManagedTunnel() {
  tunnelState.stopping = true;
  if (tunnelState.reconnectTimer) {
    clearTimeout(tunnelState.reconnectTimer);
    tunnelState.reconnectTimer = null;
  }

  const proc = tunnelState.proc;
  tunnelState.proc = null;
  if (proc && !proc.killed) {
    try {
      proc.kill();
    } catch {
      // ignore
    }
  }
  if (tunnelState.provider === 'cloudflare') {
    killOrphanCloudflared();
  }
  tunnelState.url = null;
  tunnelState.status = 'stopped';
  tunnelState.error = null;
}

function startTunnel(requestedProvider = tunnelState.provider, { allowFallback = true } = {}) {
  const provider = requestedProvider === 'cloudflare' ? 'cloudflare' : 'lhr';
  stopManagedTunnel();
  // Also make sure no old orphan cloudflared is left running from earlier sessions
  killOrphanCloudflared();

  tunnelState.stopping = false;
  tunnelState.provider = provider;
  tunnelState.url = null;
  tunnelState.status = 'connecting';
  tunnelState.error = null;
  tunnelState.startedAt = Date.now();

  try {
    fs.writeFileSync(getTunnelLogPath(), '');
  } catch {
    // ignore
  }

  if (provider === 'lhr') {
    const sshCmd = process.platform === 'win32' ? 'ssh.exe' : 'ssh';
    const nullFile = process.platform === 'win32' ? 'NUL' : '/dev/null';
    const args = [
      '-o', 'StrictHostKeyChecking=no',
      '-o', `UserKnownHostsFile=${nullFile}`,
      '-o', 'ConnectTimeout=10',
      '-o', 'BatchMode=yes',
      '-o', 'ServerAliveInterval=25',
      '-o', 'ServerAliveCountMax=3',
      '-T',
      '-R', '80:127.0.0.1:5173',
      'nokey@localhost.run',
    ];

    appendTunnelLog('[lhr] Starting localhost.run SSH tunnel...');
    let everConnected = false;
    const proc = spawn(sshCmd, args, {
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    tunnelState.proc = proc;

    const handleOutput = (chunk) => {
      if (tunnelState.proc !== proc) return;
      const text = chunk.toString('utf8');
      const matches = [...text.matchAll(/https:\/\/[a-z0-9.-]+\.lhr\.life/gi)];
      if (matches.length > 0) {
        const latestUrl = matches[matches.length - 1][0];
        everConnected = true;
        tunnelState.url = latestUrl;
        tunnelState.status = 'connected';
        tunnelState.error = null;
        appendTunnelLog(`[lhr] Connected: ${latestUrl}`);
      }
    };

    proc.stdout?.on('data', handleOutput);
    proc.stderr?.on('data', handleOutput);

    proc.on('error', (err) => {
      if (tunnelState.proc !== proc) return;
      appendTunnelLog(`[lhr] Spawn error: ${err.message}`);
      tunnelState.error = err.message;
      tunnelState.status = 'error';
      tunnelState.proc = null;
      if (allowFallback && !tunnelState.stopping) {
        startTunnel('cloudflare', { allowFallback: false });
      }
    });

    proc.on('exit', (code) => {
      if (tunnelState.proc !== proc) return;
      tunnelState.proc = null;
      if (tunnelState.stopping) return;

      appendTunnelLog(`[lhr] Exited with code ${code}`);
      if (!everConnected && allowFallback) {
        appendTunnelLog('[lhr] Initial connection failed, falling back to cloudflare...');
        startTunnel('cloudflare', { allowFallback: false });
        return;
      }

      tunnelState.url = null;
      tunnelState.status = 'reconnecting';
      tunnelState.reconnectTimer = setTimeout(() => {
        if (!tunnelState.stopping && tunnelState.provider === 'lhr' && !tunnelState.proc) {
          startTunnel('lhr', { allowFallback: false });
        }
      }, 3000);
    });
    return;
  }

  // Fallback / optional provider: Cloudflare Quick Tunnel (HTTP/2)
  const rootDir = path.resolve(process.cwd(), '..');
  const exePath = path.resolve(rootDir, 'cloudflared.exe');
  if (!fs.existsSync(exePath)) {
    tunnelState.status = 'error';
    tunnelState.error = 'cloudflared.exe tidak ditemukan';
    return;
  }

  appendTunnelLog('[cloudflare] Starting Cloudflare HTTP/2 tunnel...');
  let pendingUrl = null;
  const proc = spawn(
    exePath,
    [
      'tunnel',
      '--protocol', 'http2',
      '--no-autoupdate',
      '--url', 'http://127.0.0.1:5173',
    ],
    {
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    }
  );
  tunnelState.proc = proc;

  const handleCfOutput = (chunk) => {
    if (tunnelState.proc !== proc) return;
    const text = chunk.toString('utf8');
    const urlMatches = [...text.matchAll(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/gi)];
    if (urlMatches.length > 0) {
      pendingUrl = urlMatches[urlMatches.length - 1][0];
      tunnelState.url = pendingUrl;
      appendTunnelLog(`[cloudflare] URL assigned: ${pendingUrl}`);
    }
    if (text.includes('Registered tunnel connection')) {
      if (pendingUrl) tunnelState.url = pendingUrl;
      tunnelState.status = 'connected';
      tunnelState.error = null;
      appendTunnelLog(`[cloudflare] Connected: ${tunnelState.url || pendingUrl || ''}`);
    } else if (
      /(Serve tunnel error|Failed to serve tunnel connection|Failed to dial|Unregistered tunnel connection|Unable to establish connection)/i.test(text)
    ) {
      tunnelState.status = 'reconnecting';
      appendTunnelLog('[cloudflare] Connection interrupted, reconnecting...');
    }
  };

  proc.stdout?.on('data', handleCfOutput);
  proc.stderr?.on('data', handleCfOutput);

  proc.on('error', (err) => {
    if (tunnelState.proc !== proc) return;
    appendTunnelLog(`[cloudflare] Spawn error: ${err.message}`);
    tunnelState.status = 'error';
    tunnelState.error = err.message;
    tunnelState.proc = null;
  });

  proc.on('exit', (code) => {
    if (tunnelState.proc !== proc) return;
    tunnelState.proc = null;
    if (tunnelState.stopping) return;
    appendTunnelLog(`[cloudflare] Exited with code ${code}`);
    tunnelState.url = null;
    tunnelState.status = 'reconnecting';
    tunnelState.reconnectTimer = setTimeout(() => {
      if (!tunnelState.stopping && tunnelState.provider === 'cloudflare' && !tunnelState.proc) {
        startTunnel('cloudflare', { allowFallback: false });
      }
    }, 3000);
  });
}

function ensureTunnel({ provider, forceRestart = false } = {}) {
  const targetProvider = provider === 'cloudflare' || provider === 'lhr' ? provider : tunnelState.provider;
  const providerChanged = targetProvider !== tunnelState.provider;
  const now = Date.now();

  if (forceRestart || providerChanged) {
    startTunnel(targetProvider, { allowFallback: !provider });
    return;
  }

  if (tunnelState.proc) {
    const stuckConnecting =
      (tunnelState.status === 'connecting' || tunnelState.status === 'reconnecting') &&
      now - tunnelState.startedAt > 20000;
    if (!stuckConnecting) return;
    startTunnel(targetProvider, { allowFallback: targetProvider === 'lhr' });
    return;
  }

  if (now - tunnelState.startedAt < 3000) return;
  startTunnel(targetProvider, { allowFallback: targetProvider === 'lhr' });
}

const networkInfoPlugin = () => ({
  name: 'network-info-plugin',
  configureServer(server) {
    ensureTunnel({ provider: 'lhr' });

    const cleanup = () => stopManagedTunnel();
    server.httpServer?.once('close', cleanup);
    process.once('SIGINT', cleanup);
    process.once('SIGTERM', cleanup);

    server.middlewares.use('/__network_info', (req, res) => {
      const reqUrl = new URL(req.url || '/', 'http://localhost');
      const restartRequested = reqUrl.searchParams.get('restart') === '1';
      const requestedProvider = reqUrl.searchParams.get('provider');

      ensureTunnel({
        provider: requestedProvider === 'cloudflare' || requestedProvider === 'lhr' ? requestedProvider : undefined,
        forceRestart: restartRequested,
      });

      const lanIp = getLanIp();
      const data = {
        lanIp,
        lanUrl: `http://${lanIp}:5173`,
        tunnelUrl: tunnelState.url,
        tunnelProvider: tunnelState.provider,
        tunnelStatus: tunnelState.status,
        tunnelRunning: Boolean(tunnelState.proc),
        tunnelError: tunnelState.error,
        localUrl: 'http://localhost:5173',
      };
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.end(JSON.stringify(data));
    });
  }
});

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    networkInfoPlugin(),
  ],
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
    proxy: {
      '/admin': {
        target: 'http://127.0.0.1/cikoko-api',
        changeOrigin: true
      },
      '/api': {
        target: 'http://127.0.0.1/cikoko-api',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '')
      }
    }
  }
})
