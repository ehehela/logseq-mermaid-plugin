interface Slide {
  src: string
  width: number
  height: number
  alt: string
}

interface Lightbox {
  init(): void
  loadAndOpen(index: number, slides: Slide[]): boolean
  destroy(): void
}

let viewer: Lightbox | undefined

export function destroyImageViewer() {
  viewer?.destroy()
  viewer = undefined
}

export function showImage(slide: Slide) {
  // Use the PhotoSwipe modules and styles loaded by Logseq's attachment viewer.
  const host = logseq.Experiments.ensureHostScope()
  if (!host.PhotoSwipe || !host.PhotoSwipeLightbox) {
    void logseq.UI.showMsg('The Logseq image viewer is unavailable.', 'warning')
    return
  }

  if (!viewer) {
    viewer = new host.PhotoSwipeLightbox({
      pswpModule: host.PhotoSwipe,
      showHideAnimationType: 'fade',
      secondaryZoomLevel: ({ fit }: { fit: number }) => fit * 2,
      maxZoomLevel: ({ fit }: { fit: number }) => Math.max(1, fit * 4),
    }) as Lightbox
    viewer.init()
  }

  viewer.loadAndOpen(0, [slide])
}
