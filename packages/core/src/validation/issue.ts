/**
 * How serious an issue is. Errors make a document unusable; warnings are worth fixing but not fatal.
 */
export type Severity = 'error' | 'warning'

/**
 * Every issue code the validator can report, with its severity. This is the single source of truth
 * for {@link IssueCode}. Codes are stable identifiers, so tests and the user interface can rely on them.
 */
export const ISSUE_SEVERITY = {
  'json-invalid': 'error',
  'document-not-object': 'error',
  'version-invalid': 'error',
  'version-too-new': 'error',
  'version-unsupported': 'error',
  'bundle-invalid': 'error',
  'bundle-too-large': 'error',
  'bundle-format-unsupported': 'error',
  'bundle-manifest-invalid': 'error',
  'bundle-entry-invalid': 'error',
  'bundle-entry-ignored': 'warning',
  'schema-invalid': 'error',
  'room-order-duplicate': 'error',
  'room-order-unknown-room': 'error',
  'room-missing-from-order': 'error',
  'table-key-mismatch': 'error',
  'duplicate-id': 'error',
  'passage-unknown-room': 'error',
  'passage-not-aligned': 'error',
  'passage-blocked': 'error',
  'passage-duplicate': 'error',
  'room-overlap': 'error',
  'room-unreachable': 'warning',
} as const satisfies Record<string, Severity>

/**
 * A stable identifier for one kind of validation issue.
 */
export type IssueCode = keyof typeof ISSUE_SEVERITY

/**
 * A location within a document, as a list of property names and array indexes.
 */
export type IssuePath = readonly (string | number)[]

/**
 * One problem found while validating a document.
 *
 * @argument code The stable identifier of the kind of problem.
 * @argument severity How serious the problem is, taken from the code.
 * @argument message A human-readable explanation of the problem.
 * @argument path Where in the document the problem was found.
 */
export interface ValidationIssue {
  readonly code: IssueCode
  readonly severity: Severity
  readonly message: string
  readonly path: IssuePath
}

/**
 * Creates a validation issue, taking its severity from the code.
 *
 * @param code The kind of problem.
 * @param message A human-readable explanation of the problem.
 * @param path Where in the document the problem was found.
 * @returns The issue.
 */
export function createIssue(code: IssueCode, message: string, path: IssuePath): ValidationIssue {
  return { code, severity: ISSUE_SEVERITY[code], message, path }
}
