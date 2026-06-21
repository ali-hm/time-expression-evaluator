
// Production-grade C# Time Expression Evaluator (single-file library)
using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Globalization;
using System.Linq.Expressions;

namespace TimeExpression;

public enum TokenType { Number, Identifier, Plus, Minus, Star, Slash, LParen, RParen, EOF }
public sealed record Token(TokenType Type, string Text, double Number, int Position);
public sealed class ParseException : Exception { public ParseException(string m) : base(m) { } }

public static class UnitRegistry
{
  private static readonly ConcurrentDictionary<string, double> Units = new();
  static UnitRegistry() { Register("m", 1d / 60); Register("h", 1); Register("d", 24); }
  public static void Register(string n, double f) => Units[n] = f;
  public static bool TryGet(string n, out double f) => Units.TryGetValue(n, out f);
}

public abstract record Ast;
public sealed record NumberNode(double Value) : Ast;
public sealed record UnaryNode(TokenType Op, Ast Expr) : Ast;
public sealed record BinaryNode(Ast L, TokenType Op, Ast R) : Ast;

public sealed class Lexer
{
  private readonly string s;
  private int p;
  private int tokenCount;
  public Lexer(string s) { this.s = s; p = 0; }
  public Lexer(ReadOnlySpan<char> s) { this.s = s.ToString(); p = 0; }
  public Token Next()
  {
    tokenCount++;
    if (tokenCount > Evaluator.MaxTokenCount) throw new ParseException("Expression too complex");
    while (p < s.Length && char.IsWhiteSpace(s[p])) p++;
    if (p >= s.Length) return new(TokenType.EOF, "", 0, p);
    char c = s[p];
    if ("+-*/()".Contains(c))
    {
      p++;
      return new(c switch { '+' => TokenType.Plus, '-' => TokenType.Minus, '*' => TokenType.Star, '/' => TokenType.Slash, '(' => TokenType.LParen, _ => TokenType.RParen }, c.ToString(), 0, p - 1);
    }
    if (char.IsDigit(c) || c == '.')
    {
      int st = p;
      while (p < s.Length && (char.IsDigit(s[p]) || s[p] == '.'))
      {
        p++;
      }
      var numberText = s[st..p];
      if (!double.TryParse(numberText, NumberStyles.Float, CultureInfo.InvariantCulture, out double v))
        throw new ParseException($"Invalid number '{numberText}'");
      // Check for hh:mm format
      if (p < s.Length && s[p] == ':')
      {
        p++; // skip the colon
        if (p >= s.Length || !char.IsDigit(s[p]))
          throw new ParseException("Expected minutes after ':'");
        int mm_st = p;
        while (p < s.Length && char.IsDigit(s[p])) p++;
        double mm = double.Parse(s[mm_st..p], CultureInfo.InvariantCulture);
        v = v + mm / 60; // Convert hh:mm to total hours
      }
      else
      {
        int id = p;
        while (p < s.Length && char.IsLetter(s[p])) p++;
        if (p > id)
        {
          var u = s[id..p];
          if (!UnitRegistry.TryGet(u.ToString(), out var f))
            throw new ParseException("Unknown unit " + u); v *= f;
        }
      }
      return new(TokenType.Number, "", v, st);
    }
    throw new ParseException($"Unexpected '{c}' at {p}");
  }
}

public sealed class PrattParser
{
  Token cur; Lexer lex;
  static readonly Dictionary<TokenType, int> Prec = new() { [TokenType.Plus] = 10, [TokenType.Minus] = 10, [TokenType.Star] = 20, [TokenType.Slash] = 20 };
  public PrattParser(string e)
  {
    if (e.Length > Evaluator.MaxExpressionLength) throw new ParseException("Expression too long");
    lex = new Lexer(e); cur = lex.Next();
  }
  void Adv() => cur = lex.Next();
  public Ast Parse()
  {
    var a = Expr();
    if (cur.Type != TokenType.EOF) throw new ParseException("Trailing token"); return Fold(a);
  }
  Ast Expr(int p = 0)
  {
    var l = Prefix();
    while (Prec.TryGetValue(cur.Type, out var bp) && bp > p)
    {
      var op = cur.Type; Adv(); l = new BinaryNode(l, op, Expr(bp));
    }
    return l;
  }
  Ast Prefix()
  {
    if (cur.Type == TokenType.Number)
    {
      var n = new NumberNode(cur.Number); Adv(); return n;
    }
    if (cur.Type == TokenType.Minus)
    {
      Adv(); return new UnaryNode(TokenType.Minus, Expr(30));
    }
    if (cur.Type == TokenType.LParen)
    {
      Adv();
      var e = Expr();
      if (cur.Type != TokenType.RParen) throw new ParseException("Missing )");
      Adv();
      return e;
    }
    throw new ParseException("Expression expected");
  }
  static double EnsureFinite(double value)
  {
    if (double.IsNaN(value) || double.IsInfinity(value)) throw new ParseException("non-finite result");
    return value;
  }
  static Ast Fold(Ast n) => n switch
  {
    UnaryNode u when Fold(u.Expr) is NumberNode x => new NumberNode(-x.Value),
    BinaryNode b when Fold(b.L) is NumberNode l && Fold(b.R) is NumberNode r => new NumberNode(EnsureFinite(b.Op switch
    {
      TokenType.Plus => l.Value + r.Value,
      TokenType.Minus => l.Value - r.Value,
      TokenType.Star => l.Value * r.Value,
      _ => l.Value / r.Value
    })),
    _ => n
  };
}

public static class Evaluator
{
  public const int MaxExpressionLength = 4096;
  public const int MaxTokenCount = 2048;
  private const int MaxCacheSize = 1000;
  static readonly ConcurrentDictionary<string, Ast> AstCache = new();
  static readonly ConcurrentDictionary<string, Func<double>> DelegateCache = new();
  static readonly ConcurrentQueue<string> CacheOrder = new();
  public static double Evaluate(string e) => EnsureFinite(Compile(e)());
  public static Func<double> Compile(string e) => DelegateCache.GetOrAdd(e, key =>
  {
    var ast = AstCache.GetOrAdd(key, k => new PrattParser(k).Parse());
    var body = Build(ast);
    var compiled = Expression.Lambda<Func<double>>(body).Compile();
    CacheOrder.Enqueue(key);
    TrimCaches();
    return () => EnsureFinite(compiled());
  });
  static double EnsureFinite(double value)
  {
    if (double.IsNaN(value) || double.IsInfinity(value)) throw new ParseException("non-finite result");
    return value;
  }
  static void TrimCaches()
  {
    while (DelegateCache.Count > MaxCacheSize && CacheOrder.TryDequeue(out var oldest))
    {
      DelegateCache.TryRemove(oldest, out _);
      AstCache.TryRemove(oldest, out _);
    }
  }
  static Expression Build(Ast n) => n switch
  {
    NumberNode x => Expression.Constant(x.Value),
    UnaryNode u => Expression.Negate(Build(u.Expr)),
    BinaryNode b => b.Op switch
    {
      TokenType.Plus => Expression.Add(Build(b.L), Build(b.R)),
      TokenType.Minus => Expression.Subtract(Build(b.L), Build(b.R)),
      TokenType.Star => Expression.Multiply(Build(b.L), Build(b.R)),
      _ => Expression.Divide(Build(b.L), Build(b.R))
    },
    _ => throw new InvalidOperationException()
  };
}
