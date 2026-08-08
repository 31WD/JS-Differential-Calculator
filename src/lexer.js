// lexer.js — Turn input text into tokens

// dictionary of legal inputs
export const TT = {
    // Keywords
    FUNCTION: 'FUNCTION',
    PRINT: 'PRINT',
    DERIVE: 'DERIVE',
    EVAL: 'EVAL',
    AT: 'AT',
    TANGENT: 'TANGENT',

    // Literals & identifiers
    NUMBER: 'NUMBER',
    IDENT: 'IDENT',

    // Operators
    PLUS: 'PLUS',
    MINUS: 'MINUS',
    STAR: 'STAR',
    SLASH: 'SLASH',
    CARET: 'CARET',
    EQ: 'EQ',

    // Punctuation
    LPAREN: 'LPAREN',
    RPAREN: 'RPAREN',
    COMMA: 'COMMA',

    EOF: 'EOF',
};

const KEYWORDS = {
    'function': TT.FUNCTION,
    'print': TT.PRINT,
    'derive': TT.DERIVE,
    'eval': TT.EVAL,
    'at': TT.AT,
    'tangent': TT.TANGENT,
};

// Token class to standardize behavior
export class Token {
    constructor(type, value, col) {
        this.type = type;
        this.value = value;
        this.col = col;
    }

    toString() {
        return this.type + '(' + this.value + ')';
    }
}

// Lexer error
export class LexError extends Error {
    constructor(msg, col) {
        super('Lex error at col ' + col + ': ' + msg);
    }
}

// Turn a line of code into tokens
export function tokenize(source) {
    const tokens = [];
    let i = 0;

    while (i < source.length) {
        const start = i;
        const ch = source[i];

        // Skip whitespace
        if (ch === ' ' || ch === '\t' || ch === '\r') {
            i++;
            continue;
        }

        // Number
        if (ch >= '0' && ch <= '9') {
            let num = '';
            while (i < source.length && (source[i] >= '0' && source[i] <= '9' || source[i] === '.')) {
                num += source[i];
                i++;
            }
            tokens.push(new Token(TT.NUMBER, num, start));
            continue;
        }

        // Identifier or keyword
        if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_') {
            let word = '';
            while (i < source.length && (
                (source[i] >= 'a' && source[i] <= 'z') ||
                (source[i] >= 'A' && source[i] <= 'Z') ||
                (source[i] >= '0' && source[i] <= '9') ||
                source[i] === '_'
            )) {
                word += source[i];
                i++;
            }
            const type = KEYWORDS[word] !== undefined ? KEYWORDS[word] : TT.IDENT;
            tokens.push(new Token(type, word, start));
            continue;
        }

        // Single character tokens
        if (ch === '+') { tokens.push(new Token(TT.PLUS, ch, start)); i++; continue; }
        if (ch === '-') { tokens.push(new Token(TT.MINUS, ch, start)); i++; continue; }
        if (ch === '*') { tokens.push(new Token(TT.STAR, ch, start)); i++; continue; }
        if (ch === '/') { tokens.push(new Token(TT.SLASH, ch, start)); i++; continue; }
        if (ch === '^') { tokens.push(new Token(TT.CARET, ch, start)); i++; continue; }
        if (ch === '=') { tokens.push(new Token(TT.EQ, ch, start)); i++; continue; }
        if (ch === '(') { tokens.push(new Token(TT.LPAREN, ch, start)); i++; continue; }
        if (ch === ')') { tokens.push(new Token(TT.RPAREN, ch, start)); i++; continue; }
        if (ch === ',') { tokens.push(new Token(TT.COMMA, ch, start)); i++; continue; }

        throw new LexError("unexpected character '" + ch + "'", start);
    }

    tokens.push(new Token(TT.EOF, '', i));
    return tokens;
}
