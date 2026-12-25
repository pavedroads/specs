// A run record is kept for years, and nothing can be taken out of it later. So whoever writes one looks at the words first.

/** @type {[RegExp, string][]} */
const forms = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'a private key'],
  [/\b(gh[pousr]_|github_pat_|glpat-|sk_live_|sk_test_|xox[abprs]-|AKIA)[A-Za-z0-9_-]{8,}/, 'a key'],
  [/\beyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]*/, 'a pass'],
  [/\b(password|passwd|pwd|secret|token|api[-_ ]?key)\s*[:=]\s*\S{4,}/i, 'a password'],
  [/[\w.+-]+@[\w-]+(\.[\w-]+)+/, 'the address of a person'],
  [/\b[A-Z]{2}\d{2}[ ]?[A-Z0-9]{4}([ ]?[A-Z0-9]{4}){2,6}\b/, 'an account at a bank'],
  [/\b\d{2}-\d{2}-\d{2}[ ,/]+\d{8}\b/, 'an account at a bank']
]

/** The last digit of a card number follows from the others, so a long number of another kind seldom passes. @param {string} digits */
const isCard = digits => {
  const sum = [...digits].reverse().reduce((all, digit, i) => all + (i % 2 ? [0, 2, 4, 6, 8, 1, 3, 5, 7, 9][Number(digit)] : Number(digit)), 0)
  return sum % 10 === 0
}

/** What stands in a text that must not be kept: "a card number", or nothing. The text itself is never repeated. @param {string} text @returns {string | undefined} */
export function privateIn(text) {
  for (const [run] of text.matchAll(/\d(?:[ -]?\d){12,18}/g)) if (isCard(run.replace(/\D/g, ''))) return 'a card number'
  return forms.find(([form]) => form.test(text))?.[1]
}

/** The sentence for whoever wrote it. @param {string} text @returns {string | undefined} */
export const tooMuchIn = text => {
  const what = privateIn(text)
  return what && `This looks like ${what}, and a run record is kept for years. Nothing was written. Name the incident instead, such as INC-209.`
}
