#!/usr/bin/env node

'use strict';

const TokenType = {
  NUMBER: 'NUMBER', STRING: 'STRING', IDENT: 'IDENT',
  PLUS: 'PLUS', MINUS: 'MINUS', STAR: 'STAR', SLASH: 'SLASH', PERCENT: 'PERCENT',
  EQ: 'EQ', EQEQ: 'EQEQ', NEQ: 'NEQ', LT: 'LT', GT: 'GT', LTE: 'LTE', GTE: 'GTE',
  AND: 'AND', OR: 'OR', NOT: 'NOT',
  LPAREN: 'LPAREN', RPAREN: 'RPAREN', LBRACE: 'LBRACE', RBRACE: 'RBRACE',
  COMMA: 'COMMA', SEMI: 'SEMI',
  LET: 'LET', IF: 'IF', ELSE: 'ELSE', WHILE: 'WHILE', FN: 'FN', RETURN: 'RETURN',
  TRUE: 'TRUE', FALSE: 'FALSE',
  EOF: 'EOF',
};

const KEYWORDS = {
  let: TokenType.LET, if: TokenType.IF, else: TokenType.ELSE,
  while: TokenType.WHILE, fn: TokenType.FN, return: TokenType.RETURN,
  true: TokenType.TRUE, false: TokenType.FALSE,
};

class Token {
  constructor(type, value, line) {
    this.type = type;
    this.value = value;
    this.line = line;
  }
}

class Lexer {
  constructor(source) {
    this.src = source;
    this.pos = 0;
    this.line = 1;
    this.tokens = [];
  }

  error(msg) {
    throw new Error(`Lexer error (line ${this.line}): ${msg}`);
  }

  peek(offset = 0) {
    return this.src[this.pos + offset];
  }

  advance() {
    const ch = this.src[this.pos++];
    if (ch === '\n') this.line++;
    return ch;
  }

  match(expected) {
    if (this.peek() === expected) { this.advance(); return true; }
    return false;
  }

  isDigit(c) { return c >= '0' && c <= '9'; }
  isAlpha(c) { return c && /[a-zA-Z_]/.test(c); }
  isAlphaNum(c) { return c && /[a-zA-Z0-9_]/.test(c); }

  tokenize() {
    while (this.pos < this.src.length) {
      this.skipWhitespaceAndComments();
      if (this.pos >= this.src.length) break;

      const startLine = this.line;
      const c = this.advance();

      if (this.isDigit(c)) { this.number(c, startLine); continue; }
      if (this.isAlpha(c)) { this.identifier(c, startLine); continue; }
      if (c === '"') { this.string(startLine); continue; }

      switch (c) {
        case '+': this.push(TokenType.PLUS, '+', startLine); break;
        case '-': this.push(TokenType.MINUS, '-', startLine); break;
        case '*': this.push(TokenType.STAR, '*', startLine); break;
        case '/': this.push(TokenType.SLASH, '/', startLine); break;
        case '%': this.push(TokenType.PERCENT, '%', startLine); break;
        case '(': this.push(TokenType.LPAREN, '(', startLine); break;
        case ')': this.push(TokenType.RPAREN, ')', startLine); break;
        case '{': this.push(TokenType.LBRACE, '{', startLine); break;
        case '}': this.push(TokenType.RBRACE, '}', startLine); break;
        case ',': this.push(TokenType.COMMA, ',', startLine); break;
        case ';': this.push(TokenType.SEMI, ';', startLine); break;
        case '=': {
          const isEqEq = this.match('=');
          this.push(isEqEq ? TokenType.EQEQ : TokenType.EQ, isEqEq ? '==' : '=', startLine);
          break;
        }
        case '!': {
          const isNeq = this.match('=');
          this.push(isNeq ? TokenType.NEQ : TokenType.NOT, isNeq ? '!=' : '!', startLine);
          break;
        }
        case '<': {
          const isLte = this.match('=');
          this.push(isLte ? TokenType.LTE : TokenType.LT, isLte ? '<=' : '<', startLine);
          break;
        }
        case '>': {
          const isGte = this.match('=');
          this.push(isGte ? TokenType.GTE : TokenType.GT, isGte ? '>=' : '>', startLine);
          break;
        }
        case '&':
          if (this.match('&')) this.push(TokenType.AND, '&&', startLine);
          else this.error(`unexpected character '&'`);
          break;
        case '|':
          if (this.match('|')) this.push(TokenType.OR, '||', startLine);
          else this.error(`unexpected character '|'`);
          break;
        default:
          this.error(`unexpected character '${c}'`);
      }
    }
    this.push(TokenType.EOF, null, this.line);
    return this.tokens;
  }

