// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createElement, useEffect } from 'react'
import type * as Arborist from 'react-arborist'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ProjectTree } from './tree'

// Keep the published implementation: only reject props that v5 removed, rather
// than letting React silently pass an obsolete integration through at runtime.
vi.mock('react-arborist', async importOriginal => {
  const actual = await importOriginal<typeof Arborist>()

  return {
    ...actual,
    Tree: (props: React.ComponentProps<typeof actual.Tree>) => {
      for (const removed of ['dndManager', 'dndBackend', 'dndRootElement']) {
        if (removed in props) {
          throw new Error(`Unsupported react-arborist v5 prop: ${removed}`)
        }
      }

      return createElement(actual.Tree, props)
    }
  }
})

vi.mock('@/hooks/use-resize-observer', () => ({
  useResizeObserver: (callback: () => void) => useEffect(callback, [callback])
}))

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
    bottom: 400,
    height: 400,
    left: 0,
    right: 600,
    top: 0,
    width: 600,
    x: 0,
    y: 0,
    toJSON: () => ({})
  })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('ProjectTree published arborist integration', () => {
  it('preserves file activation across keyed remounts without legacy HTML5 backends', () => {
    const onPreviewFile = vi.fn()

    const props = {
      collapseNonce: 0,
      cwd: '/project',
      data: [{ id: '/project/readme.md', isDirectory: false, name: 'readme.md' }],
      onActivateFile: vi.fn(),
      onActivateFolder: vi.fn(),
      onLoadChildren: vi.fn(),
      onNodeOpenChange: vi.fn(),
      onPreviewFile,
      openState: {}
    }

    const view = render(<ProjectTree {...props} />)

    fireEvent.doubleClick(screen.getByText('readme.md'))
    expect(onPreviewFile).toHaveBeenCalledWith('/project/readme.md')
    onPreviewFile.mockClear()

    view.rerender(<ProjectTree {...props} collapseNonce={1} />)
    fireEvent.doubleClick(screen.getByText('readme.md'))
    expect(onPreviewFile).toHaveBeenCalledWith('/project/readme.md')
  })
})
