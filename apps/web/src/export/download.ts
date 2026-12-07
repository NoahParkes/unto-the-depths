/**
 * Saves data as a file by clicking a temporary download link, which works in every browser without
 * a server. The link's address is released a little later, once the browser has taken the data.
 *
 * @param fileName The name to save the file under.
 * @param data The file's contents.
 * @param mime The kind of file.
 */
export function downloadFile(fileName: string, data: Uint8Array | string, mime: string): void {
  const part = typeof data === 'string' ? data : new Uint8Array(data)
  const url = URL.createObjectURL(new Blob([part], { type: mime }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.hidden = true
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