  skipWhitespaceAndComments() {
    while (this.pos < this.src.length) {
      const c = this.peek();
      if (c === ' ' || c === '\t' || c === '\r' || c === '\n') { this.advance(); continue; }
      if (c === '/' && this.peek(1) === '/') {
        while (this.pos < this.src.length && this.peek() !== '\n') this.advance();
        continue;
      }
      break;
    }
  }

  number(first, line) {
    let s = first;
    while (this.isDigit(this.peek())) s += this.advance();
    if (this.peek() === '.' && this.isDigit(this.peek(1))) {
      s += this.advance();
      while (this.isDigit(this.peek())) s += this.advance();
    }
    this.push(TokenType.NUMBER, parseFloat(s), line);
  }

  identifier(first, line) {
    let s = first;
    while (this.isAlphaNum(this.peek())) s += this.advance();
    const type = KEYWORDS[s] || TokenType.IDENT;
    this.push(type, s, line);
  }

  string(line) {
    let s = '';
    while (this.pos < this.src.length && this.peek() !== '"') {
      s += this.advance();
    }
    if (this.pos >= this.src.length) this.error('unterminated string');
    this.advance(); 
    this.push(TokenType.STRING, s, line);
  }

  push(type, value, line) {
    this.tokens.push(new Token(type, value, line));
  }
}

class Parser {
  constructor(tokens) {
    this.tokens = tokens;
    this.pos = 0;
  }

  peek() { return this.tokens[this.pos]; }
  previous() { return this.tokens[this.pos - 1]; }
  isAtEnd() { return this.peek().type === TokenType.EOF; }

  check(type) { return !this.isAtEnd() && this.peek().type === type; }

  advance() {
    if (!this.isAtEnd()) this.pos++;
    return this.previous();
  }

  matchAny(...types) {
    for (const t of types) {
      if (this.check(t)) { this.advance(); return true; }
    }
    return false;
  }

  expect(type, msg) {
    if (this.check(type)) return this.advance();
    const tok = this.peek();
    throw new Error(`Parse error (line ${tok.line}): ${msg}, got '${tok.type}'`);
  }

  parseProgram() {
    const statements = [];
    while (!this.isAtEnd()) statements.push(this.statement());
    return { type: 'Program', body: statements };
  }

  statement() {
    if (this.matchAny(TokenType.LET)) return this.letStatement();
    if (this.matchAny(TokenType.IF)) return this.ifStatement();
    if (this.matchAny(TokenType.WHILE)) return this.whileStatement();
    if (this.matchAny(TokenType.FN)) return this.fnStatement();
    if (this.matchAny(TokenType.RETURN)) return this.returnStatement();
    if (this.matchAny(TokenType.LBRACE)) return this.block();
    return this.exprStatement();
  }

  letStatement() {
    const name = this.expect(TokenType.IDENT, 'expected variable name').value;
    this.expect(TokenType.EQ, "expected '=' after variable name");
    const value = this.expression();
    this.expect(TokenType.SEMI, "expected ';' after let statement");
    return { type: 'Let', name, value };
  }

  ifStatement() {
    this.expect(TokenType.LPAREN, "expected '(' after if");
    const cond = this.expression();
    this.expect(TokenType.RPAREN, "expected ')' after if condition");
    const thenBranch = this.statement();
    let elseBranch = null;
    if (this.matchAny(TokenType.ELSE)) elseBranch = this.statement();
    return { type: 'If', cond, thenBranch, elseBranch };
  }

  whileStatement() {
    this.expect(TokenType.LPAREN, "expected '(' after while");
    const cond = this.expression();
    this.expect(TokenType.RPAREN, "expected ')' after while condition");
    const body = this.statement();
    return { type: 'While', cond, body };
  }

  fnStatement() {
    const name = this.expect(TokenType.IDENT, 'expected function name').value;
    this.expect(TokenType.LPAREN, "expected '(' after function name");
    const params = [];
    if (!this.check(TokenType.RPAREN)) {
      do {
        params.push(this.expect(TokenType.IDENT, 'expected parameter name').value);
      } while (this.matchAny(TokenType.COMMA));
    }
    this.expect(TokenType.RPAREN, "expected ')' after parameters");
    this.expect(TokenType.LBRACE, "expected '{' before function body");
    const body = this.block();
    return { type: 'FnDecl', name, params, body };
  }

  returnStatement() {
    let value = null;
    if (!this.check(TokenType.SEMI)) value = this.expression();
    this.expect(TokenType.SEMI, "expected ';' after return");
    return { type: 'Return', value };
  }

