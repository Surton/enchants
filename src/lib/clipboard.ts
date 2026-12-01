/** Puts text on the clipboard; true when it got there. Pages not on https (the site opened on a
 *  phone through `vite --host`) have no Clipboard API: there a hidden textarea is selected and
 *  copied the old way. `near` keeps it inside an open dialog, whose focus trap would steal the
 *  selection from an element outside it. */
export async function copyText(
  text: string,
  near: HTMLElement = document.body
): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const area = document.createElement("textarea")
    area.value = text
    area.setAttribute("readonly", "")
    area.style.position = "fixed"
    area.style.opacity = "0"
    near.append(area)
    area.select()
    try {
      return document.execCommand("copy")
    } catch {
      return false
    } finally {
      area.remove()
    }
  }
}
