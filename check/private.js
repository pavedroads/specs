// A run record is kept for years, and nothing can be taken out of it later. So whoever writes one looks at the words first.

/** @type {[RegExp, string][]} */
const forms = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'a private key'],
  [/\b(gh[pousr]_|github_pat_|glpat-|[sr]k_(?:live|test)_|whsec_|npm_|xox[abprs]-|AKIA|AIza)[A-Za-z0-9_-]{8,}/, 'a key'],
  [/\beyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]*/, 'a pass'],
  [/\bBearer\s+[\w.~+/-]{12,}/i, 'a pass'],
  [/\b(password|passwd|pwd|secret|token|api[-_ ]?key)\s*[:=]\s*\S{4,}/i, 'a password'],
  // "the password is slow" says nothing. A word with a digit in it does.
  [/\b(password|passwd|pwd|secret|token|api[-_ ]?key)(\s+is)?\s+(?=\S*\d)(?=\S*[a-z])\S{6,}/i, 'a password'],
  [/[\w.+-]+@[\w-]+(\.[\w-]+)+/, 'the address of a person'],
  [/\b[A-Z]{2}\d{2} ?[A-Z0-9]{4}( ?[A-Z0-9]{4}){2,6}( ?[A-Z0-9]{1,3})?\b/i, 'an account at a bank'],
  [/\b\d{2}-\d{2}-\d{2}[ ,/]+\d{8}\b/, 'an account at a bank']
]

/** The last digit of a card number follows from the others, so a long number of another kind seldom passes. @param {string} digits */
const isCard = digits => {
  const sum = [...digits].reverse().reduce((all, digit, i) => all + (i % 2 ? [0, 2, 4, 6, 8, 1, 3, 5, 7, 9][Number(digit)] : Number(digit)), 0)
  return sum % 10 === 0
}

/**
 * The number of a trace, a call, a commit or a digest: 16, 32, 40 or 64 hex digits, made by chance. One of eighteen begins with two letters and two digits, as an account does.
 * An account in Belgium has 16 signs and can look the same. Its two check digits follow from all the others, so those numbers stay found.
 * @param {string} word
 */
const isNumberOfAThing = word => [16, 32, 40, 64].includes(word.length) && !(/^BE\d{14}$/i.test(word) && BigInt(`${word.slice(4)}1114${word.slice(2, 4)}`) % 97n === 1n)

/** What stands in a text that must not be kept: "a card number", or nothing. The text itself is never repeated. @param {string} text @returns {string | undefined} */
export function privateIn(text) {
  for (const [run] of text.matchAll(/\d(?:[\s./\u2010-\u2015-]?\d){12,18}/g)) if (isCard(run.replace(/\D/g, ''))) return 'a card number'
  const others = text.replace(/\b[0-9a-f]{16,64}\b/gi, word => isNumberOfAThing(word) ? '#' : word)
  return forms.find(([form, what]) => form.test(what === 'an account at a bank' ? others : text))?.[1]
}

/** The sentence for whoever wrote it. @param {string} text @returns {string | undefined} */
export const tooMuchIn = text => {
  const what = privateIn(text)
  return what && `This looks like ${what}, and a run record is kept for years. Nothing was written. Name the incident instead, such as INC-209.`
}
