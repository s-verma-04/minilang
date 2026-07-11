# MiniLang

A small interpreted programming language, implemented from scratch in JavaScript (Node.js) —
no parser-generator libraries, no dependencies. Demonstrates the full front-to-back pipeline
of a language implementation: **lexing → parsing → AST → tree-walking evaluation**.

## Features

- Variables (`let`), assignment, and lexical scoping (block-level environments)
- Arithmetic (`+ - * / %`), comparison (`== != < > <= >=`), and logical (`&& || !`) operators
  with correct operator precedence
- Control flow: `if` / `else if` / `else`, `while`
- Functions: declaration, recursion, return values, closures over the defining scope
- Strings, numbers, booleans; string concatenation
- `//` comments
- Clear syntax/runtime error messages with line numbers

## Example

```
fn fib(n) {
    if (n < 2) { return n; }
    return fib(n - 1) + fib(n - 2);
}

let i = 0;
while (i < 10) {
    print("fib(", i, ") =", fib(i));
    i = i + 1;
}
```

## Running

```bash
node interpreter.js examples/fib.mini
node interpreter.js examples/logic.mini
```

## How it works

1. **Lexer** (`Lexer` class) — scans raw source character-by-character into a flat token
   stream (numbers, strings, identifiers, keywords, operators, punctuation), skipping
   whitespace and comments.
2. **Parser** (`Parser` class) — a recursive-descent parser that builds an Abstract Syntax
   Tree. Expression parsing is layered by precedence (`||` → `&&` → equality → comparison →
   `+-` → `*/%` → unary → call/primary), which is the standard technique for hand-written
   precedence climbing without a grammar generator.
3. **Interpreter** (`Interpreter` class) — walks the AST directly and evaluates it, using a
   chain of `Environment` objects (linked scopes) for variable lookup, assignment, and
   function closures.

## Possible extensions

- Arrays / objects and indexing
- `for` loops
- Better error recovery (report multiple parse errors instead of stopping at the first)
- A bytecode compiler + VM instead of tree-walking, for a performance comparison writeup
