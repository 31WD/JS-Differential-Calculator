// runtime.js
// Store user-defined functions

import { RuntimeError } from './errors.js';

const functions = {};

export function define(name, funcDefNode) {
    functions[name] = funcDefNode;
}

export function lookup(name) {
    if (functions[name] === undefined) {
        throw new RuntimeError("undefined function '" + name + "'");
    }
    return functions[name];
}

export function clear() {
    for (const key in functions) {
        delete functions[key];
    }
}
