// The example company, and one way to change a file in it.
import { readCompany } from '../check/files.js'

export const company = readCompany(new URL('../company', import.meta.url).pathname)
/** A day of the story: two days after refunds went back at night. */
export const today = '2027-03-10'

/** The company after one change of one file. The words have to stand there exactly once more than nought, or the test tries nothing. */
export function withChange(files, file, from, to) {
  if (!files[file]?.includes(from)) throw new Error(`${file} does not hold ${JSON.stringify(from)}`)
  return { ...files, [file]: files[file].replace(from, () => to) }
}
/** Answers as people read them: "line 7: ..." */
export const linesOf = remarks => remarks.map(({ line, message }) => `line ${line}: ${message}`)
