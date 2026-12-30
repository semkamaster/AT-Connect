'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { orderGroups, openSubgroup, moveDestinations } = require('../scripts/device-group-tree');
const fs = require('node:fs');
const path = require('node:path');
const serverPath = ['../../meshuser.js', '../meshcentral-source/meshuser.js']
  .map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
const { ValidateDeviceGroupMove } = require(serverPath);

test('places stores beneath their organization regardless of incoming order', () => {
  const result = orderGroups([
    { id: 'store-b', parent: 'org' }, { id: 'other' },
    { id: 'org' }, { id: 'store-a', parent: 'org' },
    { id: 'section', parent: 'store-a' }
  ]);
  assert.deepEqual(result, [
    { id: 'other', ancestors: [] }, { id: 'org', ancestors: [] },
    { id: 'store-b', ancestors: ['org'] }, { id: 'store-a', ancestors: ['org'] },
    { id: 'section', ancestors: ['org', 'store-a'] }
  ]);
});

test('keeps groups with unavailable parents and malformed cycles visible once', () => {
  const result = orderGroups([
    { id: 'orphan', parent: 'missing' }, { id: 'a', parent: 'b' },
    { id: 'b', parent: 'a' }, { id: 'self', parent: 'self' }
  ]);
  assert.deepEqual(result.map(x => x.id).sort(), ['a', 'b', 'orphan', 'self']);
});

test('only the subgroup dialog confirmation sends a parent', () => {
  const sent = [];
  const server = { send: command => sent.push(command) };
  const send = server.send;
  let confirm;
  const win = {
    userinfo: { siteadmin: 0 }, meshes: { org: { name: 'Организация' } }, meshserver: server,
    account_createMesh() { confirm = win.account_createMeshEx; },
    account_createMeshEx() { server.send({ action: 'createmesh', meshname: 'Магазин' }); }
  };
  const original = win.account_createMeshEx;
  const title = {};
  openSubgroup('org', win, { getElementById: id => id === 'dp2meshname' ? {} : title });
  assert.equal(win.account_createMeshEx, original);
  assert.match(title.textContent, /Организация/);
  confirm();
  assert.equal(server.send, send);
  original();
  assert.equal(sent[0].parent, 'org');
  assert.equal(sent[1].parent, undefined);
});

test('does not open a subgroup dialog without group creation permission', () => {
  let opened = false;
  openSubgroup('org', { userinfo: { siteadmin: 64 }, meshes: { org: {} },
    account_createMesh() { opened = true; }, account_createMeshEx() {} }, {});
  assert.equal(opened, false);
});

test('moving a group rejects itself, descendants, other domains and unauthorized targets', () => {
  const meshes = {
    org: { _id: 'org', domain: '' }, store: { _id: 'store', parent: 'org', domain: '' },
    section: { _id: 'section', parent: 'store', domain: '' }, other: { _id: 'other', domain: '' },
    foreign: { _id: 'foreign', domain: 'other' }, deleted: { _id: 'deleted', domain: '', deleted: 1 },
    denied: { _id: 'denied', domain: '' }
  };
  const canEdit = m => m._id !== 'denied';
  for (const target of ['org', 'store', 'section', 'foreign', 'deleted', 'denied', 'missing', 7]) {
    assert.ok(ValidateDeviceGroupMove(meshes, meshes.org, target, '', canEdit), String(target));
  }
  assert.equal(ValidateDeviceGroupMove(meshes, meshes.org, 'other', '', canEdit), null);
  assert.equal(ValidateDeviceGroupMove(meshes, meshes.store, null, '', canEdit), null);
  assert.deepEqual(moveDestinations('org', meshes, canEdit).map(m => m._id), ['other']);
});
