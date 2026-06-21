
class UnitRegistry {
  private units: Record<string, number>;
  
  constructor() {
    this.units = { m: 1/60, h: 1, d: 24 };
  }
  
  get(u: string): number {
    return this.units[u];
  }
}

const registry = new UnitRegistry();
const MAX_CACHE_SIZE = 1000;
const MAX_EXPRESSION_LENGTH = 4096;
const MAX_TOKEN_COUNT = 2048;

function boundedCacheSet(cache: Map<string, any>, key: string, value: any): void {
  if (cache.size >= MAX_CACHE_SIZE) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) cache.delete(oldestKey);
  }
  cache.set(key, value);
}

function ensureFinite(value: number): number {
  if (!Number.isFinite(value)) throw Error("non-finite result");
  return value;
}

interface Token {
  t: string;
  v?: number;
}

class Parser {
  private t: string;
  private p: number;
  private tokenCount: number;
  private c: Token;
  
  constructor(text: string) {
    this.t = text;
    this.p = 0;
    this.tokenCount = 0;
    this.c = this.next();
  }
  
  private next(): Token {
    this.tokenCount++;
    if (this.tokenCount > MAX_TOKEN_COUNT) throw Error("Expression too complex");
    while (/\s/.test(this.t[this.p])) this.p++;
    if (this.p >= this.t.length) return { t: "eof" };
    
    let c = this.t[this.p];
    if ("+-*/()".includes(c)) {
      this.p++;
      return { t: c };
    }
    
    let m = this.t.slice(this.p).match(/^\d+(\.\d+)?/);
    if (m) {
      this.p += m[0].length;
      let v = +m[0];
      
      // Check for hh:mm format
      if (this.p < this.t.length && this.t[this.p] === ':') {
        this.p++;
        if (this.p >= this.t.length || !/^\d+/.test(this.t.slice(this.p)))
          throw Error("Expected minutes after ':'");
        let mm_m = this.t.slice(this.p).match(/^\d+/);
        if (mm_m) {
          this.p += mm_m[0].length;
          let mm = +mm_m[0];
          v = v + mm / 60;
        }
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

  parseRoot(): any {
    const ast = this.parse();
    if (this.c.t !== 'eof') throw Error("Trailing token");
    return ast;
  }
  
  parse(p = 0): any {
    let l = this.prefix();
    const prec: Record<string, number> = { '+': 10, '-': 10, '*': 20, '/': 20 };
    while ((prec[this.c.t] || 0) > p) {
      let o = this.c.t;
      this.c = this.next();
      l = { k: 'b', o, l, r: this.parse(prec[o]) };
    }
    return fold(l);
  }
  
  private prefix(): any {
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

function fold(n: any): any {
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

const astCache = new Map<string, any>();

function evaluate(expr: string): number {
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

function run(n: any): number {
  if (n.k === 'n') return n.v;
  if (n.k === 'u') return -run(n.e);
  const ops: Record<string, number> = {
    '+': run(n.l) + run(n.r),
    '-': run(n.l) - run(n.r),
    '*': run(n.l) * run(n.r),
    '/': run(n.l) / run(n.r)
  };
  return ensureFinite(ops[n.o]);
}

export { evaluate, MAX_EXPRESSION_LENGTH, MAX_TOKEN_COUNT };
