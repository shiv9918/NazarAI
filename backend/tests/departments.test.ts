import assert from 'node:assert/strict';
import test from 'node:test';
import { assignDepartment, departmentLabels, normalizeDepartment, validDepartments } from '../src/utils/reportAssignment';

test('older department names map to the stored codes', () => {
  assert.equal(normalizeDepartment('roads'), 'pwd');
  assert.equal(normalizeDepartment('electrical'), 'bses');
  assert.equal(normalizeDepartment(' Water '), 'djb');
  assert.equal(normalizeDepartment(null), null);
});

test('every stored code is stable under normalization and has a label', () => {
  for (const code of validDepartments) {
    assert.equal(normalizeDepartment(code), code);
    assert.ok(departmentLabels[code]);
  }
});

test('issues are routed to a valid department', () => {
  for (const type of ['pothole', 'hanging_wire', 'pipe_burst', 'traffic_signal', 'fallen_tree', 'fire', 'garbage_overflow', 'unknown']) {
    assert.ok(validDepartments.has(assignDepartment(type)), type);
  }
});

test('department labels are not tied to one city', () => {
  assert.doesNotMatch(Object.values(departmentLabels).join(' '), /delhi|ndmc|djb|bses/i);
});
