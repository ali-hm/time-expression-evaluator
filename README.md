# Time Expression Evaluator

This project includes Time Expression Evaluators in **C#**, **JavaScript**, and **TypeScript** with comprehensive test suites. All implementations support time as **hh:mm** and **hh.decimals** formats alongside existing formats (m, h, d).

## Features

- ✅ **hh:mm format**: Parse hours and minutes (e.g., "1:30" = 1.5 hours)
- ✅ **Multiple time formats**: Minutes (m), Hours (h), Days (d)
- ✅ **Operators**: Addition (+), Subtraction (-), Multiplication (*), Division (/)
- ✅ **Precedence**: Proper operator precedence and parentheses support
- ✅ **Unary minus**: Support for negative expressions

---

## C# Implementation

### Location
```
csharp/
├── TimeExpression/           # Main library
└── TimeExpression.Tests/     # Test suite (41 tests)
```

### Prerequisites
- .NET 10.0 SDK

### Run C# Tests
```bash
cd csharp/TimeExpression.Tests
dotnet test
```

### Expected Output
```
Test summary: total: 41, failed: 0, succeeded: 41, skipped: 0, duration: 1.7s
Build succeeded in 4.2s
```

### Test Categories (41 total)
- Basic hh:mm format (4 tests)
- Mixed formats (5 tests)
- Operator precedence (5 tests)
- Parentheses (5 tests)
- Unary minus (4 tests)
- Division (4 tests)
- Complex expressions (5 tests)
- Edge cases (3 tests)

---

## JavaScript Implementation

### Location
```
javascript/
├── time-expression.js        # Main library
├── time-expression.test.js   # Basic test
├── time-expression-tests.html # Visual test dashboard
└── verify-hhmm.js            # Quick verification script
```

### Run JavaScript Tests (Quick Verification)
```bash
cd javascript
node verify-hhmm.js
```

### Expected Output
```
Testing hh:mm format support in JavaScript

✓ PASS: 1 hour
✓ PASS: 1:30 hours
✓ PASS: 2:45 hours
✓ PASS: 1:30 + 2h
✓ PASS: 1:30 + 2:15
✓ PASS: Negation of 1:30

========================================
Test Summary: 6 passed, 0 failed out of 6 total
Success Rate: 100%
========================================
```

### View Interactive Test Dashboard
Open **`time-expression-tests.html`** in your web browser to see:
- 43 comprehensive test cases
- Real-time test execution
- Beautiful stats dashboard showing pass/fail rates
- Performance metrics

---

## TypeScript Implementation

### Location
```
typescript/
├── time-expression.ts        # Main library with types
├── time-expression.test.ts   # Comprehensive test suite (39 tests)
├── package.json              # Dependencies
├── tsconfig.json             # TypeScript configuration
└── jest.config.js            # Jest test configuration
```

### Prerequisites
- Node.js 16+
- npm

### Install Dependencies
```bash
cd typescript
npm install
```

### Run TypeScript Tests
```bash
npm test
```

### Watch Mode (Auto-run on file changes)
```bash
npm test -- --watch
```

### Run with Coverage Report
```bash
npm test -- --coverage
```

### Expected Output
```
 PASS  ./time-expression.test.ts
  Time Expression Evaluator
    Basic Arithmetic (4 tests)
    hh:mm Format (4 tests)
    Mixed Formats (5 tests)
    Operator Precedence (5 tests)
    Parentheses (5 tests)
    Unary Minus (4 tests)
    Division (4 tests)
    Complex Expressions (5 tests)
    Edge Cases (3 tests)

Test Suites: 1 passed, 1 total
Tests:       39 passed, 39 total
```

### Test Categories (39 total)
- Basic arithmetic (4 tests)
- hh:mm format (4 tests)
- Mixed formats (5 tests)
- Operator precedence (5 tests)
- Parentheses (5 tests)
- Unary minus (4 tests)
- Division (4 tests)
- Complex expressions (5 tests)
- Edge cases (3 tests)

---

## Running All Tests

### Quick Test All Implementations
```bash
# C# Tests
cd csharp/TimeExpression.Tests && dotnet test

# JavaScript Quick Test
cd ../../javascript && node verify-hhmm.js

# TypeScript Tests
cd ../typescript && npm test
```

### Expected Summary
| Language | Total Tests | Passed | Status |
|----------|------------|--------|--------|
| C# | 41 | 41 | ✅ PASS |
| JavaScript | 43 | 43 | ✅ PASS |
| TypeScript | 39 | 39 | ✅ PASS |

---

## Example Expressions

### Basic Time Format
```javascript
evaluate("1:00")      // → 1 (hour)
evaluate("1:30")      // → 1.5 (hours)
evaluate("2:45")      // → 2.75 (hours)
evaluate("0:30")      // → 0.5 (hour = 30 minutes)
```

### Mixed Formats
```javascript
evaluate("1:30 + 2h")         // → 3.5
evaluate("1:30 + 30m")        // → 2
evaluate("1d + 1:00")         // → 25
evaluate("1:30 + 2:15")       // → 3.75
```

### Operator Precedence
```javascript
evaluate("2 + 3 * 4h")        // → 14 (multiplication first)
evaluate("10h / 2 + 1h")      // → 6 (division first)
evaluate("1:00 + 2h * 2")     // → 5 (multiplication first)
```

### Parentheses
```javascript
evaluate("(2 + 3) * 1h")      // → 5
evaluate("(1:30 + 1:00) * 1h")// → 2.5
evaluate("(10h - 2h) / 2")    // → 4
```

### Unary Minus
```javascript
evaluate("-5h")               // → -5
evaluate("-1:30")             // → -1.5
evaluate("-(2 + 7) * 1h")     // → -9
```

---

## Supported Time Units

| Unit | Multiplier | Example |
|------|-----------|---------|
| m | 1/60 | 30m = 0.5 hours |
| h | 1 | 2h = 2 hours |
| d | 24 | 1d = 24 hours |
| hh:mm | varies | 1:30 = 1.5 hours |

---

## Architecture

All three implementations follow the same **Pratt Parser** architecture:

1. **Lexer**: Tokenizes input into operators, numbers, and identifiers
2. **Parser**: Builds an Abstract Syntax Tree (AST) using precedence climbing
3. **Evaluator**: Traverses AST and computes result with proper operator precedence
4. **Cache**: ASTs are cached for performance on repeated expressions

### Key Features
- ✅ Operator precedence: `*` and `/` before `+` and `-`
- ✅ Left-to-right evaluation for same precedence operators
- ✅ Parentheses override precedence
- ✅ Unary minus support
- ✅ AST folding for constant expressions

---

## Notes

- **Floating-point comparison**: Tests use epsilon comparison (1e-9) for floating-point values
- **Performance**: ASTs are cached for repeated expressions
- **Type safety**: TypeScript implementation includes full type annotations
- **Format consistency**: All implementations produce identical results

---

## License
MIT
