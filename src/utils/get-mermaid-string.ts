import { BlockEntity } from '@logseq/libs/dist/LSPlugin'

export const getMermaidString = async (uuid: string) => {
  const mermaidBlock = await logseq.Editor.getBlock(uuid, {
    includeChildren: true,
  })
  if (!mermaidBlock) return

  const mermaidChildBlocks = mermaidBlock.children as BlockEntity[]
  if (!mermaidChildBlocks || mermaidChildBlocks.length == 0) return

  for (const codeBlock of mermaidChildBlocks) {
    const content =
      codeBlock.fullTitle ?? codeBlock.title ?? codeBlock.content ?? ''
    const source = content.match(
      /^\s*```mermaid[^\S\r\n]*\r?\n([\s\S]*?)\r?\n[\t ]*```\s*$/i,
    )?.[1]
    if (source?.trim()) return source
    if (
      codeBlock[':logseq.property.code/lang'] === 'mermaid' &&
      content.trim()
    ) {
      return content
    }
  }
}
