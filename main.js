// main.js — Notebook controller

import { tokenize } from './src/lexer.js';
import { parse } from './src/parser.js';
import { define, lookup } from './src/runtime.js';
import { evalExpr } from './src/evaluator.js';
import { differentiate } from './src/differentiator.js';
import { simplify } from './src/simplifier.js';
import { formatExpr } from './src/formatter.js';

let cellCount = 0;

const notebook = document.getElementById('notebook');
const addCellBtn = document.getElementById('add-cell-btn');

// ── Cell factory ────────────────────────────────────
function createCell() {
    //start with one cell
    cellCount++;
    const id = cellCount;

    const cell = document.createElement('div');
    cell.className = 'cell';
    cell.dataset.id = id;

    cell.innerHTML = `
    <div class="cell-header">
        <span class="cell-num">In [${id}]:</span>
        <button class="cell-run-btn">&#9654;</button>
        <button class="cell-delete-btn">&times;</button>
    </div>
    <textarea class="cell-input" rows="2" placeholder="Type code here..."></textarea>
    <div class="cell-output"></div>
    `;

    const input = cell.querySelector('.cell-input');
    const output = cell.querySelector('.cell-output');
    const runBtn = cell.querySelector('.cell-run-btn');
    const delBtn = cell.querySelector('.cell-delete-btn');

    // auto resize text area
    input.addEventListener('input', () => {
        input.style.height = 'auto';
        input.style.height = input.scrollHeight + 'px';
    });

    // run cell when play button clicked
    runBtn.addEventListener('click', () => runCell(input, output));

    // delete cell when delete button clicked
    delBtn.addEventListener('click', () => {
        cell.remove();
        if (notebook.children.length === 0) {
            notebook.appendChild(createCell());
        }
    });

    return cell;
}

// RUN CELL
// Handles workflow when a cell is run
function runCell(input, output) {
    const src = input.value.trim();
    output.className = 'cell-output';
    if (!src) { output.textContent = ''; return; }

    try {
        // split the individual lines of code and throw away any with length 0
        const rawLines = src.split('\n');
        const lines = [];
        for (let i = 0; i < rawLines.length; i++) {
            const trimmed = rawLines[i].trim();
            if (trimmed.length > 0) lines.push(trimmed);
        }

        // run each line through execute function, filter non-response lines from the output
        const allResults = [];
        for (let i = 0; i < lines.length; i++) {
            const result = execute(lines[i]);
            if (result !== null) allResults.push(result);
        }
        const results = allResults;

        // if we get here we succeeded, format and output the results
        output.classList.add('success');
        output.textContent = results.join('\n');
    } catch (err) {
        output.classList.add('error');
        output.textContent = err.message;
    }
}

// EXECUTE CODE
// depeding on statement type, do different operations to execute the code
function execute(line) {

    // tokenize function from the lexer 
    const ast = parse(tokenize(line));

    // switch based on type of token
    switch (ast.type) {

        // send to runtime DEFINE to store function
        case 'FunctionDef': {
            define(ast.name, ast);
            return null;
        }

        // print out a function or its nested derivation
        case 'PrintStmt': {
            // get function from runtime
            const fn = lookup(ast.name);
            const varName = fn.params[0];

            // if there is a nested derivation
            if (ast.derived) {
                //differentiate and simplify
                const derived = simplify(differentiate(fn.body, varName));
                return fn.name + "'(" + varName + ') = ' + formatExpr(derived);
            }
            return fn.name + '(' + varName + ') = ' + formatExpr(fn.body);
        }

        //Should not be run directly!
        //derive and store the function on top of the old definition, no output
        case 'DeriveStmt': {
            const fn = lookup(ast.name);
            const varName = fn.params[0];
            simplify(differentiate(fn.body, varName)); // validate only
            return null;
        }

        // evaluate a function at an input value and print answer
        // evaluate derivation if there is one nested
        case 'EvalStmt': {
            //get function from runtime
            const fn = lookup(ast.expr);
            const varName = fn.params[0];

            //derive first if there is a nested derivation
            let body;
            if (ast.derived) {
                body = differentiate(fn.body, varName);
            } else {
                body = fn.body;
            }

            // call evaluator on the expression and output
            const result = evalExpr(body, { [varName]: ast.value });
            let label;
            if (ast.derived) {
                label = fn.name + "'";
            } else {
                label = fn.name;
            }
            return label + '(' + ast.value + ') = ' + result;
        }

        // Output tangent of a function at an input val
        case 'TangentStmt': {
            // y = f'(a)(x - a) + f(a)
            const fn = lookup(ast.name);
            const varName = fn.params[0];
            const a = ast.value;

            //Get slope by evaluating derivative function
            const slope = evalExpr(differentiate(fn.body, varName), { [varName]: a });

            //Get yIntercept of tangent linefrom point slope form
            const yIntercept = evalExpr(fn.body, { [varName]: a }) - slope * a;

            //Get the sign of the yIntercept
            let sign;
            if (yIntercept >= 0) {
                sign = '+';
            } else {
                sign = '-';
            }
            return 'y = ' + slope + 'x ' + sign + ' ' + Math.abs(yIntercept);
        }

        //If none, unrecognized symbol, throw error
        default:
            throw new Error(`unknown statement type '${ast.type}'`);
    }
}

// Init, add listener to add cell button
addCellBtn.addEventListener('click', () => {
    const cell = createCell();
    notebook.appendChild(cell);
    cell.querySelector('.cell-input').focus();
});

// Start with one cell
notebook.appendChild(createCell());
