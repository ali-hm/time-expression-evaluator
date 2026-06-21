
class UnitRegistry { constructor() { this.units = { m: 1 / 60, h: 1, d: 24 } } get(u) { return this.units[u] } }
const registry = new UnitRegistry();
const MAX_CACHE_SIZE = 1000;
const MAX_EXPRESSION_LENGTH = 4096;
const MAX_TOKEN_COUNT = 2048;

function boundedCacheSet(cache, key, value) {
    if (cache.size >= MAX_CACHE_SIZE) {
        const oldestKey = cache.keys().next().value;
        if (oldestKey !== undefined) cache.delete(oldestKey);
    }
    cache.set(key, value);
}

function ensureFinite(value) {
    if (!Number.isFinite(value)) throw Error("non-finite result");
    return value;
}

class Parser {
    constructor(text) { this.t = text; this.p = 0; this.tokenCount = 0; this.c = this.next(); }
    next() {
        this.tokenCount++;
        if (this.tokenCount > MAX_TOKEN_COUNT) throw Error("Expression too complex");
        while (/\s/.test(this.t[this.p])) this.p++;
        if (this.p >= this.t.length) return { t: "eof" };
        let c = this.t[this.p];
        if ("+-*/()".includes(c)) {
            this.p++; return { t: c };
        }
        let m = this.t.slice(this.p).match(/^\d+(\.\d+)?/);
        if (m) {
            this.p += m[0].length; let v = +m[0];
            // Check for hh:mm format
            if (this.p < this.t.length && this.t[this.p] === ':') {
                this.p++; // skip the colon
                if (this.p >= this.t.length || !/^\d+/.test(this.t.slice(this.p))) throw Error("Expected minutes after ':'");
                let mm_m = this.t.slice(this.p).match(/^\d+/); this.p += mm_m[0].length;
                let mm = +mm_m[0]; v = v + mm / 60; // Convert hh:mm to total hours
            } else {
                let u = this.t.slice(this.p).match(/^[a-z]+/i);
                if (u) {
                    this.p += u[0].length;
                    const factor = registry.get(u[0]);
                    if (factor === undefined) throw Error(`Unknown unit ${u[0]}`);
                    v *= factor;
                }
            }
            return { t: "n", v };
        }
        throw Error("parse");
    }
    parseRoot() {
        const ast = this.parse();
        if (this.c.t !== 'eof') throw Error("Trailing token");
        return ast;
    }
    parse(p = 0) { let l = this.prefix(); const prec = { '+': 10, '-': 10, '*': 20, '/': 20 }; while ((prec[this.c.t] || 0) > p) { let o = this.c.t; this.c = this.next(); l = { k: 'b', o, l, r: this.parse(prec[o]) }; } return fold(l); }
    prefix() {
        if (this.c.t === 'n') {
            let n = { k: 'n', v: this.c.v };
            this.c = this.next();
            return n;
        }
        if (this.c.t === '-') {
            this.c = this.next();
            return { k: 'u', e: this.parse(30) };
        }
        if (this.c.t === '(') {
            this.c = this.next();
            let e = this.parse();
            if (this.c.t !== ')') throw Error("Missing )");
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
        const left = n.l.v;
        const right = n.r.v;
        const value = n.o === '+' ? left + right
            : n.o === '-' ? left - right
                : n.o === '*' ? left * right
                    : left / right;
        return { k: 'n', v: ensureFinite(value) };
    } 
    return n;
}
const astCache = new Map();
function evaluate(expr) {
    if (typeof expr !== 'string') throw Error("Expression must be a string");
    if (expr.length > MAX_EXPRESSION_LENGTH) throw Error("Expression too long");
    let ast = astCache.get(expr);
    if (!ast) {
        let p = new Parser(expr);
        ast = p.parseRoot();
        boundedCacheSet(astCache, expr, ast);
    }
    return ensureFinite(run(ast));
}
function run(n) {
    if (n.k === 'n') return n.v;
    if (n.k === 'u') return -run(n.e);
    const value = { '+': run(n.l) + run(n.r), '-': run(n.l) - run(n.r), '*': run(n.l) * run(n.r), '/': run(n.l) / run(n.r) }[n.o];
    return ensureFinite(value);
}
module.exports = { evaluate, MAX_EXPRESSION_LENGTH, MAX_TOKEN_COUNT };
