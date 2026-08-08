// parser.js
// Takes the token list from the lexer and builds an AST (abstract syntax tree)

import { TT } from './lexer.js';
import { Num, Var, BinOp, UnaryMinus, FunctionDef, PrintStmt, DeriveStmt, EvalStmt, TangentStmt } from './ast.js';

// Custom error class for parse errors
export class ParseError extends Error {
    constructor(msg, token) {
        let pos = '';
        if (token) {
            pos = ' at col ' + token.col + ' (got ' + token.type + '(' + token.value + '))';
        }
        super('Parse error' + pos + ': ' + msg);
    }
}

class Parser {
    constructor(tokens) {
        this.tokens = tokens;
        this.pos = 0; // current pos in the token list
    }

    //HELPER FNS to handle tokens during parsing

    // look at the current token
    peek() {
        return this.tokens[this.pos];
    }

    // return the current token and move on
    advance() {
        const token = this.tokens[this.pos];
        this.pos++;
        return token;
    }

    // return true if token matches a type
    check(type) {
        return this.peek().type === type;
    }

    // consume the token expecting type, and advance if it matches
    expect(type) {
        if (!this.check(type)) {
            throw new ParseError('expected ' + type, this.peek());
        }
        return this.advance();
    }

    // statements should be the first thing on every line
    // look at the first token to decide what kind of statement it is

    parseStatement() {
        const t = this.peek();
        if (t.type === TT.FUNCTION) return this.parseFunctionDef(); // function f(x)
        if (t.type === TT.PRINT) return this.parsePrint();        // print f  /  print derive f
        if (t.type === TT.DERIVE) return this.parseDerive();       // derive f
        if (t.type === TT.EVAL) return this.parseEval();         // eval f at 3
        if (t.type === TT.TANGENT) return this.parseTangent();      // tangent f at 3
        throw new ParseError('unexpected token', t);
    }

    // Parses: function f(x) = expr
    parseFunctionDef() {
        this.expect(TT.FUNCTION);         // consume the function keyword
        const name = this.expect(TT.IDENT).value; // function name
        this.expect(TT.LPAREN);           // consume (

        // collect parameter names, separated by commas
        const params = [];
        if (!this.check(TT.RPAREN)) {
            params.push(this.expect(TT.IDENT).value); // first param
            while (this.check(TT.COMMA)) {
                this.advance();                           // consume ,
                params.push(this.expect(TT.IDENT).value); // next param
            }
        }

        this.expect(TT.RPAREN);           // consume )
        this.expect(TT.EQ);               // consume =
        const body = this.parseExpr();    // parse the rhs expression
        return new FunctionDef(name, params, body);
    }

    // Parses print f
    // or print derive f
    parsePrint() {
        this.expect(TT.PRINT);
        let derived = false;
        // optional derive keyword, print the derivative instead
        if (this.check(TT.DERIVE)) {
            this.advance();
            derived = true;
        }
        const name = this.expect(TT.IDENT).value; // function name to print
        return new PrintStmt(name, derived);
    }

    // parses derive f
    parseDerive() {
        this.expect(TT.DERIVE);
        const name = this.expect(TT.IDENT).value;
        return new DeriveStmt(name);
    }

    // parses eval f at 3
    // or eval derive f at 3
    parseEval() {
        this.expect(TT.EVAL);
        let derived = false;
        // optional derive keyword, eval derivative instead
        if (this.check(TT.DERIVE)) {
            this.advance();
            derived = true;
        }
        const name = this.expect(TT.IDENT).value; // function name
        this.expect(TT.AT);                       // consume at
        const value = parseFloat(this.expect(TT.NUMBER).value); // the x value to plug in
        return new EvalStmt(name, 'x', value, derived);
    }

    // Parses: tangent f at 3
    parseTangent() {
        this.expect(TT.TANGENT);
        const name = this.expect(TT.IDENT).value;
        this.expect(TT.AT);
        const value = parseFloat(this.expect(TT.NUMBER).value);
        return new TangentStmt(name, value);
    }

    // Expressions (Precedence Climbing)
    // Order highest > lowest
    // parseExpr > parseAddSub > parseMulDiv > parsePower > parseUnary > parseAtom

    // entry point for parsing an expression
    parseExpr() {
        return this.parseAddSub();
    }

    // + and - (lowest precedence)
    // Keeps consuming as long as there's a + or - next
    parseAddSub() {
        let left = this.parseMulDiv(); // left side
        while (this.check(TT.PLUS) || this.check(TT.MINUS)) {
            const op = this.advance().value; // consume + or - orperator
            const right = this.parseMulDiv(); // right side
            left = new BinOp(op, left, right); // combine into a tree node
        }
        return left;
    }

    // Returns true if the current token can start an atom, to detect implicit multiplication
    startsAtom() {
        const type = this.peek().type;
        return type === TT.NUMBER || type === TT.IDENT || type === TT.LPAREN;
    }

    // Handles *, /, and implicit multiplication
    parseMulDiv() {
        let left = this.parsePower();
        while (this.check(TT.STAR) || this.check(TT.SLASH) || this.startsAtom()) {
            if (this.check(TT.STAR) || this.check(TT.SLASH)) {
                // explicit * or /
                const op = this.advance().value;
                left = new BinOp(op, left, this.parsePower());
            } else {
                // implicit mult
                left = new BinOp('*', left, this.parsePower());
            }
        }
        return left;
    }

    // Handles ^ exponents
    parsePower() {
        const base = this.parseUnary();
        if (this.check(TT.CARET)) {
            this.advance(); // consume '^'
            const exp = this.parsePower(); // recurse for right-assoc
            return new BinOp('^', base, exp);
        }
        return base;
    }

    // Handles unary minus
    // recurses to support things like --x
    parseUnary() {
        if (this.check(TT.MINUS)) {
            this.advance(); // consume minus
            return new UnaryMinus(this.parseUnary());
        }
        return this.parseAtom();
    }

    // handles smallest units
    // numbers, variables, and parenthesized expressions
    parseAtom() {
        const t = this.peek();

        // A number literal
        if (t.type === TT.NUMBER) {
            this.advance();
            return new Num(parseFloat(t.value));
        }

        // A variable name
        if (t.type === TT.IDENT) {
            this.advance();
            return new Var(t.value);
        }

        // A parenthesized expression
        if (t.type === TT.LPAREN) {
            this.advance();           // consume (
            const expr = this.parseExpr(); // parse the exp
            this.expect(TT.RPAREN);   // consume )
            return expr;
        }

        throw new ParseError('unexpected token in expression', t);
    }
}

// main entry point
// parse a token list into a single statement AST node
export function parse(tokens) {
    const parser = new Parser(tokens);
    const stmt = parser.parseStatement();
    // Make sure no leftover tokens after statement
    if (!parser.check(TT.EOF)) {
        throw new ParseError('unexpected token after statement', parser.peek());
    }
    return stmt;
}
