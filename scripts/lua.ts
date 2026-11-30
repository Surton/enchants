// Reader for WoW SavedVariables files: the Lua the game writes on logout and /reload.
// Only that subset is read: `Name = value` statements whose values are strings, numbers,
// booleans, nil and tables. Expressions, functions and long strings are not supported.

export type LuaValue = string | number | boolean | null | LuaTable

/** A Lua table: keys as strings (number keys too: 13644 → "13644"), list items from "1". */
export interface LuaTable {
  [key: string]: LuaValue
}

const TAB = 9
const LF = 10
const CR = 13
const SPACE = 32
const QUOTE = 34
const APOSTROPHE = 39
const PLUS = 43
const COMMA = 44
const MINUS = 45
const DOT = 46
const SEMICOLON = 59
const EQUALS = 61
const LBRACKET = 91
const BACKSLASH = 92
const RBRACKET = 93
const LBRACE = 123
const RBRACE = 125

const decoder = new TextDecoder("utf-8")

const isDigit = (c: number | undefined) => c !== undefined && c >= 48 && c <= 57
const isHex = (c: number | undefined) =>
  c !== undefined &&
  (isDigit(c) || (c >= 65 && c <= 70) || (c >= 97 && c <= 102))
const isIdentStart = (c: number | undefined) =>
  c !== undefined && ((c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 95)
const isIdent = (c: number | undefined) => isIdentStart(c) || isDigit(c)

const ESCAPES: Record<number, number> = {
  110: LF, // \n
  116: TAB, // \t
  114: CR, // \r
  97: 7, // \a
  98: 8, // \b
  102: 12, // \f
  118: 11, // \v
  [BACKSLASH]: BACKSLASH,
  [QUOTE]: QUOTE,
  [APOSTROPHE]: APOSTROPHE,
  [LF]: LF,
}

/** The globals a SavedVariables file assigns, by name. Strings are decoded as UTF-8. */
export function parseSavedVariables(
  input: Uint8Array | string
): Record<string, LuaValue> {
  const src =
    typeof input === "string" ? new TextEncoder().encode(input) : input
  let pos = src[0] === 0xef && src[1] === 0xbb && src[2] === 0xbf ? 3 : 0

  function fail(message: string): never {
    let line = 1
    for (let i = 0; i < pos && i < src.length; i++) if (src[i] === LF) line++
    throw new SyntaxError(`SavedVariables, line ${line}: ${message}`)
  }

  function skipSpace() {
    while (pos < src.length) {
      const c = src[pos]
      if (c === SPACE || c === TAB || c === LF || c === CR) {
        pos++
      } else if (c === MINUS && src[pos + 1] === MINUS) {
        pos += 2
        if (src[pos] === LBRACKET && src[pos + 1] === LBRACKET) {
          const end = findClose(pos + 2)
          if (end < 0) fail("unfinished comment")
          pos = end + 2
        } else {
          while (pos < src.length && src[pos] !== LF) pos++
        }
      } else {
        return
      }
    }
  }

  function findClose(from: number) {
    for (let i = from; i + 1 < src.length; i++) {
      if (src[i] === RBRACKET && src[i + 1] === RBRACKET) return i
    }
    return -1
  }

  function expect(c: number, what: string) {
    skipSpace()
    if (src[pos] !== c) fail(`expected ${what}`)
    pos++
  }

  function ident(): string {
    const start = pos
    while (isIdent(src[pos])) pos++
    return decoder.decode(src.subarray(start, pos))
  }

  function number(): number {
    let sign = 1
    if (src[pos] === MINUS) {
      sign = -1
      pos++
      skipSpace()
    }
    const start = pos
    if (src[pos] === 48 && (src[pos + 1] === 120 || src[pos + 1] === 88)) {
      pos += 2
      while (isHex(src[pos])) pos++
    } else {
      while (isDigit(src[pos])) pos++
      if (src[pos] === DOT) {
        pos++
        while (isDigit(src[pos])) pos++
      }
      if (src[pos] === 101 || src[pos] === 69) {
        pos++
        if (src[pos] === PLUS || src[pos] === MINUS) pos++
        while (isDigit(src[pos])) pos++
      }
    }
    const text = decoder.decode(src.subarray(start, pos))
    const n = Number(text)
    if (text === "" || Number.isNaN(n)) fail(`bad number "${text}"`)
    return sign * n
  }

  function string(): string {
    const quote = src[pos++]
    const bytes: number[] = []
    for (;;) {
      if (pos >= src.length) fail("unfinished string")
      const c = src[pos++]
      if (c === quote) break
      if (c === LF) fail("unfinished string")
      if (c !== BACKSLASH) {
        bytes.push(c)
        continue
      }
      const e = src[pos++]
      if (e !== undefined && ESCAPES[e] !== undefined) {
        bytes.push(ESCAPES[e])
      } else if (e === CR) {
        bytes.push(LF)
        if (src[pos] === LF) pos++
      } else if (isDigit(e)) {
        let v = e - 48
        for (let i = 0; i < 2 && isDigit(src[pos]); i++)
          v = v * 10 + (src[pos++] - 48)
        if (v > 255) fail("bad escape in a string")
        bytes.push(v)
      } else if (e === 120 && isHex(src[pos]) && isHex(src[pos + 1])) {
        bytes.push(
          Number.parseInt(decoder.decode(src.subarray(pos, pos + 2)), 16)
        )
        pos += 2
      } else if (e === 122) {
        while (
          src[pos] === SPACE ||
          src[pos] === TAB ||
          src[pos] === LF ||
          src[pos] === CR
        )
          pos++
      } else {
        fail("bad escape in a string")
      }
    }
    return decoder.decode(Uint8Array.from(bytes))
  }

  function table(): LuaTable {
    pos++
    const t: LuaTable = {}
    let index = 1
    for (;;) {
      skipSpace()
      if (src[pos] === RBRACE) {
        pos++
        return t
      }
      if (src[pos] === LBRACKET) {
        pos++
        const key = value()
        if (key === null || typeof key === "object") fail("bad table key")
        expect(RBRACKET, "]")
        expect(EQUALS, "=")
        const v = value()
        if (v !== null) t[String(key)] = v
      } else {
        const save = pos
        let named = false
        if (isIdentStart(src[pos])) {
          const name = ident()
          skipSpace()
          if (src[pos] === EQUALS && src[pos + 1] !== EQUALS) {
            pos++
            const v = value()
            if (v !== null) t[name] = v
            named = true
          } else {
            pos = save
          }
        }
        if (!named) {
          const v = value()
          if (v !== null) t[String(index)] = v
          index++
        }
      }
      skipSpace()
      if (src[pos] === COMMA || src[pos] === SEMICOLON) {
        pos++
      } else if (src[pos] !== RBRACE) {
        fail("expected , or }")
      }
    }
  }

  function value(): LuaValue {
    skipSpace()
    const c = src[pos]
    if (c === QUOTE || c === APOSTROPHE) return string()
    if (c === LBRACE) return table()
    if (c === MINUS || isDigit(c) || (c === DOT && isDigit(src[pos + 1])))
      return number()
    if (isIdentStart(c)) {
      const word = ident()
      if (word === "true") return true
      if (word === "false") return false
      if (word === "nil") return null
      fail(`unexpected word "${word}"`)
    }
    fail(pos >= src.length ? "unexpected end of file" : "unexpected character")
  }

  const globals: Record<string, LuaValue> = {}
  for (;;) {
    skipSpace()
    if (pos >= src.length) return globals
    if (!isIdentStart(src[pos])) fail("expected a name")
    const name = ident()
    expect(EQUALS, "=")
    globals[name] = value()
    skipSpace()
    if (src[pos] === SEMICOLON) pos++
  }
}

/** The list part of a table: values under 1, 2, 3… up to the first gap. */
export function luaList(t: LuaTable): LuaValue[] {
  const out: LuaValue[] = []
  for (let i = 1; t[String(i)] !== undefined; i++) out.push(t[String(i)])
  return out
}
