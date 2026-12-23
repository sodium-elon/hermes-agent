// Keep Electron's asynchronous clipboard boundary testable without reading or
// changing the real operating-system clipboard during regression tests.
interface PngItem {
  readonly types: string[]
  getType(type: 'image/png'): Promise<unknown>
}

export async function readClipboardPng(clipboard: { read(): Promise<PngItem[]> }): Promise<Buffer | null> {
  const items = await clipboard.read()
  const item = items.find(item => item.types.includes('image/png'))

  if (!item) {
    return null
  }

  const payload = await item.getType('image/png')

  if (!(payload instanceof Blob)) {
    throw new TypeError('Invalid PNG clipboard payload')
  }

  return Buffer.from(await payload.arrayBuffer())
}

export async function writeClipboardPng<Item>(
  clipboard: { write(items: Item[]): Promise<void> },
  ItemClass: new (data: Record<string, Blob>) => Item,
  png: Uint8Array
): Promise<void> {
  await clipboard.write([new ItemClass({ 'image/png': new Blob([Uint8Array.from(png)], { type: 'image/png' }) })])
}

export async function writeClipboardText(
  clipboard: { writeText(text: string): Promise<void> },
  text: string
): Promise<true> {
  await clipboard.writeText(text)

  return true
}
