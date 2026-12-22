/** @extends {Map<string, string>} */
export class Registry extends Map {}

/**
 * @param {string} name
 * @returns {string}
 */
export const greet = (name) => RegExp.escape(name);
