import { Base64 } from 'js-base64'
import { showImage } from './image-viewer'

export const getImgFromSvg = async (
  svg: string,
  mermaidId: string,
  scale: number,
) => {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  const img = new Image()
  if (!ctx) throw new Error('Canvas is unavailable')

  const svgDocument = new DOMParser().parseFromString(svg, 'image/svg+xml')
  const svgRoot = svgDocument.documentElement as unknown as SVGSVGElement
  const { width: viewWidth, height: viewHeight } = svgRoot.viewBox.baseVal
  if (viewWidth > 0 && viewHeight > 0) {
    svgRoot.setAttribute('width', String(viewWidth))
    svgRoot.setAttribute('height', String(viewHeight))
  }
  img.src = 'data:image/svg+xml;base64,' + Base64.encode(svgRoot.outerHTML)
  await img.decode()

  const { naturalWidth: width, naturalHeight: height } = img
  const factor = Math.min(
    scale,
    8192 / width,
    8192 / height,
    Math.sqrt(16_000_000 / (width * height)),
  )
  canvas.width = Math.max(1, Math.floor(width * factor))
  canvas.height = Math.max(1, Math.floor(height * factor))
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)

  const thumbnail = parent.document.getElementById(
    mermaidId,
  ) as HTMLImageElement | null
  if (!thumbnail) throw new Error(`Element '${mermaidId}' not found`)

  thumbnail.src = canvas.toDataURL('image/png')
  thumbnail.alt = 'Mermaid diagram'
  thumbnail.onclick = (event) => {
    event.stopPropagation()
    showImage({ src: img.src, width, height, alt: thumbnail.alt })
  }
}