  block() {
    const statements = [];
    while (!this.check(TokenType.RBRACE) && !this.isAtEnd()) statements.push(this.statement());
    this.expect(TokenType.RBRACE, "expected '}' after block");
    return { type: 'Block', body: statements };
  }

  exprStatement() {
    const expr = this.expression();
    this.expect(TokenType.SEMI, "expected ';' after expression");
    return { type: 'ExprStmt', expr };
  }

  expression() { return this.assignment(); }

  assignment() {
    const expr = this.logicalOr();
    if (this.matchAny(TokenType.EQ)) {
      const value = this.assignment();
      if (expr.type === 'Identifier') return { type: 'Assign', name: expr.name, value };
      throw new Error('Invalid assignment target');
    }
    return expr;
  }

  logicalOr() {
    let expr = this.logicalAnd();
    while (this.matchAny(TokenType.OR)) {
      const right = this.logicalAnd();
      expr = { type: 'Logical', op: '||', left: expr, right };
    }
    return expr;
  }

  logicalAnd() {
    let expr = this.equality();
    while (this.matchAny(TokenType.AND)) {
      const right = this.equality();
      expr = { type: 'Logical', op: '&&', left: expr, right };
    }
    return expr;
  }

  equality() {
    let expr = this.comparison();
    while (this.matchAny(TokenType.EQEQ, TokenType.NEQ)) {
      const op = this.previous().value;
      const right = this.comparison();
      expr = { type: 'Binary', op, left: expr, right };
    }
    return expr;
  }

  comparison() {
    let expr = this.term();
    while (this.matchAny(TokenType.LT, TokenType.GT, TokenType.LTE, TokenType.GTE)) {
      const op = this.previous().value;
      const right = this.term();
      expr = { type: 'Binary', op, left: expr, right };
    }
    return expr;
  }

  term() {
    let expr = this.factor();
    while (this.matchAny(TokenType.PLUS, TokenType.MINUS)) {
      const op = this.previous().value;
      const right = this.factor();
      expr = { type: 'Binary', op, left: expr, right };
    }
    return expr;
  }

  factor() {
    let expr = this.unary();
    while (this.matchAny(TokenType.STAR, TokenType.SLASH, TokenType.PERCENT)) {
      const op = this.previous().value;
      const right = this.unary();
      expr = { type: 'Binary', op, left: expr, right };
    }
    return expr;
  }

  unary() {
    if (this.matchAny(TokenType.NOT, TokenType.MINUS)) {
      const op = this.previous().value;
      const right = this.unary();
      return { type: 'Unary', op, right };
    }
    return this.call();
  }

  call() {
    let expr = this.primary();
    while (this.matchAny(TokenType.LPAREN)) {
      const args = [];
      if (!this.check(TokenType.RPAREN)) {
        do { args.push(this.expression()); } while (this.matchAny(TokenType.COMMA));
      }
      this.expect(TokenType.RPAREN, "expected ')' after arguments");
      expr = { type: 'Call', callee: expr, args };
    }
    return expr;
  }

  primary() {
    if (this.matchAny(TokenType.NUMBER)) return { type: 'Number', value: this.previous().value };
    if (this.matchAny(TokenType.STRING)) return { type: 'String', value: this.previous().value };
    if (this.matchAny(TokenType.TRUE)) return { type: 'Bool', value: true };
    if (this.matchAny(TokenType.FALSE)) return { type: 'Bool', value: false };
    if (this.matchAny(TokenType.IDENT)) return { type: 'Identifier', name: this.previous().value };
    if (this.matchAny(TokenType.LPAREN)) {
      const expr = this.expression();
      this.expect(TokenType.RPAREN, "expected ')' after expression");
      return expr;
    }
    const tok = this.peek();
    throw new Error(`Parse error (line ${tok.line}): unexpected token '${tok.type}'`);
  }
}


class Environment {
  constructor(parent = null) {
    this.vars = new Map();
    this.parent = parent;
  }
  define(name, value) { this.vars.set(name, value); }
  get(name) {
    if (this.vars.has(name)) return this.vars.get(name);
    if (this.parent) return this.parent.get(name);
    throw new Error(`Undefined variable '${name}'`);
  }
  set(name, value) {
    if (this.vars.has(name)) { this.vars.set(name, value); return; }
    if (this.parent) { this.parent.set(name, value); return; }
    throw new Error(`Undefined variable '${name}'`);
  }
}

