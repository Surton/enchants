import { useEffect, useState } from "react"
import { CheckIcon, CopyIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { copyText } from "@/lib/clipboard"

/** Copies `text`; a check mark answers for a moment. */
export function CopyButton({
  text,
  label,
  done,
}: {
  text: string
  /** What the button does, for its tooltip and screen readers. */
  label: string
  /** The same once it has copied. */
  done: string
}) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 1500)
    return () => window.clearTimeout(timer)
  }, [copied])

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      className="text-muted-foreground"
      onClick={async (event) => {
        const near = event.currentTarget.parentElement ?? undefined
        if (await copyText(text, near)) setCopied(true)
      }}
      aria-label={copied ? done : label}
      title={copied ? done : label}
    >
      {copied ? <CheckIcon /> : <CopyIcon />}
    </Button>
  )
}
