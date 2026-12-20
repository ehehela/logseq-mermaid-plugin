import '@logseq/libs'

import {
  getImgFromSvg,
  getMermaidString,
  mermaidInitAndChangeTheme,
} from './utils'

const main = async () => {
  console.log('logseq-mermaid-plugin loaded')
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
          <div id="modal-${mermaidId}" style="display: none; position: fixed; z-index: 1000; left: 0; top: 0; width: 100%; height: 100%; background-color: rgba(0,0,0,0.8);">
            <span id="close-${mermaidId}" style="position: fixed; top: 60px; right: 35px; color: #f1f1f1; font-size: 40px; font-weight: bold; cursor: pointer; z-index: 1001; background: rgba(0,0,0,0.5); border-radius: 50%; width: 50px; height: 50px; display: flex; align-items: center; justify-content: center;">&times;</span>
            <div id="save-menu-${mermaidId}" style="position: fixed; top: 60px; left: 35px; z-index: 1001; display: flex; gap: 10px;">
              <button id="save-png-${mermaidId}" style="background: rgba(0,0,0,0.7); color: #f1f1f1; border: 1px solid #444; min-width: 110px; min-height: 38px; padding: 8px 16px; border-radius: 4px; cursor: pointer; font-size: 14px; transition: background 0.2s; display: flex; align-items: center; justify-content: center; line-height: 1; text-align: center; box-sizing: border-box;" onmouseover="this.style.background='rgba(0,0,0,0.9)'" onmouseout="this.style.background='rgba(0,0,0,0.7)'">Save as PNG</button>
              <button id="save-svg-${mermaidId}" style="background: rgba(0,0,0,0.7); color: #f1f1f1; border: 1px solid #444; min-width: 110px; min-height: 38px; padding: 8px 16px; border-radius: 4px; cursor: pointer; font-size: 14px; transition: background 0.2s; display: flex; align-items: center; justify-content: center; line-height: 1; text-align: center; box-sizing: border-box;" onmouseover="this.style.background='rgba(0,0,0,0.9)'" onmouseout="this.style.background='rgba(0,0,0,0.7)'">Save as SVG</button>
            </div>
            <div id="modal-container-${mermaidId}" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; overflow: auto; cursor: grab; box-sizing: border-box;">
              <img id="modal-img-${mermaidId}" style="display: block; margin: 20px auto; max-width: none; max-height: none; cursor: grab;">
            </div>
          </div>
        `,
      })
    },
  )
}

logseq.ready(main).catch(console.error)
