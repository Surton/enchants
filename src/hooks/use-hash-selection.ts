import { useCallback, useEffect, useState } from "react"

// The open enchant lives in the address ("…/#20012"), so a link to it can be shared. Opening one
// adds a history entry and switching to another replaces it: the browser's Back closes the card
// (and the drawer on a phone) instead of walking through every enchant looked at.

const MARK = "enchant"

function hashId(): number | null {
  const m = /^#(\d+)$/.exec(window.location.hash)
  return m ? Number(m[1]) : null
}

function pushed(): boolean {
  const state: unknown = window.history.state
  return typeof state === "object" && state !== null && MARK in state
}

export function useHashSelection(isValid: (id: number) => boolean) {
  const read = useCallback(() => {
    const id = hashId()
    return id !== null && isValid(id) ? id : null
  }, [isValid])

  const [selected, setSelected] = useState<number | null>(read)

  useEffect(() => {
    const sync = () => setSelected(read())
    window.addEventListener("popstate", sync)
    window.addEventListener("hashchange", sync)
    return () => {
      window.removeEventListener("popstate", sync)
      window.removeEventListener("hashchange", sync)
    }
  }, [read])

  // An address with a hash that names no enchant (one no longer learned) counts as none open.
  const select = useCallback(
    (id: number) => {
      if (read() === null)
        window.history.pushState({ [MARK]: true }, "", `#${id}`)
      else window.history.replaceState(window.history.state, "", `#${id}`)
      setSelected(id)
    },
    [read]
  )

  const clear = useCallback(() => {
    if (read() === null) return
    if (pushed()) {
      window.history.back()
    } else {
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search
      )
      setSelected(null)
    }
  }, [read])

  return { selected, select, clear }
}
