// evaluator.js
// evaluate an expression AST node to a number given a variable

import { RuntimeError } from './errors.js';

// env is a variable mapped to value (x: 3) or multiple
export function evalExpr(node, env) {
    if (env === undefined) env = {}; // default to empty if no variables given

    // numbers return their value
    if (node.type === 'Num') {
        return node.value;
    }

    // A variable node looks up its value in env
    if (node.type === 'Var') {
        if (env[node.name] === undefined) {
            throw new RuntimeError("undefined variable '" + node.name + "'");
        }
        return env[node.name];
    }

    // evaluate inner expression and negate it
    if (node.type === 'UnaryMinus') {
        return -evalExpr(node.operand, env);
    }

    // evaluate both sides first, then apply the operator
    if (node.type === 'BinOp') {
        const l = evalExpr(node.left, env);   // left side result
        const r = evalExpr(node.right, env);  // right side result

        if (node.op === '+') return l + r;
        if (node.op === '-') return l - r;
        if (node.op === '*') return l * r;
        if (node.op === '/') {
            if (r === 0) throw new RuntimeError('division by zero');
            return l / r;
        }
        if (node.op === '^') return Math.pow(l, r); // exp

        throw new RuntimeError("unknown operator '" + node.op + "'");
    }

    throw new RuntimeError("cannot evaluate node type '" + node.type + "'");
}
