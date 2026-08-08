// differentiator.js
// Takes an expression AST and returns a new AST representing the deriv
import { Num, BinOp, UnaryMinus } from './ast.js';
import { RuntimeError } from './errors.js';

function makeNum(value) {
    return new Num(value);
}

export function differentiate(node, varName) {

    // constants have a deriv of 0
    if (node.type === 'Num') {
        return makeNum(0);
    }

    // If the variable matches the one were differentiating, derivative is 1
    // otherwise it's treated as a constant, so derivative is 0
    if (node.type === 'Var') {
        if (node.name === varName) {
            return makeNum(1);
        } else {
            return makeNum(0);
        }
    }

    // negative sign is unchanged, diff its children
    if (node.type === 'UnaryMinus') {
        return new UnaryMinus(differentiate(node.operand, varName));
    }

    if (node.type === 'BinOp') {
        const op = node.op;
        const left = node.left;
        const right = node.right;

        // compute the derivatives of both sides
        const dl = differentiate(left, varName);  // derivative of left side
        const dr = differentiate(right, varName); // derivative of right side

        // Sum/difference rule
        if (op === '+') return new BinOp('+', dl, dr);
        if (op === '-') return new BinOp('-', dl, dr);

        // Product rule
        if (op === '*') {
            return new BinOp('+',
                new BinOp('*', dl, right),  // u'v
                new BinOp('*', left, dr)    // uv'
            );
        }

        // Quotient rule
        if (op === '/') {
            return new BinOp('/',
                new BinOp('-',
                    new BinOp('*', dl, right),  // u'v
                    new BinOp('*', left, dr)    // uv'
                ),
                new BinOp('^', right, makeNum(2)) // v^2
            );
        }

        // Power rule
        // only works when the exponent is a plain number
        if (op === '^') {
            if (right.type !== 'Num') {
                throw new RuntimeError('only constant exponents are supported in differentiation');
            }
            const exp = right.value;
            return new BinOp('*',
                new BinOp('*', makeNum(exp), new BinOp('^', left, makeNum(exp - 1))), dl
            );
        }

        throw new RuntimeError("unknown operator '" + op + "'");
    }

    throw new RuntimeError("cannot differentiate node type '" + node.type + "'");
}
