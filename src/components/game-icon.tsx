import { useState } from "react"
import { cn } from "@/lib/utils"

/** A game icon from public/icons, or a plain tile when there is none. */
export function GameIcon({
  icon,
  size,
  className,
}: {
  icon: string | null
  size: number
  className?: string
}) {
  const [broken, setBroken] = useState<string | null>(null)
  const box = cn(
    "shrink-0 rounded-md border border-black/10 dark:border-white/10",
    className
  )
  if (icon === null || broken === icon) {
    return (
      <span
        aria-hidden
        className={cn(box, "bg-muted")}
        style={{ width: size, height: size }}
      />
    )
  }
  return (
    <img
      src={`${import.meta.env.BASE_URL}icons/${icon}.jpg`}
      width={size}
      height={size}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setBroken(icon)}
      className={box}
    />
  )
}
