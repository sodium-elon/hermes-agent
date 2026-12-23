import { expect, test } from 'vitest'

import { subscribeComposerText } from './composer-subscription'

test('composer text subscription ignores unrelated client events and disposes cleanly', () => {
  let text = 'draft'
  const listeners = new Set<() => void>()
  const changes: string[] = []

  const aui = {
    composer: () => ({ getState: () => ({ text }) }),
    subscribe: (listener: () => void) => {
      listeners.add(listener)

      return () => {
        listeners.delete(listener)
      }
    }
  }

  const unsubscribe = subscribeComposerText(aui, value => changes.push(value))

  const notify = () => {
    for (const listener of listeners) {
      listener()
    }
  }

  notify() // A message/status update must not reset the draft persistence debounce.
  text = 'external draft'
  notify()
  notify()
  unsubscribe()
  text = 'after disposal'
  notify()

  expect(changes).toEqual(['external draft'])
})
