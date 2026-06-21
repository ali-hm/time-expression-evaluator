// Quick verification script for hh:mm format support

class UnitRegistry { 
    constructor() { this.units = { m: 1 / 60, h: 1, d: 24 } } 
    get(u) { return this.units[u] } 
}
const registry = new UnitRegistry();

class Parser {
    constructor(text) { this.t = text; this.p = 0; this.c = this.next(); }
    next() {
        while (/\s/.test(this.t[this.p])) this.p++; 
        if (this.p >= this.t.length) return { t: "eof" };
        let c = this.t[this.p];
        if ("+-*/()".includes(c)) { this.p++; return { t: c }; }
        let m = this.t.slice(this.p).match(/^\d+(\.\d+)?/); 
        if (m) { 
            this.p += m[0].length; 
            let v = +m[0]; 
            // Check for hh:mm format
            if (this.p < this.t.length && this.t[this.p] === ':') {
                this.p++; // skip the colon
                if (this.p >= this.t.length || !/^\d+/.test(this.t.slice(this.p))) throw Error("Expected minutes after ':'");
                let mm_m = this.t.slice(this.p).match(/^\d+/); 
                this.p += mm_m[0].length;
                let mm = +mm_m[0]; 
                v = v + mm / 60; // Convert hh:mm to total hours
            } else {
                let u = this.t.slice(this.p).match(/^[a-z]+/i); 
                if (u) { this.p += u[0].length; v *= registry.get(u[0]); }
            }
            return { t: "n", v }; 
        }
        throw Error("parse");
    }
    parse(p = 0) { 
        let l = this.prefix(); 
        const prec = { '+': 10, '-': 10, '*': 20, '/': 20 }; 
        while ((prec[this.c.t] || 0) > p) { 
            let o = this.c.t; 
            this.c = this.next(); 
            l = { k: 'b', o, l, r: this.parse(prec[o]) }; 
        } 
        return fold(l); 
    }
    prefix() { 
        if (this.c.t === 'n') { 
            let n = { k: 'n', v: this.c.v }; 
            this.c = this.next(); 
            return n; 
        } 
        if (this.c.t === '-') { 
            this.c = this.next(); 
            return { k: 'u', e: this.parse(30) } 
        }; 
        if (this.c.t === '(') { 
            this.c = this.next(); 
            let e = this.parse(); 
            this.c = this.next(); 
            return e; 
        } 
        throw Error("expr"); 
    }
}

function fold(n) { 
    if (!n) return n; 
    if (n.k === 'u' && n.e.k === 'n') return { k: 'n', v: -n.e.v }; 
    if (n.k === 'b' && n.l.k === 'n' && n.r.k === 'n') { 
        return { k: 'n', v: eval(`${n.l.v}${n.o}${n.r.v}`) } 
    } 
    return n; 
}

const astCache = new Map();
function evaluate(expr) { 
    let ast = astCache.get(expr); 
    if (!ast) { 
        let p = new Parser(expr); 
        ast = p.parse(); 
        astCache.set(expr, ast); 
    } 
    return run(ast); 
}

function run(n) { 
    if (n.k === 'n') return n.v; 
    if (n.k === 'u') return -run(n.e); 
    return { '+': run(n.l) + run(n.r), '-': run(n.l) - run(n.r), '*': run(n.l) * run(n.r), '/': run(n.l) / run(n.r) }[n.o]; 
}

// Test cases
const testCases = [
    { expr: "1:00", expected: 1, desc: "1 hour" },
    { expr: "1:30", expected: 1.5, desc: "1:30 hours" },
    { expr: "2:45", expected: 2.75, desc: "2:45 hours" },
    { expr: "1:30 + 2h", expected: 3.5, desc: "1:30 + 2h" },
    { expr: "1:30 + 2:15", expected: 3.75, desc: "1:30 + 2:15" },
    { expr: "-(1:30)", expected: -1.5, desc: "Negation of 1:30" },
];

console.log("Testing hh:mm format support in JavaScript\n");
let passed = 0;
let failed = 0;

for (const test of testCases) {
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

console.log(`\n========================================`);
console.log(`Test Summary: ${passed} passed, ${failed} failed out of ${passed + failed} total`);
console.log(`Success Rate: ${Math.round((passed / (passed + failed)) * 100)}%`);
console.log(`========================================`);
