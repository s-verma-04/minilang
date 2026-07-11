'use strict';

const { runSource } = require('./interpreter.js');

let passed = 0;
let failed = 0;

function run(source) {
  const lines = [];
  const originalLog = console.log;
  console.log = (...args) => lines.push(args.join(' '));
  try {
    runSource(source);
  } finally {
    console.log = originalLog;
  }
  return lines.join('\n');
}

function test(name, source, expected) {
  try {
    const actual = run(source);
    if (actual === expected) {
      passed++;
      console.log(`  PASS  ${name}`);
    } else {
      failed++;
      console.log(`  FAIL  ${name}`);
      console.log(`        expected: ${JSON.stringify(expected)}`);
      console.log(`        actual:   ${JSON.stringify(actual)}`);
    }
  } catch (err) {
    failed++;
    console.log(`  FAIL  ${name} (threw: ${err.message})`);
  }
}

test('arithmetic precedence', 'print(2 + 3 * 4);', '14');
test('parentheses override precedence', 'print((2 + 3) * 4);', '20');
test('modulo', 'print(10 % 3);', '1');
test('equality operator (==)', 'print(3 == 3);', 'true');
test('inequality operator (!=)', 'print(3 != 4);', 'true');
test('less-than-or-equal (<=) at boundary', 'let n = 5; print(n <= 5);', 'true');
test('greater-than-or-equal (>=) at boundary', 'let n = 5; print(n >= 6);', 'false');
test('string concatenation', 'print("a" + "b" + 1);', 'ab1');
test('variable assignment', 'let x = 1; x = x + 41; print(x);', '42');
test('if/else true branch', 'if (1 < 2) { print("yes"); } else { print("no"); }', 'yes');
test('if/else false branch', 'if (1 > 2) { print("yes"); } else { print("no"); }', 'no');
test('else-if chain', `
  let n = 3;
  if (n == 1) { print("one"); }
  else if (n == 3) { print("three"); }
  else { print("other"); }
`, 'three');
test('while loop', `
  let i = 0;
  while (i < 3) { print(i); i = i + 1; }
`, '0\n1\n2');
test('function call and return', `
  fn square(x) { return x * x; }
  print(square(6));
`, '36');
test('recursive function', `
  fn fact(n) { if (n <= 1) { return 1; } return n * fact(n - 1); }
  print(fact(5));
`, '120');
test('logical AND short-circuit', 'print(false && print("should not run"));', 'false');
test('logical OR', 'print(true || false);', 'true');
test('unary negation and not', 'print(-5 + 10); print(!false);', '5\ntrue');

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
