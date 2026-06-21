const test = require('node:test');
const assert = require('node:assert/strict');
const { evaluate } = require('./time-expression');

test('arith', () => {
	assert.equal(evaluate('1+2*3'), 7);
});

test('hh:mm format', () => {
	assert.equal(evaluate('1:30'), 1.5);
});

test('invalid input throws', () => {
	assert.throws(() => evaluate('(1+2'));
});