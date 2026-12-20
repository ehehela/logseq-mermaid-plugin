import '@logseq/libs'

import {
  destroyImageViewer,
  getImgFromSvg,
  getMermaidString,
  mermaidInitAndChangeTheme,
} from './utils'

const main = async () => {
  logseq.beforeunload(async () => destroyImageViewer())
  const host = logseq.Experiments.ensureHostScope()
  let engineReady: Promise<void> | undefined
  const loadMermaid = () => {
    engineReady ??= new Promise<void>((resolve, reject) => {
      const script = parent.document.createElement('script')
      script.src = new URL('../mermaid/mermaid.min.js', document.baseURI).href
      script.onload = () => {
        script.remove()
        resolve()
      }
      script.onerror = () => {
        script.remove()
        reject(new Error('Unable to load Mermaid'))
      }
      parent.document.head.appendChild(script)
    }).catch((error) => {
      engineReady = undefined
      throw error
    })
    return engineReady
  }
  let theme = (await logseq.App.getUserConfigs()).preferredThemeMode
  logseq.App.onThemeModeChanged(({ mode }) => {
    theme = mode
  })

  logseq.Editor.registerSlashCommand(
    'Mermaid: Draw mermaid diagram',
    async (e) => {
      await logseq.Editor.insertAtEditingCursor(
        `{{renderer :mermaid_${e.uuid}, 3}}`,
      )
      setTimeout(async () => {
        await logseq.Editor.insertBlock(
          e.uuid,
          `\`\`\`mermaid
\`\`\``,
          {
            sibling: false,
          },
        )
      }, 10)
    },
  )

  logseq.provideModel({
    async renderMermaid({ dataset }: { dataset: Record<string, string> }) {
      const { mermaidId, blockUuid, scale } = dataset
      if (!mermaidId || !blockUuid) return
      const doc = parent.document
      const button = doc.getElementById(
        `render-btn-${mermaidId}`,
      ) as HTMLButtonElement | null
      const container = doc.getElementById(`container-${mermaidId}`)
      const loading = doc.getElementById(`loading-${mermaidId}`)
      const image = doc.getElementById(mermaidId)
      if (!button || !container || !loading || !image || button.disabled) return

      button.disabled = true
      button.style.display = 'none'
      loading.style.display = 'inline'
      loading.textContent = 'Rendering...'
      try {
        const source = await getMermaidString(blockUuid)
        if (!source) throw new Error('No Mermaid code found')
        await loadMermaid()
        mermaidInitAndChangeTheme(host, theme)
        const { svg } = await host.mermaid.render(
          `diagram-${mermaidId}`,
          source,
        )
        const factor = Number(scale)
        await getImgFromSvg(
          svg,
          mermaidId,
          Number.isFinite(factor) && factor > 0 ? factor : 3,
        )
        image.style.display = 'inline'
        container.style.display = 'none'
      } catch (error) {
        console.error(error)
        loading.textContent = 'Error rendering diagram'
        button.disabled = false
        button.style.display = ''
        await logseq.UI.showMsg('Unable to generate Mermaid diagram.', 'error')
      }
    },
  })

  logseq.App.onMacroRendererSlotted(
    async ({ slot, payload: { uuid, arguments: args } }) => {
      const mermaidId = `mermaid_${uuid}_${slot}`
      const [type, scaleArg] = args
      if (!type || !type.startsWith(':mermaid_')) return

      // Get user language preference
      let buttonText = 'Click to render Mermaid diagram'
      try {
        const userConfigs = await logseq.App.getUserConfigs()
        const preferredLanguage =
          (userConfigs.preferredLanguage || 'en')
            .toLowerCase()
            .split(/[-_]/)[0] ?? 'en'

        if (preferredLanguage.startsWith('zh')) {
          buttonText = '点击此处绘制Mermaid图形'
        } else if (preferredLanguage === 'ja') {
          buttonText = 'クリックしてMermaid図を描画'
        } else if (preferredLanguage === 'ko') {
          buttonText = '클릭하여 Mermaid 다이어그램 렌더링'
        } else if (preferredLanguage === 'de') {
          buttonText = 'Klicken Sie hier, um Mermaid-Diagramm zu rendern'
        } else if (preferredLanguage === 'fr') {
          buttonText = 'Cliquez ici pour rendre le diagramme Mermaid'
        } else if (preferredLanguage === 'es') {
          buttonText = 'Haga clic aquí para renderizar el diagrama Mermaid'
        } else if (preferredLanguage === 'pt') {
          buttonText = 'Clique aqui para renderizar o diagrama Mermaid'
        } else if (preferredLanguage === 'ru') {
          buttonText = 'Нажмите здесь, чтобы отобразить диаграмму Mermaid'
        }
      } catch (error) {
        console.log(
          'Warning: Could not retrieve user language preference, using default English text:',
          error,
        )
      }

      logseq.provideUI({
        key: mermaidId,
        slot,
        reset: true,
        template: `
          <div id="container-${mermaidId}" style="display: flex; align-items: center; justify-content: center; height: 40px;">
            <button id="render-btn-${mermaidId}" data-on-click="renderMermaid" data-mermaid-id="${mermaidId}" data-block-uuid="${uuid}" data-scale="${Number(scaleArg ?? 3)}" style="background: #f0f0f0; border: 1px solid #ccc; padding: 4px 16px; border-radius: 3px; cursor: pointer; font-size: 13px; color: #333; transition: background 0.2s; height: 36px; display: flex; align-items: center; justify-content: center; line-height: 1; white-space: nowrap;" onmouseover="this.style.background='#e0e0e0'" onmouseout="this.style.background='#f0f0f0'">
              ${buttonText}
            </button>
            <div id="loading-${mermaidId}" style="display: none; margin-left: 8px; color: #666; font-size: 13px;">Rendering...</div>
          </div>
          <img id="${mermaidId}" style="cursor: zoom-in; max-width: 100%; vertical-align: top; display: none; margin: 0; padding: 0; border: 0;" />
        `,
      })
    },
  )
}

logseq.ready(main).catch(console.error)
