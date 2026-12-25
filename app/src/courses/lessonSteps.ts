/**
 * Splits the Markdown of a lesson into short steps, one idea per screen.
 *
 * An author decides the steps with `---` on a line of its own. Without it they follow the headings and the usual
 * labels of the courses ("**Caso.**", "**Ideas clave**"), and long texts break between paragraphs.
 */

/** From this size a heading or a label opens a new step; below it, the short text stays with what follows. */
const MIN_WORDS = 50
/** A step closes before a paragraph that would take it past this size. */
const MAX_WORDS = 160

const FENCE = /^\s*(```|~~~)/
const LIST_ITEM = /^\s*([-*+]|\d+[.)])\s/
const HEADING = /^#{1,6}\s/
const LABEL = /^\*\*(caso|ejemplo|error común|ideas clave|actividad|practica|para practicar|resumen)\b/i
/** The answer of an activity goes on its own screen, so that the person can try first. */
const ANSWER = /^\*\*(pauta|solución|respuesta)\b/i
const BREAK = /^\s*---+\s*$/

const words = (text: string) => text.split(/\s+/).filter(Boolean).length

/** Paragraphs, tables, lists and code, each kept whole. */
function blocksOf(text: string): string[] {
  const blocks: string[] = []
  let lines: string[] = []
  let fence: string | null = null
  const close = () => {
    if (lines.length > 0) blocks.push(lines.join('\n'))
    lines = []
  }
  for (const line of text.replace(/\r\n/g, '\n').split('\n')) {
    const mark = FENCE.exec(line)?.[1] ?? null
    if (fence !== null) {
      lines.push(line)
      if (mark === fence) fence = null
      continue
    }
    if (line.trim() === '') {
      close()
      continue
    }
    if (HEADING.test(line)) {
      close()
      blocks.push(line)
      continue
    }
    fence = mark
    lines.push(line)
  }
  close()
  // A list with blank lines between its items, or with indented paragraphs, is still one list.
  return blocks.reduce<string[]>((out, block) => {
    const last = out.at(-1)
    const continues = last !== undefined && LIST_ITEM.test(last) && (LIST_ITEM.test(block) || /^\s{2,}\S/.test(block))
    if (continues) out[out.length - 1] = `${last}\n\n${block}`
    else out.push(block)
    return out
  }, [])
}

/** A heading or "these are:" announces the next block and never closes a step. */
const announces = (block: string) => HEADING.test(block) || block.trimEnd().endsWith(':')

export function lessonSteps(body: string): string[] {
  const blocks = blocksOf(body)
  // The page already shows the title.
  if (/^#\s/.test(blocks[0] ?? '')) blocks.shift()
  const byAuthor = blocks.some((b) => BREAK.test(b))
  const steps: string[][] = [[]]
  for (const block of blocks) {
    const step = steps[steps.length - 1]
    if (byAuthor) {
      if (BREAK.test(block)) steps.push([])
      else step.push(block)
      continue
    }
    const size = words(step.join(' '))
    const opens =
      ANSWER.test(block) ||
      ((HEADING.test(block) || LABEL.test(block)) && size >= MIN_WORDS) ||
      (size >= MIN_WORDS && size + words(block) > MAX_WORDS)
    if (!opens || step.length === 0) {
      step.push(block)
      continue
    }
    let keep = step.length
    while (keep > 0 && announces(step[keep - 1])) keep -= 1
    if (keep === 0) step.push(block)
    else steps.push([...step.splice(keep), block])
  }
  const texts = steps.filter((s) => s.length > 0).map((s) => s.join('\n\n'))
  return texts.length > 0 ? texts : ['']
}
