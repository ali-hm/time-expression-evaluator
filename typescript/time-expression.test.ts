import {evaluate, MAX_EXPRESSION_LENGTH} from './time-expression';

describe('Time Expression Evaluator', () => {
  // Helper function for floating point comparison
  const expectClose = (actual: number, expected: number) => {
    expect(Math.abs(actual - expected)).toBeLessThan(1e-9);
  };

  describe('Basic Arithmetic', () => {
    test('simple addition', () => expectClose(evaluate('1+2'), 3));
    test('operator precedence with multiplication', () => expectClose(evaluate('1+2*3'), 7));
    test('operator precedence with division', () => expectClose(evaluate('10/2+1'), 6));
    test('left-to-right subtraction', () => expectClose(evaluate('10-2-1'), 7));
  });

  describe('hh:mm Format', () => {
    test('1:00 equals 1 hour', () => expectClose(evaluate('1:00'), 1));
    test('1:30 equals 1.5 hours', () => expectClose(evaluate('1:30'), 1.5));
    test('2:45 equals 2.75 hours', () => expectClose(evaluate('2:45'), 2.75));
    test('0:30 equals 0.5 hours', () => expectClose(evaluate('0:30'), 0.5));
  });

  describe('Mixed Formats', () => {
    test('1:30 + 2h', () => expectClose(evaluate('1:30 + 2h'), 3.5));
    test('1:30 + 30m', () => expectClose(evaluate('1:30 + 30m'), 2));
    test('1d + 1:00', () => expectClose(evaluate('1d + 1:00'), 25));
    test('2:30 + 1h - 30m', () => expectClose(evaluate('2:30 + 1h - 30m'), 3));
    test('1:30 + 2:15', () => expectClose(evaluate('1:30 + 2:15'), 3.75));
  });

  describe('Operator Precedence', () => {
    test('multiplication before addition', () => expectClose(evaluate('2 + 3 * 4h'), 14));
    test('division before addition', () => expectClose(evaluate('10h / 2 + 1h'), 6));
    test('left-to-right evaluation', () => expectClose(evaluate('10h - 2h - 1h'), 7));
    test('complex precedence', () => expectClose(evaluate('2h * 3 + 1:30'), 7.5));
    test('mixed operators with time format', () => expectClose(evaluate('1:00 + 2h * 2'), 5));
  });

  describe('Parentheses', () => {
    test('simple parentheses', () => expectClose(evaluate('(2 + 3) * 1h'), 5));
    test('nested parentheses', () => expectClose(evaluate('((2 + 3) * 2 + 1) * 1h'), 11));
    test('time format with parentheses', () => expectClose(evaluate('(1:30 + 1:00) * 1h'), 2.5));
    test('complex parentheses', () => expectClose(evaluate('(10h - 2h) / 2'), 4));
    test('double nesting with time format', () => expectClose(evaluate('((1:30 + 1:30)) * 1h'), 3));
  });

  describe('Unary Minus', () => {
    test('simple unary minus', () => expectClose(evaluate('-5h'), -5));
    test('unary minus with time format', () => expectClose(evaluate('-1:30'), -1.5));
    test('unary minus in expression', () => expectClose(evaluate('10h + (-2h)'), 8));
    test('unary minus with parentheses', () => expectClose(evaluate('-(2 + 7) * 1h'), -9));
  });

  describe('Division', () => {
    test('simple division', () => expectClose(evaluate('10h / 2'), 5));
    test('division with time format', () => expectClose(evaluate('3h / 2'), 1.5));
    test('division complex expression', () => expectClose(evaluate('(4:00 + 2h) / 3'), 2));
    test('chained division', () => expectClose(evaluate('24h / 2 / 2'), 6));
  });

  describe('Complex Expressions', () => {
    test('long expression', () => expectClose(evaluate('1:30 + 2h * 2 - 1:00 + 10h / 2'), 9.5));
    test('alternating operators', () => expectClose(evaluate('1h + 2h - 1h + 3h - 2h'), 3));
    test('mixed formats in complex expression', () => expectClose(evaluate('1:30 + 2h - 30m + 1d'), 27));
    test('nested with mixed operators', () => expectClose(evaluate('((1:00 + 1:00) * 2 + (3:00 - 1:00)) / 2'), 3));
    test('large expression', () => expectClose(evaluate('1h + 2h + 3h + 4h + 5h + 6:00'), 21));
  });

  describe('Edge Cases', () => {
    test('zero expression', () => expectClose(evaluate('0 + 0h'), 0));
    test('thirty minutes', () => expectClose(evaluate('30m'), 0.5));
    test('large time format', () => expectClose(evaluate('12:00'), 12));
  });

  describe('Invalid Input Handling', () => {
    test('missing closing parenthesis throws', () => expect(() => evaluate('(1+2')).toThrow());
    test('trailing token throws', () => expect(() => evaluate('1 2')).toThrow());
    test('unknown unit throws', () => expect(() => evaluate('1x')).toThrow());
    test('non-finite result throws', () => expect(() => evaluate('1/0')).toThrow());
    test('expression too long throws', () => expect(() => evaluate('1'.repeat(MAX_EXPRESSION_LENGTH + 1))).toThrow());
    test('expression too complex throws', () => expect(() => evaluate('1+'.repeat(1100) + '1')).toThrow());
  });
});