// ast.js
// Define the different AST node types for creating a parse tree

// Expression nodes
export class Num {
    constructor(value) {
        this.type = 'Num';
        this.value = value;
    }
}

export class Var {
    constructor(name) {
        this.type = 'Var';
        this.name = name;
    }
}

export class BinOp {
    constructor(op, left, right) {
        this.type = 'BinOp';
        this.op = op;
        this.left = left;
        this.right = right;
    }
}

export class UnaryMinus {
    constructor(operand) {
        this.type = 'UnaryMinus';
        this.operand = operand;
    }
}

// Statement nodes
export class FunctionDef {
    constructor(name, params, body) {
        this.type = 'FunctionDef';
        this.name = name;
        this.params = params;
        this.body = body;
    }
}

export class PrintStmt {
    constructor(name, derived = false) {
        this.type = 'PrintStmt';
        this.name = name;
        this.derived = derived;
    }
}

export class DeriveStmt {
    constructor(name) {
        this.type = 'DeriveStmt';
        this.name = name;
    }
}

export class EvalStmt {
    constructor(expr, varName, value, derived) {
        this.type = 'EvalStmt';
        this.expr = expr;
        this.varName = varName;
        this.value = value;
        this.derived = derived;
    }
}

export class TangentStmt {
    constructor(name, value) {
        this.type = 'TangentStmt';
        this.name = name;
        this.value = value;
    }
}
