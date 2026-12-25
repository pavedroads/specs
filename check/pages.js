// The page for people that explains a kind of file. The public site shows the folder contracts/ under /schemas/.
import { kinds, pageOf } from '../words.js'

/** @type {Record<string, string>} */
const lists = {
  accounts: 'org-lists', 'strong-accounts': 'org-lists', guests: 'org-lists', rota: 'org-lists', repositories: 'org-lists',
  'build-versions': 'guardrails-lists', blocked: 'guardrails-lists', versions: 'golden-paths-lists', 'stand-in': 'app-file'
}
/** @param {string | undefined} kind */
export const contractOf = kind => {
  const contract = kind && (/** @type {Record<string, string>} */ (kinds)[kind] ?? lists[kind])
  return contract && pageOf.contract(contract)
}
