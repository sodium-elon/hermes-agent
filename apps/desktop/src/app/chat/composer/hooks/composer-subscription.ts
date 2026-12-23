interface ComposerTextClient {
  composer(): { getState(): { readonly text: string } }
  subscribe(listener: () => void): () => void
}

/** Subscribe through assistant-ui's public client API without React renders. */
export function subscribeComposerText(aui: ComposerTextClient, listener: (text: string) => void): () => void {
  let previous = aui.composer().getState().text

  return aui.subscribe(() => {
    const text = aui.composer().getState().text

    if (text !== previous) {
      previous = text
      listener(text)
    }
  })
}
