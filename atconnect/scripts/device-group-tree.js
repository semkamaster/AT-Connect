// Keep native device groups in parent-first order. Unknown parents remain roots.
((root, factory) => {
  const tree = factory();
  if (typeof module === 'object' && module.exports) module.exports = tree;
  else root.atDeviceGroupTree = tree;
})(typeof window === 'undefined' ? globalThis : window, () => {
  function orderGroups(groups) {
    const byId = new Map(groups.map(group => [group.id, group]));
    const children = new Map();
    for (const group of groups) {
      if (group.parent && byId.has(group.parent) && group.parent !== group.id) {
        if (!children.has(group.parent)) children.set(group.parent, []);
        children.get(group.parent).push(group);
      }
    }
    const result = [], visited = new Set();
    function visit(group, ancestors) {
      if (visited.has(group.id)) return;
      visited.add(group.id);
      result.push({ id: group.id, ancestors });
      for (const child of children.get(group.id) || []) visit(child, [...ancestors, group.id]);
    }
    for (const group of groups) {
      if (!group.parent || !byId.has(group.parent) || group.parent === group.id) visit(group, []);
    }
    // A malformed cycle must never make groups disappear.
    for (const group of groups) visit(group, []);
    return result;
  }
  function openSubgroup(parentId, window, document) {
    const user = window.userinfo;
    if (!user || (user.siteadmin !== 0xFFFFFFFF && (user.siteadmin & 64) !== 0) ||
        !window.meshes?.[parentId] || typeof window.account_createMesh !== 'function' ||
        typeof window.account_createMeshEx !== 'function') return;
    // Keep the native validation. Add the parent only to this dialog's command.
    const originalConfirm = window.account_createMeshEx;
    window.account_createMeshEx = function (...args) {
      const server = window.meshserver;
      if (!server || typeof server.send !== 'function') return false;
      const send = server.send;
      server.send = function (command, ...rest) {
        if (command && command.action === 'createmesh') command = { ...command, parent: parentId };
        return send.call(this, command, ...rest);
      };
      try { return originalConfirm.apply(this, args); }
      finally { server.send = send; }
    };
    try { window.account_createMesh(); }
    finally { window.account_createMeshEx = originalConfirm; }
    if (document.getElementById('dp2meshname')) {
      const title = document.getElementById('xxAddAgentTitle');
      if (title) title.textContent = 'Новая подгруппа · ' + window.meshes[parentId].name;
    }
  }
  function moveDestinations(id, meshes, canEdit) {
    return Object.values(meshes).filter(mesh => {
      if (!mesh || mesh._id === id || mesh.deleted != null || mesh.domain !== meshes[id]?.domain || !canEdit(mesh)) return false;
      const seen = new Set([id]);
      let cursor = mesh;
      while (cursor) {
        if (seen.has(cursor._id)) return false;
        seen.add(cursor._id);
        cursor = cursor.parent ? meshes[cursor.parent] : null;
      }
      return true;
    });
  }
  const hooks = new WeakMap(), pendingMoves = new Map();
  function setParent(window, id, parent) {
    const mesh = window.meshes?.[id];
    if (!mesh || (mesh.parent || null) === (parent || null)) return;
    if (parent) mesh.parent = parent; else delete mesh.parent;
    if (typeof window.mainUpdate === 'function') window.mainUpdate(4);
  }
  function installMessages(window) {
    const server = window.meshserver;
    if (!server || typeof server.onMessage !== 'function' || hooks.get(server) === server.onMessage) return;
    const original = server.onMessage;
    const wrapped = function (connection, message, ...rest) {
      const result = original.call(this, connection, message, ...rest);
      if (message?.action === 'event' && message.event?.action === 'meshchange' &&
          Object.prototype.hasOwnProperty.call(message.event, 'parent')) {
        setParent(window, message.event.meshid, message.event.parent);
      }
      if (message?.action === 'editmesh' && pendingMoves.has(message.responseid)) {
        const move = pendingMoves.get(message.responseid);
        pendingMoves.delete(message.responseid);
        clearTimeout(move.timer);
        if (message.result === 'ok') setParent(window, move.id, move.parent);
        move.complete(message.result === 'ok');
      }
      return result;
    };
    server.onMessage = wrapped;
    hooks.set(server, wrapped);
  }
  function openMove(id, window, document) {
    const meshes = window.meshes, mesh = meshes?.[id];
    if (!mesh || typeof window.GetMeshRights !== 'function' || !(window.GetMeshRights(mesh) & 1) ||
        typeof window.setModalContent !== 'function' || typeof window.showModal !== 'function') return;
    installMessages(window);
    const select = document.createElement('select');
    select.id = 'at-move-group-target';
    select.className = 'form-select';
    const option = (value, label) => {
      const item = document.createElement('option');
      item.value = value; item.textContent = label; select.append(item);
    };
    option('', 'В корень');
    const destinations = moveDestinations(id, meshes, m => !!(window.GetMeshRights(m) & 1));
    destinations.sort((a, b) => String(a.name).localeCompare(String(b.name), 'ru'));
    function path(m) {
      const names = [], seen = new Set();
      while (m && !seen.has(m._id)) {
        seen.add(m._id); names.unshift(m.name);
        m = m.parent ? meshes[m.parent] : null;
      }
      return names.join(' / ');
    }
    destinations.forEach(m => option(m._id, path(m)));
    window.setModalContent('xxAddAgent', 'Переместить группу', '<label for="at-move-group-target">Родительская группа</label>' +
      select.outerHTML + '<div id="at-move-group-status" role="status"></div>');
    const field = document.getElementById(select.id);
    if (!field) return;
    field.value = mesh.parent || '';
    window.showModal('xxAddAgentModal', 'idx_dlgOkButton', () => {
      const status = document.getElementById('at-move-group-status');
      const button = document.getElementById('idx_dlgOkButton');
      const parent = field.value || null;
      if (parent === (mesh.parent || null)) return;
      if (!window.meshserver || typeof window.meshserver.send !== 'function') return false;
      const responseid = 'at-move-' + Date.now() + '-' + Math.random().toString(36).slice(2);
      if (button) button.disabled = true;
      if (status) status.textContent = 'Перемещение…';
      const complete = ok => {
        if (!status?.isConnected) return;
        if (button) button.disabled = false;
        if (ok) {
          status.textContent = 'Группа перемещена';
          if (document.getElementById('xxAddAgentModal')?.classList.contains('show')) window.hideModal();
        } else status.textContent = 'Не удалось переместить группу. Проверьте права и выбранную группу.';
      };
      const timer = setTimeout(() => { pendingMoves.delete(responseid); complete(false); }, 15000);
      pendingMoves.set(responseid, { id, parent, complete, timer });
      window.meshserver.send({ action: 'editmesh', meshid: id, parent, responseid });
      return false;
    });
  }
  return { orderGroups, openSubgroup, moveDestinations, installMessages, openMove };
});
