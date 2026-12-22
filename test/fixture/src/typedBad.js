/** @param {string} name */
const load = (name) => Promise.resolve(name);

load(`x${Math.random()}`);
