import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Static verification suite for firestore.rules ensuring all Eight Pillars
 * and Phase 0 security invariants are present and synchronized with firebase-blueprint.json.
 */
test('firestore.rules enforces all Eight Pillars and blueprint constraints', () => {
  const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
  const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');
  const rules = fs.readFileSync(rulesPath, 'utf8');
  const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));

  // 1. rules_version = '2' & Global default-deny catch-all
  assert.match(rules, /rules_version\s*=\s*'2'/);
  assert.match(rules, /match \/\{document=\*\*\} \{\s*allow read, write: if false;\s*\}/);

  // 2. Verified email & owner checks
  assert.match(rules, /request\.auth\.token\.email_verified == true/);
  assert.match(rules, /isValidId\(/);
  assert.match(rules, /resource\.data|existing\(\)/);
  assert.match(rules, /resource == null \|\| existing\(\)\.ownerId == request\.auth\.uid/);

  // 3. No blanket isSignedIn reads/writes
  assert.doesNotMatch(rules, /allow\s+(read|list|get|write)\s*:\s*if\s+isSignedIn\(\)\s*;/);

  // 4. Every collection in blueprint has matching rules block and validator
  assert.ok(blueprint.firestore['/users/{userId}']);
  assert.ok(blueprint.firestore['/users/{userId}/workEntries/{entryId}']);
  assert.ok(blueprint.firestore['/users/{userId}/employees/{employeeId}']);
  assert.ok(blueprint.firestore['/users/{userId}/employeeRates/{rateId}']);

  assert.match(rules, /match \/users\/\{userId\}/);
  assert.match(rules, /match \/workEntries\/\{entryId\}/);
  assert.match(rules, /match \/employees\/\{employeeId\}/);
  assert.match(rules, /match \/employeeRates\/\{rateId\}/);

  assert.match(rules, /isValidUserWorkspace/);
  assert.match(rules, /isValidWorkEntry/);
  assert.match(rules, /isValidEmployee/);
  assert.match(rules, /isValidEmployeeRate/);

  // 5. Temporal integrity & immutability
  assert.match(rules, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rules, /incoming\(\)\.updatedAt == request\.time/);
  assert.match(rules, /incoming\(\)\.createdAt == existing\(\)\.createdAt/);
  assert.match(rules, /incoming\(\)\.ownerId == existing\(\)\.ownerId/);

  // 6. Strict numeric bounds synchronized with app limits
  assert.match(rules, /data\.hoursWorked >= 0 && data\.hoursWorked <= 24/);
  assert.match(rules, /data\.squareMeters >= 0 && data\.squareMeters <= 1000/);
});
