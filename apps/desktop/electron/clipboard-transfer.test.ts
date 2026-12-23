import assert from 'node:assert/strict'

import { test } from 'vitest'

import { readClipboardPng, writeClipboardPng, writeClipboardText } from './clipboard-transfer'

test('image read rejects invalid PNG payloads and propagates platform failures', async () => {
  await assert.rejects(
    readClipboardPng({ read: async () => [{ types: ['image/png'], getType: async () => 'invalid' }] }),
    /Invalid PNG clipboard payload/
  )
  await assert.rejects(
    readClipboardPng({
      read: async () => {
        throw new Error('clipboard denied')
      }
    }),
    /clipboard denied/
  )
})

const png = Buffer.from('test PNG payload')

test('async image read selects PNG and returns its bytes without touching other types', async () => {
  const image = { types: ['image/png'], getType: async () => new Blob([png]) }

  const clipboard = {
    read: async () => [
      {
        types: ['text/plain'],
        getType: async () => {
          throw new Error('unexpected text read')
        }
      },
      image
    ]
  }

  assert.deepEqual(await readClipboardPng(clipboard), png)
  assert.equal(await readClipboardPng({ read: async () => [] }), null)
})

test('async image write uses a PNG ClipboardItem and awaits the platform write', async () => {
  let release!: () => void
  let written: Record<string, Blob> | undefined
  let completed = false

  class Item {
    constructor(data: Record<string, Blob>) {
      written = data
    }
  }

  const clipboard = {
    write: async () =>
      new Promise<void>(resolve => {
        release = resolve
      })
  }

  const result = writeClipboardPng(clipboard, Item, png).then(() => {
    completed = true
  })

  await Promise.resolve()
  assert.equal(completed, false)
  assert.equal(written?.['image/png']?.type, 'image/png')
  assert.deepEqual(Buffer.from(await written!['image/png']!.arrayBuffer()), png)
  release()
  await result
  assert.equal(completed, true)
})

test('clipboard text IPC resolves true only after the write and propagates failure', async () => {
  let release!: () => void
  let completed = false

  const result = writeClipboardText(
    {
      writeText: async text => {
        assert.equal(text, 'private draft')
        await new Promise<void>(resolve => {
          release = resolve
        })
      }
    },
    'private draft'
  ).then(value => {
    completed = value
  })

  await Promise.resolve()
  assert.equal(completed, false)
  release()
  await result
  assert.equal(completed, true)
  await assert.rejects(
    writeClipboardText(
      {
        writeText: async () => {
          throw new Error('denied')
        }
      },
      'private draft'
    ),
    /denied/
  )
})
