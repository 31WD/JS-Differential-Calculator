// simplifier.js
// Simplify an expression AST by applying algebra rules
// My best attempt, does not handle everythign

import { Num, BinOp, UnaryMinus } from './ast.js';
import { formatExpr } from './formatter.js';

function makeNum(value) {
    return new Num(value);
}

function isNum(node, val) {
    return node.type === 'Num' && node.value === val;
}

// Apply simplification rules to a single node with simplified children
function simplifyNode(node) {
    if (node.type === 'Num' || node.type === 'Var') {
        return node;
    }

    // -n = negative literal
    if (node.type === 'UnaryMinus') {
        const o = node.operand;
        if (o.type === 'Num') return makeNum(-o.value);
        return node;
    }

    // binary operators
    if (node.type === 'BinOp') {
        const op = node.op;
        const left = node.left;
        const right = node.right;

        // if both sides are numbers, just compute the result
        if (left.type === 'Num' && right.type === 'Num') {
            let result;
            if (op === '+') result = left.value + right.value;
            if (op === '-') result = left.value - right.value;
            if (op === '*') result = left.value * right.value;
            if (op === '/') {
                if (right.value === 0) return node;
                result = left.value / right.value;
            }
            if (op === '^') result = Math.pow(left.value, right.value);

            if (result !== undefined && Number.isFinite(result)) {
                return makeNum(result);
            }
            return node;
        }

        // addition identity (remove zeros)
        if (op === '+') {
            if (isNum(left, 0)) return right;
            if (isNum(right, 0)) return left;
        }

        // subtration identity (remove zeros)
        if (op === '-') {
            if (isNum(right, 0)) return left;
            if (isNum(left, 0)) return simplifyNode(new UnaryMinus(right));
        }

        // multiplication identity (remove zeros and ones)
        if (op === '*') {
            if (isNum(left, 0) || isNum(right, 0)) return makeNum(0);
            if (isNum(left, 1)) return right;
            if (isNum(right, 1)) return left;
        }

        // exponenty identity (remove zeros and ones)
        if (op === '^') {
            if (isNum(right, 0)) return makeNum(1);
            if (isNum(right, 1)) return left;
            if (isNum(left, 0)) return makeNum(0);
        }

        return node;
    }

    return node;
}

// recursively simplify children first, then the node itself (bottom-up)
function pass(node) {
    if (node.type === 'Num' || node.type === 'Var') {
        return node;
    }
    if (node.type === 'UnaryMinus') {
        return simplifyNode(new UnaryMinus(pass(node.operand)));
    }
    if (node.type === 'BinOp') {
        return simplifyNode(new BinOp(node.op, pass(node.left), pass(node.right)));
    }
    return node;
}

// run passes until the formatted string stops changing
export function simplify(node) {
    let current = node;
    for (let i = 0; i < 10; i++) {
        const next = pass(current);
        if (formatExpr(next) === formatExpr(current)) {
            return next;
        }
        current = next;
    }
    return current;
}
