import type { IssuePath, ValidationIssue } from '../validation/issue'

/**
 * Extracts the codes from a list of issues, for concise assertions.
 *
 * @param issues The issues to read.
 * @returns The code of each issue, in order.
 */
export function codesOf(issues: readonly ValidationIssue[]): string[] {
  return issues.map((issue) => issue.code)
}

/**
 * Extracts the paths from a list of issues, for concise assertions.
 *
 * @param issues The issues to read.
 * @returns The path of each issue, in order.
 */
export function pathsOf(issues: readonly ValidationIssue[]): IssuePath[] {
  return issues.map((issue) => issue.path)
}
