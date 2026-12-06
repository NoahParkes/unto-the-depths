/**
 * Lets promise callbacks that are ready to run finish, including chains of several steps, by
 * yielding to the microtask queue repeatedly. Tests call this after moving fake time forward so
 * that saves started by a timer can complete.
 */
export async function settle(): Promise<void> {
  for (let turn = 0; turn < 50; turn++) await Promise.resolve()
}
