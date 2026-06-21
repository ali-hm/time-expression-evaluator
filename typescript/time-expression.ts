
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

interface Token {
  t: string;
  v?: number;
}

class Parser {
  private t: string;
  private p: number;
  private c: Token;
  
  constructor(text: string) {
    this.t = text;
    this.p = 0;
    this.c = this.next();
  }
  
  private next(): Token {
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
          v *= registry.get(u[0]);
        }
      }
      return { t: "n", v };
    }
    
    throw Error("parse");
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
    return { k: 'n', v: eval(`${n.l.v}${n.o}${n.r.v}`) };
  }
  return n;
}

const astCache = new Map<string, any>();

function evaluate(expr: string): number {
  let ast = astCache.get(expr);
  if (!ast) {
    let p = new Parser(expr);
    ast = p.parse();
    astCache.set(expr, ast);
  }
  return run(ast);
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
  return ops[n.o];
}

export { evaluate };