class MiniFunction {
  constructor(decl, closure) {
    this.decl = decl;
    this.closure = closure;
  }
  call(interpreter, args) {
    const env = new Environment(this.closure);
    this.decl.params.forEach((p, i) => env.define(p, args[i]));
    try {
      interpreter.execBlock(this.decl.body, env);
    } catch (r) {
      if (r instanceof ReturnSignal) return r.value;
      throw r;
    }
    return null;
  }
}

class ReturnSignal {
  constructor(value) { this.value = value; }
}

class Interpreter {
  constructor() {
    this.globals = new Environment();
    this.setupBuiltins();
  }

  setupBuiltins() {
    this.globals.define('print', {
      call: (_i, args) => { console.log(...args.map(this.stringify)); return null; },
    });
  }

  stringify(v) {
    if (v === null || v === undefined) return 'nil';
    if (typeof v === 'number') return String(v);
    return String(v);
  }

  run(program) {
    for (const stmt of program.body) this.execStatement(stmt, this.globals);
  }

  execBlock(block, env) {
    for (const stmt of block.body) this.execStatement(stmt, env);
  }

  execStatement(stmt, env) {
    switch (stmt.type) {
      case 'Let':
        env.define(stmt.name, this.evaluate(stmt.value, env));
        return;
      case 'ExprStmt':
        this.evaluate(stmt.expr, env);
        return;
      case 'Block':
        this.execBlock(stmt, new Environment(env));
        return;
      case 'If':
        if (this.truthy(this.evaluate(stmt.cond, env))) this.execStatement(stmt.thenBranch, env);
        else if (stmt.elseBranch) this.execStatement(stmt.elseBranch, env);
        return;
      case 'While':
        while (this.truthy(this.evaluate(stmt.cond, env))) this.execStatement(stmt.body, env);
        return;
      case 'FnDecl':
        env.define(stmt.name, new MiniFunction(stmt, env));
        return;
      case 'Return':
        throw new ReturnSignal(stmt.value ? this.evaluate(stmt.value, env) : null);
      default:
        throw new Error(`Unknown statement type: ${stmt.type}`);
    }
  }

  evaluate(node, env) {
    switch (node.type) {
      case 'Number': return node.value;
      case 'String': return node.value;
      case 'Bool': return node.value;
      case 'Identifier': return env.get(node.name);
      case 'Assign': {
        const value = this.evaluate(node.value, env);
        env.set(node.name, value);
        return value;
      }
      case 'Unary': {
        const right = this.evaluate(node.right, env);
        if (node.op === '-') return -right;
        if (node.op === '!') return !this.truthy(right);
        throw new Error(`Unknown unary operator ${node.op}`);
      }
      case 'Logical': {
        const left = this.evaluate(node.left, env);
        if (node.op === '||') return this.truthy(left) ? left : this.evaluate(node.right, env);
        return this.truthy(left) ? this.evaluate(node.right, env) : left;
      }
      case 'Binary': return this.evalBinary(node, env);
      case 'Call': {
        const callee = this.evaluate(node.callee, env);
        const args = node.args.map((a) => this.evaluate(a, env));
        if (!callee || typeof callee.call !== 'function') {
          throw new Error('Attempted to call a non-function value');
        }
        return callee.call(this, args);
      }
      default:
        throw new Error(`Unknown expression type: ${node.type}`);
    }
  }

  evalBinary(node, env) {
    const l = this.evaluate(node.left, env);
    const r = this.evaluate(node.right, env);
    switch (node.op) {
      case '+':
        if (typeof l === 'string' || typeof r === 'string') return this.stringify(l) + this.stringify(r);
        return l + r;
      case '-': return l - r;
      case '*': return l * r;
      case '/': return l / r;
      case '%': return l % r;
      case '==': return l === r;
      case '!=': return l !== r;
      case '<': return l < r;
      case '>': return l > r;
      case '<=': return l <= r;
      case '>=': return l >= r;
      default: throw new Error(`Unknown binary operator ${node.op}`);
    }
  }

  truthy(v) {
    if (v === null || v === undefined || v === false) return false;
    return true;
  }
}

function runSource(source) {
  const tokens = new Lexer(source).tokenize();
  const ast = new Parser(tokens).parseProgram();
  new Interpreter().run(ast);
}

function main() {
  const fs = require('fs');
  const file = process.argv[2];
  if (!file) {
    console.error('Usage: node interpreter.js <script.mini>');
    process.exit(1);
  }
  const source = fs.readFileSync(file, 'utf8');
  try {
    runSource(source);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}

if (require.main === module) main();

module.exports = { Lexer, Parser, Interpreter, runSource };
