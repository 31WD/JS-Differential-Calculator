// formatter.js
// turn an expression AST back into a readbale string

import { RuntimeError } from './errors.js';

// operator precedence
const PREC = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3 };

function fmt(node) {
    if (node.type === 'Num') {
        return String(node.value);
    }

    if (node.type === 'Var') {
        return node.name;
    }

    if (node.type === 'UnaryMinus') {
        const inner = fmt(node.operand);
        // parenthesise if operand is a BinOp to avoid ambiguity
        if (node.operand.type === 'BinOp') {
            return '-(' + inner + ')';
        }
        return '-' + inner;
    }

    if (node.type === 'BinOp') {
        const op = node.op;
        const prec = PREC[op];

        let left = fmt(node.left);
        let right = fmt(node.right);

        // parenthesise left child if its precedence is lower
        if (node.left.type === 'BinOp' && PREC[node.left.op] < prec) {
            left = '(' + left + ')';
        }

        // Parenthesise right child if lower or equal
        if (node.right.type === 'BinOp') {
            const rPrec = PREC[node.right.op];
            if (rPrec < prec || (rPrec === prec && op !== '^')) {
                right = '(' + right + ')';
            }
        }

        // use implicit multiplication style
        if (op === '*') {
            const leftIsNum = node.left.type === 'Num';
            const rightIsVar = node.right.type === 'Var';
            if (leftIsNum && rightIsVar) {
                return left + right;
            }
        }

        return left + ' ' + op + ' ' + right;
    }

    throw new RuntimeError("cannot format node type '" + node.type + "'");
}

export function formatExpr(node) {
    return fmt(node);
}
