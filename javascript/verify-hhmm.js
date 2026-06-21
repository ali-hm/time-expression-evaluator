// Quick verification script for hh:mm format and invalid-input behavior.

const { evaluate, MAX_EXPRESSION_LENGTH } = require('./time-expression');

const validCases = [
    { expr: '1:00', expected: 1, desc: '1 hour' },
    { expr: '1:30', expected: 1.5, desc: '1:30 hours' },
    { expr: '2:45', expected: 2.75, desc: '2:45 hours' },
    { expr: '1:30 + 2h', expected: 3.5, desc: '1:30 + 2h' },
    { expr: '1:30 + 2:15', expected: 3.75, desc: '1:30 + 2:15' },
    { expr: '-(1:30)', expected: -1.5, desc: 'Negation of 1:30' },
];

const invalidCases = [
    { expr: '(1+2', desc: 'Missing closing parenthesis' },
    { expr: '1 2', desc: 'Trailing token' },
    { expr: '1x', desc: 'Unknown unit' },
    { expr: '1/0', desc: 'Non-finite result' },
    { expr: '1'.repeat(MAX_EXPRESSION_LENGTH + 1), desc: 'Expression too long' },
    { expr: '1+'.repeat(1100) + '1', desc: 'Expression too complex' },
];

console.log('Testing hh:mm format support in JavaScript\n');
let passed = 0;
let failed = 0;

for (const test of validCases) {
    try {
        const result = evaluate(test.expr);
        const epsilon = 1e-9;
        const testPassed = Math.abs(result - test.expected) < epsilon;

        if (testPassed) {
            console.log(`✓ PASS: ${test.desc}`);
            console.log(`  Expression: ${test.expr}`);
            console.log(`  Result: ${result}\n`);
            passed++;
        } else {
            console.log(`✗ FAIL: ${test.desc}`);
            console.log(`  Expression: ${test.expr}`);
            console.log(`  Expected: ${test.expected}, Got: ${result}\n`);
            failed++;
        }
    } catch (e) {
        console.log(`✗ ERROR: ${test.desc}`);
        console.log(`  Expression: ${test.expr}`);
        console.log(`  Error: ${e.message}\n`);
        failed++;
    }
}

for (const test of invalidCases) {
    try {
        evaluate(test.expr);
        console.log(`✗ FAIL: ${test.desc}`);
        console.log(`  Expression: ${test.expr}`);
        console.log('  Expected: throw, Got: success\n');
        failed++;
    } catch (e) {
        console.log(`✓ PASS: ${test.desc}`);
        console.log(`  Expression: ${test.expr}`);
        console.log(`  Error: ${e.message}\n`);
        passed++;
    }
}

console.log('\n========================================');
console.log(`Test Summary: ${passed} passed, ${failed} failed out of ${passed + failed} total`);
console.log(`Success Rate: ${Math.round((passed / (passed + failed)) * 100)}%`);
console.log('========================================');
