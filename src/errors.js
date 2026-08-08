// errors.js
// Build and format custom errors

export class RuntimeError extends Error {
    constructor(msg) {
        super('Runtime error: ' + msg);
        this.name = 'RuntimeError';
    }
}
