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
  return { orderGroups, openSubgroup };
});
