/** @extends {Map<string, string>} */
export class Registry extends Map {}

/**
 * @param {string} name
 * @returns {string}
 */
export const greet = (name) => RegExp.escape(name);

/**
 * @typedef {object} Options
 * @property {string} name
 */

/** @type {Options} */
export const options = { name: "x" };

/** @returns {Generator<string>} */
export function* names() {
  yield "x";
}
