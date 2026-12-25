// What stands in a file, and only that.

/** @param {any} value @returns {value is Record<string, any>} */
export const isMap = value => typeof value === 'object' && value !== null && !Array.isArray(value)
/** @param {any} value @returns {Record<string, any>} */
export const mapOf = value => (isMap(value) ? value : {})
/** Did somebody write this key? Never ask with `in`: every map has a `constructor`, although nobody wrote one. @param {any} map @param {string} key */
export const has = (map, key) => isMap(map) && Object.hasOwn(map, key)
/** What somebody wrote under a key. @param {any} map @param {string} key */
export const under = (map, key) => (has(map, key) ? map[key] : undefined)
/** @param {any} value @returns {string[]} */
export const listOf = value => (Array.isArray(value) ? value.filter(item => typeof item === 'string') : [])
