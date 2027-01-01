'use strict';

// Server-side authorization and direct delivery for files selected from "My Files".
// No public sharing link is created and there is no remote command execution.
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

class TransferError extends Error {
    constructor(status) { super('Server file transfer rejected'); this.status = status; }
}

const deny = (status = 403) => { throw new TransferError(status); };
const libraryAllowed = (domain, user) => !!user && !!(user.siteadmin & 8) &&
    domain.userQuota !== -1 && domain.userquota !== -1 && user.domain === domain.id;

function fileConsent(web, domain, user, node) {
    const mesh = web.meshes[node.meshid];
    let consent = (domain.userconsentflags | 0) | (mesh?.consent | 0) | (node.consent | 0) | (user.consent | 0);
    // Include all applicable group policies. A batch download cannot present a consent prompt.
    for (const id of Object.keys(user.links || {})) {
        const group = web.userGroups[id];
        if (group?.links && (group.links[node.meshid] || group.links[node._id])) consent |= group.consent | 0;
    }
    return consent;
}

async function resolveSource(web, domain, user, source) {
    if (!libraryAllowed(domain, user)) deny();
    if (typeof source !== 'string' || source.length > 2048) deny(400);
    const parts = source.split('/');
    if (parts.length < 4 || parts[1] !== domain.id ||
        parts.slice(3).some(s => !s || s === '.' || s === '..' || s.includes('\\') || /[\x00-\x1f]/.test(s))) deny(400);
    const root = web.getServerFilePath(user, domain, parts.slice(0, 3).join('/'));
    const entry = web.getServerFilePath(user, domain, source);
    if (!root || !entry || !entry.name) deny();
    try {
        const storage = await fs.realpath(web.filespath);
        const relative = path.relative(web.filespath, root.fullpath);
        if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) deny();
        const expectedRoot = path.join(storage, relative);
        const expectedFile = path.join(expectedRoot, ...parts.slice(3));
        // Prevent symlink-based escapes or access to a different user's storage.
        if (await fs.realpath(root.fullpath) !== expectedRoot || await fs.realpath(entry.fullpath) !== expectedFile) deny();
        const stat = await fs.stat(expectedFile);
        if (!stat.isFile()) deny(400);
        return { fullpath: expectedFile, name: entry.name, size: stat.size, mtime: stat.mtimeMs };
    } catch (e) {
        if (e instanceof TransferError) throw e;
        deny(404);
    }
}

async function authorizeTarget(web, domain, user, id) {
    if (!libraryAllowed(domain, user)) deny();
    if (typeof id !== 'string' || id.length > 128) deny(400);
    const { node, rights, visible } = await new Promise(resolve =>
        web.GetNodeWithRights(domain, user, id, (node, rights, visible) => resolve({ node, rights, visible })));
    if (!node || !visible || node._id !== id || node.mtype !== 2 || !(rights & 8) ||
        ((rights >>> 0) !== 0xFFFFFFFF && (rights & (0x400 | 0x100)))) deny();
    // The existing agent wget handler does not implement file notifications or consent.
    // Do not bypass these policies; require the normal interactive transfer instead.
    if (fileConsent(web, domain, user, node) & (4 | 32)) deny(412);
    const agent = web.wsagents[id];
    if (!agent || agent.authenticated !== 2 || !agent.remoteaddr) deny(409);
    const platform = web.parent.meshAgentsArchitectureNumbers[agent.agentInfo?.agentId]?.platform;
    if (!['win32', 'linux', 'osx', 'freebsd'].includes(platform) || agent.agentInfo.agentId === 12) deny(422);
    return { node, rights, agent, platform };
}

function targetPath(platform, folder, name) {
    if (typeof folder !== 'string' || folder.length > 2048 || !folder || /[\x00-\x1f]/.test(folder)) deny(400);
    if (typeof name !== 'string' || !name || name === '.' || name === '..' || /[\\/\x00-\x1f]/.test(name)) deny(400);
    if (platform === 'win32') {
        // Only drive-qualified paths, not drive-relative, UNC, ADS or device namespaces.
        if (!/^[a-z]:[\\/]/i.test(folder) || /[:*?"<>|]/.test(folder.slice(2)) ||
            /[:*?"<>|]/.test(name) || /[. ]$/.test(name) ||
            /^(?:con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\.|$)/i.test(name)) deny(400);
        const parts = folder.slice(3).split(/[\\/]/).filter(Boolean);
        if (parts.some(s => s === '.' || s === '..' || /[. ]$/.test(s))) deny(400);
        const dir = path.win32.normalize(folder);
        return { folder: dir, path: path.win32.join(dir, name) };
    }
    if (!folder.startsWith('/') || folder.split('/').some(s => s === '.' || s === '..')) deny(400);
    const dir = path.posix.normalize(folder);
    return { folder: dir, path: path.posix.join(dir, name) };
}

async function queueTransfer(web, domain, user, body, sessionId, remoteaddr) {
    const source = await resolveSource(web, domain, user, body.source);
    const target = await authorizeTarget(web, domain, user, body.nodeid);
    const dest = targetPath(target.platform, body.folder, source.name);
    const hash = web.webCertificateFullHashs[domain.id];
    // Match the native agent's HTTPS pinning. Never send a public URL for stored packages.
    if (!hash) deny(503);
    const token = web.parent.encodeCookie({
        a: 'atconnect-library', d: domain.id, u: user._id, x: sessionId,
        nid: target.node._id, p: body.source, s: source.size, m: source.mtime,
        once: crypto.randomBytes(16).toString('hex')
    }, web.parent.loginCookieEncryptionKey);
    if (typeof token !== 'string' || !token) deny(503);
    const url = (domain.url || '/') + 'agentdownload.ashx?c=' + encodeURIComponent(token);
    const command = {
        action: 'wget', userid: user._id, username: user.name, realname: user.realname,
        remoteaddr, rights: target.rights, consent: 0, overwrite: body.overwrite === true,
        createFolder: false, urlpath: url, path: dest.path, folder: dest.folder,
        servertlshash: Buffer.from(hash, 'binary').toString('hex')
    };
    if (web.wsagents[target.node._id] !== target.agent) deny(409);
    target.agent.send(JSON.stringify(command));
    return { node: target.node, name: source.name, size: source.size, folder: dest.folder };
}

async function resolveDownload(web, domain, cookie, requestIp, normalizeIp = s => s) {
    if (!cookie || cookie.a !== 'atconnect-library' || cookie.d !== domain.id ||
        typeof cookie.u !== 'string' || typeof cookie.x !== 'string') deny();
    if (web.destroyedSessions[cookie.u + '/' + cookie.x]) deny();
    const user = web.users[cookie.u];
    const target = await authorizeTarget(web, domain, user, cookie.nid);
    // The short-lived encrypted token is sent only to the selected connected agent.
    // Also restrict redemption to the address of that agent's control connection.
    if (!requestIp || normalizeIp(requestIp) !== normalizeIp(target.agent.remoteaddr)) deny();
    const source = await resolveSource(web, domain, user, cookie.p);
    if (source.size !== cookie.s || source.mtime !== cookie.m) deny(409);
    return source;
}

module.exports = { TransferError, libraryAllowed, resolveSource, authorizeTarget, targetPath, queueTransfer, resolveDownload };
