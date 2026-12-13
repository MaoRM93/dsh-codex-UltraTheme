// DSH keeps the module's factory alive across plugin toggles. All mutable state
// belongs to this Cordis effect, including the in-memory navigation history.
function apply(ctx) {
  ctx.effect(() => mount(ctx, document, stylesheet), 'Codex UltraTheme')
}

function mount(ctx, doc, css) {
  const body = doc.body
  const style = doc.createElement('style')
  style.textContent = css
  doc.head.append(style)
  body.dataset.ultraTheme = ''
  let history = []
  let cursor = -1
  let scheduled = 0
  const nodes = new Map()
  const main = '[data-phase]:has([data-conversation-header-leading])'
  const sidebar = '[data-slot="sidebar"]'
  const iconPaths = {
    back: 'm14 6-6 6 6 6', forward: 'm10 6 6 6-6 6',
    file: 'M8.5 6.5V5.2A2.2 2.2 0 0 1 10.7 3h5.1a2.2 2.2 0 0 1 2.2 2.2v9.6a2.2 2.2 0 0 1-2.2 2.2h-1.3 M6.2 6.8h5.3l3.5 3.5v8.2a2.2 2.2 0 0 1-2.2 2.2H6.2A2.2 2.2 0 0 1 4 18.5V9a2.2 2.2 0 0 1 2.2-2.2Z M11.5 6.8v2.5a1 1 0 0 0 1 1H15',
    plugin: 'M15.5 19.6A8.5 8.5 0 1 1 20.5 12c0 2.5-1.3 4.3-3.2 4.3-1.4 0-2.3-.9-2.3-2.3 M13.5 9.2l1.8-1.8 M16.3 12l1.8-1.8 M10.2 10.6l3.2 3.2a2.6 2.6 0 0 1-3.7 3.7l-1.2-1.2a2.6 2.6 0 0 1 0-3.7l1.7-2Z',
    newChat: 'M11 4H6a2.5 2.5 0 0 0-2.5 2.5v11A2.5 2.5 0 0 0 6 20h11a2.5 2.5 0 0 0 2.5-2.5V13 M18.2 3.8a1.9 1.9 0 0 1 2.7 2.7L12 15.4l-3.6.9.9-3.6 8.9-8.9Z',
    cloudFace: 'M7.5 18.2a3.8 3.8 0 0 1-1.3-7.3 3.8 3.8 0 0 1 4.4-4.7 4.2 4.2 0 0 1 7.3 2.5 3.7 3.7 0 0 1 1.1 7.1 3.9 3.9 0 0 1-5.5 2.7 3.9 3.9 0 0 1-6-.3Z M9.5 12.3c.4-.6 1.2-.6 1.6 0 M13.4 12.3c.4-.6 1.2-.6 1.6 0',
    calendarCheck: 'M5.5 5.5h13a2.5 2.5 0 0 1 2.5 2.5v10.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18.5V8a2.5 2.5 0 0 1 2.5-2.5Z M8.5 3.5v3.2 M15.5 3.5v3.2 M9 13.5l2.2 2.2 4.3-4.5',
    moreCircles: 'M8 5.4a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2Z M16 5.4a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2Z M8 13.4a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2Z M16 13.4a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2Z',
    folderClosed: 'M3.5 7.5A2.2 2.2 0 0 1 5.7 5.3h3.6c.7 0 1.3.3 1.7.9l.8 1.1h6.5a2.2 2.2 0 0 1 2.2 2.2v8a2.2 2.2 0 0 1-2.2 2.2H5.7a2.2 2.2 0 0 1-2.2-2.2v-10Z M3.5 10.5h17',
    folderOpen: 'M3.5 8.2A2.2 2.2 0 0 1 5.7 6h3.4c.7 0 1.3.3 1.7.9l.8 1.1h5.7a2.2 2.2 0 0 1 2.2 2.2v.8 M3.5 8.2l1.2 9.4a2 2 0 0 0 2 1.7h10.8a2 2 0 0 0 1.9-1.4l1.6-5.3a1.5 1.5 0 0 0-1.4-1.9H6.2a1.5 1.5 0 0 0-1.4 1.1L3.5 17',
    search: 'M15 15l6 6 M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',
    filter: 'M3 6h18 M6 12h12 M9 18h6',
    bolt: 'M13 2 4.5 13.5h6.5L10 22l8.5-11.5H12L13 2z',
    reset: 'M3 12a9 9 0 1 0 3-6.7L3 8 M3 3v5h5',
    chevronRight: 'm9 6 6 6-6 6',
    check: 'm5 12.5 4.5 4.5L19 7.5',
    tabChat: 'M21 11.5a8.5 8.5 0 0 1-8.5 8.5 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 12.5 3h.5a8.5 8.5 0 0 1 8 8v.5Z',
    tabTrajectory: 'M3 12h4l3-7 4 14 3-7h4',
    tabGallery: 'M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6Zm0 10 5-5 4 4 3-3 4 4 M9 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z',
    tabContext: 'M12 3 3 8l9 5 9-5-9-5ZM3 13l9 5 9-5M3 17l9 5 9-5',
    tabTerminal: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm3 5 3 2.5L7 15m5 0h5',
    tabDefault: 'M4 4h6v6H4V4Zm10 0h6v6h-6V4ZM4 14h6v6H4v-6Zm10 0h6v6h-6v-6Z',
    close: 'M6 6l12 12 M18 6 6 18',
    sliders: 'M4 7h16 M4 17h16 M9 4v6 M15 14v6',
    dots: 'M6 12h.01 M12 12h.01 M18 12h.01',
    share: 'M12 3v12 M8 7l4-4 4 4 M5 14v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4',
    rightPane: 'M4 5h16a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 20 19H4a1.5 1.5 0 0 1-1.5-1.5v-11A1.5 1.5 0 0 1 4 5Zm11.5 0v14',
  }

  const PIN_STORE_KEY = 'dsh-codex-ultratheme:hidden-panels'
  let hiddenPanels = new Set()
  try {
    const saved = JSON.parse(localStorage.getItem(PIN_STORE_KEY) || '[]')
    if (Array.isArray(saved)) hiddenPanels = new Set(saved.filter(x => typeof x === 'string'))
  } catch {}
  function saveHiddenPanels() {
    try { localStorage.setItem(PIN_STORE_KEY, JSON.stringify([...hiddenPanels])) } catch {}
  }
  let pinPopover = null
  function closePinPopover() {
    if (!pinPopover) return
    pinPopover.remove()
    pinPopover = null
    doc.removeEventListener('mousedown', onPinDocMouseDown, true)
  }
  function onPinDocMouseDown(e) {
    if (pinPopover && !pinPopover.contains(e.target)) closePinPopover()
  }
  function openPinManager(anchor, sideEl) {
    closePinPopover()
    const rows = [...(sideEl?.querySelectorAll('[data-sidebar-scrollport] [class*="_panelRow"]') || [])]
    const items = rows
      .map(r => (r.dataset.utPanelKey || r.textContent || '').trim())
      .filter(k => k && !k.toLowerCase().includes('更多') && !k.toLowerCase().includes('more'))
    const pop = element('div', 'ut-model-popover ut-model-list')
    pop.dataset.ultraOwned = ''
    pop.style.width = '220px'
    pop.append(element('div', 'ut-ml-title', '管理侧栏固定项'))
    for (const key of items) {
      const btn = element('button', 'ut-ml-item')
      btn.type = 'button'
      const textWrap = element('span', 'ut-ml-item-text')
      textWrap.append(element('span', 'ut-ml-item-name', key))
      btn.append(textWrap)
      const isPinned = !hiddenPanels.has(key)
      if (isPinned) btn.append(makeSvg('check', 'ut-ml-check'))
      btn.addEventListener('click', () => {
        if (hiddenPanels.has(key)) hiddenPanels.delete(key)
        else hiddenPanels.add(key)
        saveHiddenPanels()
        sync()
        openPinManager(anchor, sideEl)
      })
      pop.append(btn)
    }
    body.append(pop)
    const rect = anchor.getBoundingClientRect()
    pop.style.left = `${Math.max(12, Math.min(rect.right + 8, window.innerWidth - 232))}px`
    pop.style.top = `${Math.max(12, Math.min(rect.top, window.innerHeight - (pop.offsetHeight || 220) - 12))}px`
    pinPopover = pop
    doc.addEventListener('mousedown', onPinDocMouseDown, true)
  }

  function element(tag, cls, label) {
    const el = doc.createElement(tag)
    el.className = cls
    if (label) el.textContent = label
    return el
  }

  function button(label, glyph, action, iconOnly = false) {
    const el = element('button', 'ut-button')
    el.type = 'button'
    el.title = label
    el.setAttribute('aria-label', label)
    if (glyph) {
      const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg')
      svg.setAttribute('viewBox', '0 0 24 24')
      svg.setAttribute('aria-hidden', 'true')
      const path = doc.createElementNS(svg.namespaceURI, 'path')
      path.setAttribute('d', iconPaths[glyph])
      svg.append(path)
      el.append(svg)
    }
    if (!iconOnly) el.append(label)
    el.addEventListener('click', action)
    return el
  }

  // Only insert siblings/children owned by this plugin. React keeps its own
  // editor, picker, navigation rows and draft throughout mode and phase changes.
  function seat(key, parent, build) {
    let node = nodes.get(key)
    if (node && node.parentNode !== parent) {
      node.remove()
      nodes.delete(key)
      node = undefined
    }
    if (!parent) return
    if (!node) {
      node = build()
      node.dataset.ultraOwned = ''
      parent.append(node)
      nodes.set(key, node)
    }
    return node
  }

  function move(delta) {
    const destination = cursor + delta
    const navigation = ctx.get('uiWorkspace')
    if (!navigation || !history[destination]) return
    navigation.openSession(history[destination])
    cursor = destination
    updateArrows()
  }

  function updateArrows() {
    const nav = nodes.get('history')
    if (!nav) return
    nav.children[0].disabled = cursor < 1
    nav.children[1].disabled = cursor >= history.length - 1
  }

  function tabGlyphFor(label) {
    const s = (label || '').trim().toLowerCase()
    if (s.includes('对话') || s.includes('chat')) return 'tabChat'
    if (s.includes('轨迹') || s.includes('traject') || s.includes('trace')) return 'tabTrajectory'
    if (s.includes('画廊') || s.includes('galler') || s.includes('交付') || s.includes('deliver')) return 'tabGallery'
    if (s.includes('上下文') || s.includes('context')) return 'tabContext'
    if (s.includes('终端') || s.includes('terminal')) return 'tabTerminal'
    if (s.includes('文件') || s.includes('file')) return 'file'
    return 'tabDefault'
  }

  function sync() {
    const shell = doc.querySelector(main)
    const content = shell?.querySelector('[data-conversation-content]')
    const id = content?.dataset.conversationSession
    if (id && history[cursor] !== id) {
      history = history.slice(0, cursor + 1).concat(id).slice(-80)
      cursor = history.length - 1
    }

    // Self-drawn Codex-style top header for active conversations
    const activeShell = shell?.dataset.phase === 'active' ? shell : null
    const hdr = seat('header', activeShell, () => {
      const bar = element('div', 'ut-header')
      const left = element('div', 'ut-hdr-left')
      left.append(makeSvg('folderClosed', 'ut-hdr-folder'), element('span', 'ut-hdr-title', ''))

      const right = element('div', 'ut-hdr-right')
      const moreBtn = element('button', 'ut-hdr-btn')
      moreBtn.type = 'button'
      moreBtn.title = '视图与更多'
      moreBtn.setAttribute('aria-label', '视图与更多')
      moreBtn.append(makeSvg('dots'))
      moreBtn.addEventListener('click', e => {
        e.preventDefault()
        e.stopPropagation()
        closePinPopover()
        const curShell = doc.querySelector(main)
        const nativeTabs = [...(curShell?.querySelectorAll('header[data-window-drag] [data-conversation-tabs] [role="tab"]') || [])]
        const pop = element('div', 'ut-model-popover ut-model-list')
        pop.dataset.ultraOwned = ''
        pop.style.width = '180px'
        pop.append(element('div', 'ut-ml-title', '视图'))
        for (const t of nativeTabs) {
          const label = (t.getAttribute('aria-label') || t.textContent || '').trim()
          if (!label) continue
          const item = element('button', 'ut-ml-item')
          item.type = 'button'
          const tw = element('span', 'ut-ml-item-text')
          tw.append(element('span', 'ut-ml-item-name', label))
          item.append(tw)
          if (t.getAttribute('aria-selected') === 'true') item.append(makeSvg('check', 'ut-ml-check'))
          item.addEventListener('click', () => {
            t.click()
            closePinPopover()
          })
          pop.append(item)
        }
        body.append(pop)
        const rect = moreBtn.getBoundingClientRect()
        pop.style.left = `${Math.max(12, Math.min(rect.right - 180, window.innerWidth - 192))}px`
        pop.style.top = `${Math.round(rect.bottom + 6)}px`
        pinPopover = pop
        doc.addEventListener('mousedown', onPinDocMouseDown, true)
      })

      const shareBtn = element('button', 'ut-hdr-btn')
      shareBtn.type = 'button'
      shareBtn.title = '会话操作'
      shareBtn.setAttribute('aria-label', '会话操作')
      shareBtn.append(makeSvg('share'))
      shareBtn.addEventListener('click', () => {
        const curShell = doc.querySelector(main)
        const nativeMore = curShell?.querySelector('header[data-window-drag] [class*="_headerMenuButton"], header[data-window-drag] [class*="_headerUtilities"] button')
        nativeMore?.click()
      })

      const paneBtn = element('button', 'ut-hdr-btn')
      paneBtn.type = 'button'
      paneBtn.title = '切换右侧栏'
      paneBtn.setAttribute('aria-label', '切换右侧栏')
      paneBtn.append(makeSvg('rightPane'))
      paneBtn.addEventListener('click', () => {
        const curShell = doc.querySelector(main)
        const nativeCorner = curShell?.querySelector('header[data-window-drag] [data-conversation-header-corner] button')
        nativeCorner?.click()
      })

      right.append(moreBtn, shareBtn, paneBtn)
      bar.append(left, right)
      return bar
    })
    if (hdr && activeShell) {
      const nativeTitle = activeShell.querySelector('header[data-window-drag] nav [class*="_crumbCurrent"], header[data-window-drag] nav')?.textContent?.trim() || ''
      const titleEl = hdr.querySelector('.ut-hdr-title')
      if (titleEl && nativeTitle && titleEl.textContent !== nativeTitle) titleEl.textContent = nativeTitle
    }

    const hero = shell?.dataset.phase === 'hero' ? content : null
    const heading = seat('heading', hero?.querySelector('[class*="_headline"]'), () => element('h1', 'ut-heading'))
    const title = '我们要做什么？'
    if (heading && heading.textContent !== title) heading.textContent = title

    const row = hero?.querySelector('[class*="_heroWorkspaceRow"]')
    const links = seat('tools', row, () => {
      const group = element('div', 'ut-tools')
      const files = button('文件', 'file', event => {
        const dock = ctx.get('sidebarRight')
        const target = dock?.commandTarget(event.currentTarget)
        if (target) dock.openTabFromTarget('files', target)
      })
      group.append(files, button('插件', 'plugin', () => ctx.get('pluginNavigation')?.openList()))
      return group
    })
    if (links) {
      links.firstChild.disabled = !id || !ctx.get('sidebarRightTabs')?.get('files') || !ctx.get('sidebarRight')
      links.lastChild.disabled = !ctx.get('pluginNavigation')
    }

    const side = doc.querySelector(sidebar)
    const strip = side?.querySelector('[class*="_topStrip"]')
    seat('history', strip, () => {
      const nav = element('div', 'ut-history')
      nav.append(button('上一个会话', 'back', () => move(-1), true),
        button('下一个会话', 'forward', () => move(1), true))
      return nav
    })
    updateArrows()
    const brand = side?.querySelector('[class*="_logoRow"]:has([class*="_brandIdentity"])')
    seat('brand', brand, () => {
      const bar = element('div', 'ut-brand')
      const wordmark = element('span', 'ut-wordmark')
      wordmark.setAttribute('role', 'img')
      wordmark.setAttribute('aria-label', 'Codex')
      const logoSvg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg')
      logoSvg.setAttribute('viewBox', '0 0 112 28')
      logoSvg.setAttribute('aria-hidden', 'true')
      logoSvg.setAttribute('class', 'ut-wordmark-svg')
      const logoPaths = [
        // C
        'M14.2 0C6.1 0 0 6.1 0 14s6.1 14 14.2 14c6.3 0 11.2-3.6 12.6-9.1h-5.6c-1.1 2.7-3.6 4.4-7 4.4-5.1 0-8.6-3.9-8.6-9.3S9.1 4.7 14.2 4.7c3.4 0 5.9 1.7 7 4.4h5.6C25.4 3.6 20.5 0 14.2 0Z',
        // o
        'M38.5 7.6c-6 0-10.4 4.3-10.4 10.2S32.5 28 38.5 28s10.4-4.3 10.4-10.2S44.5 7.6 38.5 7.6Zm0 15.8c-3.2 0-5.3-2.3-5.3-5.6s2.1-5.6 5.3-5.6 5.3 2.3 5.3 5.6-2.1 5.6-5.3 5.6Z',
        // d
        'M66 1v9.4c-1.4-1.8-3.7-2.8-6.4-2.8-5.3 0-9.1 4.3-9.1 10.2S54.3 28 59.6 28c2.7 0 5-1.1 6.4-2.9v2.3h5V1h-5Zm-5.3 22.4c-3.1 0-5.1-2.3-5.1-5.6s2-5.6 5.1-5.6 5.3 2.3 5.3 5.6-2.2 5.6-5.3 5.6Z',
        // e
        'M83.7 7.6c-5.9 0-10.1 4.3-10.1 10.2S77.8 28 84 28c4.6 0 8.1-2.2 9.4-5.9h-5.2c-.8 1.2-2.2 1.9-4.1 1.9-3.1 0-5.2-1.8-5.5-4.7h15.1c.1-.6.1-1.2.1-1.8 0-5.9-4-9.9-10.1-9.9Zm-5 8.1c.4-2.4 2.2-4 5-4 2.7 0 4.5 1.6 4.8 4h-9.8Z',
        // x
        'M112 8.2h-5.6l-3.6 5.8-3.6-5.8h-5.6l6.3 9.4-6.6 9.8h5.6l3.9-6.1 3.9 6.1h5.6l-6.6-9.8 6.3-9.4Z',
      ]
      for (const d of logoPaths) {
        const p = doc.createElementNS(logoSvg.namespaceURI, 'path')
        p.setAttribute('d', d)
        p.setAttribute('fill', 'currentColor')
        p.setAttribute('fill-rule', 'evenodd')
        logoSvg.append(p)
      }
      wordmark.append(logoSvg)
      bar.append(wordmark)
      return bar
    })

    // Manage sidebar pinned/hidden panel items (preserving native icons)
    for (const row of side?.querySelectorAll('[data-sidebar-scrollport] [class*="_panelRow"]') || []) {
      const key = row.dataset.utPanelKey || (row.textContent || '').trim()
      if (key && !row.dataset.utPanelKey) row.dataset.utPanelKey = key
      const txt = key.toLowerCase()
      const isMore = txt.includes('更多') || txt.includes('more')

      if (!isMore && key) {
        row.dataset.utHidden = String(hiddenPanels.has(key))
        if (!row.querySelector(':scope > .ut-pin-action')) {
          const unpin = element('button', 'ut-pin-action')
          unpin.type = 'button'
          unpin.dataset.ultraOwned = ''
          unpin.title = '取消固定'
          unpin.setAttribute('aria-label', `取消固定 ${key}`)
          unpin.append(makeSvg('close'))
          unpin.addEventListener('click', e => {
            e.preventDefault()
            e.stopPropagation()
            hiddenPanels.add(key)
            saveHiddenPanels()
            sync()
          })
          row.append(unpin)
        }
      } else if (isMore) {
        let manage = row.querySelector(':scope > .ut-pin-action')
        if (!manage) {
          manage = element('button', 'ut-pin-action')
          manage.type = 'button'
          manage.dataset.ultraOwned = ''
          manage.title = '管理固定项'
          manage.setAttribute('aria-label', '管理固定项')
          manage.append(makeSvg('sliders'))
          manage.addEventListener('click', e => {
            e.preventDefault()
            e.stopPropagation()
            openPinManager(manage, side)
          })
          row.append(manage)
        }
        manage.dataset.alwaysShow = String(hiddenPanels.size > 0)
      }
    }

    // Mount context ring + % trigger in active composer trailing bar (replaces P2 dock)
    const trailing = shell?.dataset.phase === 'active'
      ? shell.querySelector('[data-composer-card] [class*="_trailing"]')
      : null
    const ctxBtn = seat('ctxRing', trailing, () => {
      const btn = element('button', 'ut-ctx-trigger')
      btn.type = 'button'
      btn.title = '上下文与会话统计'
      btn.setAttribute('aria-label', '上下文与会话统计')
      const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg')
      svg.setAttribute('viewBox', '0 0 20 20')
      svg.setAttribute('class', 'ut-ctx-ring')
      const track = doc.createElementNS(svg.namespaceURI, 'circle')
      track.setAttribute('cx', '10'); track.setAttribute('cy', '10'); track.setAttribute('r', '7.5')
      track.setAttribute('class', 'ut-ctx-ring-track')
      const arc = doc.createElementNS(svg.namespaceURI, 'circle')
      arc.setAttribute('cx', '10'); arc.setAttribute('cy', '10'); arc.setAttribute('r', '7.5')
      arc.setAttribute('class', 'ut-ctx-ring-arc')
      arc.setAttribute('stroke-dasharray', '47.12')
      arc.setAttribute('stroke-dashoffset', '47.12')
      svg.append(track, arc)
      btn.append(svg, element('span', 'ut-ctx-pct', '0%'))
      btn.addEventListener('click', e => {
        e.preventDefault()
        e.stopPropagation()
        const curShell = doc.querySelector(main)
        const curId = curShell?.querySelector('[data-conversation-content]')?.dataset.conversationSession
        openCtxPopover(btn, curShell, curId)
      })
      return btn
    })
    if (ctxBtn && trailing) {
      // Place before the primary send button
      const sendBtn = trailing.querySelector('button[class*="_primary"]')
      if (sendBtn && ctxBtn.nextSibling !== sendBtn) trailing.insertBefore(ctxBtn, sendBtn)
      const m = readSessionMetrics(shell, id)
      const pct = Math.max(0, Math.min(100, m.pct || 0))
      const circ = 47.12
      ctxBtn.querySelector('.ut-ctx-ring-arc')?.setAttribute('stroke-dashoffset', String(circ * (1 - pct / 100)))
      const pctEl = ctxBtn.querySelector('.ut-ctx-pct')
      if (pctEl) pctEl.textContent = `${pct}%`
      ctxBtn.dataset.level = pct >= 80 ? 'high' : pct >= 55 ? 'warn' : 'ok'
    }
  }

  function makeSvg(glyph, cls) {
    const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg')
    if (cls) svg.setAttribute('class', cls)
    svg.setAttribute('viewBox', '0 0 24 24')
    svg.setAttribute('aria-hidden', 'true')
    const path = doc.createElementNS(svg.namespaceURI, 'path')
    path.setAttribute('d', iconPaths[glyph])
    svg.append(path)
    return svg
  }

  function formatTok(n) {
    if (n == null || Number.isNaN(n)) return '—'
    if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`
    if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`
    return String(Math.round(n))
  }

  function readSessionMetrics(shell, sessionId) {
    const out = {
      pct: 0, used: null, limit: null,
      sys: null, tools: null, msgs: null,
      modelTime: '—', ttft: '—', tps: '—',
      cacheHit: '—', uncachedIn: '—', cacheRead: '—', outputTok: '—',
    }
    try {
      const statsTarget = ctx.get('uiConversation')?.binding?.(sessionId)?.target?.('stats')
      const snap = statsTarget?.getSnapshot?.()
      const totals = snap?.totals || snap
      if (totals) {
        const promptTok = totals.promptTokens ?? totals.inputTokens ?? null
        const outTok = totals.outputTokens ?? null
        const cRead = totals.cacheReadTokens ?? 0
        const durationMs = totals.modelDurationMs ?? totals.durationMs ?? null
        const ttftMs = totals.avgTtftMs ?? totals.ttftMs ?? null
        const tps = totals.outputTps ?? totals.tps ?? null
        if (durationMs != null) out.modelTime = `${(durationMs / 1000).toFixed(1)} 秒`
        if (ttftMs != null) out.ttft = `${(ttftMs / 1000).toFixed(1)} 秒`
        if (tps != null) out.tps = `${Math.round(tps)} tok/s`
        if (promptTok != null) {
          const hit = promptTok > 0 ? Math.round((cRead / promptTok) * 100) : 0
          out.cacheHit = `${hit}%`
          out.uncachedIn = `${formatTok(Math.max(0, promptTok - cRead))} tok`
          out.cacheRead = `${formatTok(cRead)} tok`
          out.used = promptTok
        }
        if (outTok != null) out.outputTok = `${formatTok(outTok)} tok`
      }
    } catch {}
    // Fallback / supplement from hidden native composer dock text (always live-updated by DSH)
    const dockText = shell?.querySelector('[data-composer-dock]')?.textContent || ''
    const pctMatch = dockText.match(/(\d+(?:\.\d+)?)%/)
    if (pctMatch && out.pct === 0) {
      const hitMatch = dockText.match(/缓存命中\s*(\d+(?:\.\d+)?%)/)
      if (hitMatch) out.cacheHit = hitMatch[1]
    }
    const allPcts = [...dockText.matchAll(/(\d+(?:\.\d+)?)%/g)].map(m => Number(m[1]))
    if (allPcts.length > 0) {
      const lastPct = allPcts[allPcts.length - 1]
      if (!dockText.includes(`缓存命中 ${lastPct}%`)) out.pct = Math.round(lastPct)
    }
    const tpsMatch = dockText.match(/(\d+(?:\.\d+)?)\s*tok\/s/i)
    if (tpsMatch && out.tps === '—') out.tps = `${tpsMatch[1]} tok/s`
    const tokMatch = dockText.match(/(\d+(?:\.\d+)?[KM]?)\s*tok(?!\/s)/i)
    if (tokMatch && out.used == null) out.usedLabel = tokMatch[1]
    if (out.used != null && out.limit) {
      out.pct = Math.min(100, Math.max(0, Math.round((out.used / out.limit) * 100)))
    }
    return out
  }

  let ctxPopover = null
  function closeCtxPopover() {
    if (!ctxPopover) return
    ctxPopover.el.remove()
    doc.removeEventListener('mousedown', onCtxDocMouseDown, true)
    ctxPopover = null
  }
  function onCtxDocMouseDown(e) {
    if (!ctxPopover) return
    if (ctxPopover.el.contains(e.target) || ctxPopover.trigger.contains(e.target)) return
    closeCtxPopover()
  }
  function openCtxPopover(trigger, shell, sessionId) {
    if (ctxPopover && ctxPopover.trigger === trigger) { closeCtxPopover(); return }
    closeCtxPopover()
    const m = readSessionMetrics(shell, sessionId)
    const pop = element('div', 'ut-model-popover ut-ctx-popover')
    pop.dataset.ultraOwned = ''

    const head = element('div', 'ut-ctx-head')
    const headL = element('span', 'ut-ctx-head-left')
    headL.append(element('span', 'ut-ctx-muted', '上下文已用'), element('span', 'ut-ctx-val', `${m.pct}%`))
    const usedStr = m.used != null ? `~${formatTok(m.used)}` : (m.usedLabel ? `~${m.usedLabel}` : '—')
    const limitStr = m.limit ? ` / ${formatTok(m.limit)}` : ''
    head.append(headL, element('span', 'ut-ctx-val', `${usedStr}${limitStr}`))
    pop.append(head)

    const bar = element('div', 'ut-ctx-bar')
    const totalPct = Math.max(2, Math.min(100, m.pct || 2))
    const segs = [
      { color: '#a1a5ad', w: totalPct * 0.65 },
      { color: '#9b7bf7', w: totalPct * 0.1 },
      { color: '#4a8ef7', w: totalPct * 0.25 },
    ]
    for (const s of segs) {
      const seg = element('span', 'ut-ctx-seg')
      seg.style.background = s.color
      seg.style.width = `${s.w}%`
      bar.append(seg)
    }
    pop.append(bar)

    const legend = element('div', 'ut-ctx-legend')
    const legendItems = [
      ['#a1a5ad', '系统提示词', m.sys != null ? `~${formatTok(m.sys)}` : '—'],
      ['#9b7bf7', '工具定义', m.tools != null ? `~${formatTok(m.tools)}` : '—'],
      ['#4a8ef7', '对话消息', m.msgs != null ? `~${formatTok(m.msgs)}` : (m.used != null ? `~${formatTok(m.used)}` : '—')],
    ]
    for (const [color, label, val] of legendItems) {
      const row = element('div', 'ut-ctx-row')
      const rowL = element('span', 'ut-ctx-row-l')
      const sw = element('span', 'ut-ctx-swatch')
      sw.style.background = color
      rowL.append(sw, label)
      row.append(rowL, element('span', 'ut-ctx-val', val))
      legend.append(row)
    }
    pop.append(legend)
    pop.append(element('div', 'ut-ctx-divider'))

    pop.append(element('div', 'ut-ctx-section-title', '会话统计'))
    const g1 = element('div', 'ut-ctx-grid')
    for (const [l, v] of [['模型用时', m.modelTime], ['首 token 平均 (TTFT)', m.ttft], ['输出速度 (TPS)', m.tps]]) {
      const cell = element('div', 'ut-ctx-metric')
      cell.append(element('span', 'ut-ctx-metric-label', l), element('span', 'ut-ctx-metric-val', v))
      g1.append(cell)
    }
    pop.append(g1)

    pop.append(element('div', 'ut-ctx-section-title', 'Token 用量'))
    const g2 = element('div', 'ut-ctx-grid')
    for (const [l, v] of [['缓存命中', m.cacheHit], ['未缓存输入', m.uncachedIn], ['缓存读取', m.cacheRead], ['输出', m.outputTok]]) {
      const cell = element('div', 'ut-ctx-metric')
      cell.append(element('span', 'ut-ctx-metric-label', l), element('span', 'ut-ctx-metric-val', v))
      g2.append(cell)
    }
    pop.append(g2)

    body.append(pop)
    const rect = trigger.getBoundingClientRect()
    const left = Math.max(12, Math.min(rect.right - 268, window.innerWidth - 280))
    const bottom = Math.max(12, window.innerHeight - rect.top + 8)
    pop.style.left = `${Math.round(left)}px`
    pop.style.bottom = `${Math.round(bottom)}px`
    ctxPopover = { trigger, el: pop }
    doc.addEventListener('mousedown', onCtxDocMouseDown, true)
  }

  // Codex-style model & reasoning effort popover
  let modelMenu = null

  function orderProviders(groups) {
    const rank = id => (id === 'deepseek-account' ? 0 : id === 'deepseek' ? 1 : 2)
    return [...groups].sort((a, b) => rank(a.id) - rank(b.id))
  }

  function resolveBadgeText(badge) {
    if (!badge?.text) return ''
    if (typeof badge.text === 'string') return badge.text
    const lang = (doc.documentElement.lang || 'zh').toLowerCase()
    return badge.text[lang] || badge.text['zh-CN'] || badge.text.zh || badge.text.en || Object.values(badge.text)[0] || ''
  }

  function closeModelMenu() {
    if (!modelMenu) return
    modelMenu.unsub?.()
    modelMenu.el.remove()
    doc.removeEventListener('mousedown', onDocMouseDown, true)
    doc.removeEventListener('keydown', onDocKeyDown, true)
    window.removeEventListener('resize', positionModelMenu)
    modelMenu = null
  }

  function positionModelMenu(force = false) {
    if (!modelMenu) return
    const { trigger, el } = modelMenu
    if (!trigger.isConnected) { closeModelMenu(); return }
    if (!force && modelMenu.anchoredView === modelMenu.view) return
    const rect = trigger.getBoundingClientRect()
    const width = el.offsetWidth || (modelMenu.view === 'list' ? 224 : 236)
    const anchorRight = modelMenu.anchorRight ?? rect.right
    modelMenu.anchorRight = anchorRight
    const left = Math.max(12, Math.min(anchorRight - width, window.innerWidth - width - 12))
    const bottom = Math.max(12, window.innerHeight - rect.top + 8)
    el.style.left = `${Math.round(left)}px`
    el.style.bottom = `${Math.round(bottom)}px`
    modelMenu.anchoredView = modelMenu.view
  }

  function renderModelMenu() {
    if (!modelMenu) return
    const { dir, el, view } = modelMenu
    const state = dir.store.getSnapshot()
    const groups = orderProviders(state.groups || [])
    const current = state.pending || state.current
    let currentChoice = null
    for (const g of groups) {
      for (const m of g.models || []) {
        if (current && g.id === current.provider && m.id === current.model) {
          currentChoice = { group: g, model: m }
          break
        }
      }
      if (currentChoice) break
    }
    const reasoning = currentChoice?.model?.reasoning
    const efforts = reasoning
      ? [
        ...(reasoning.defaultEffort === undefined ? [{ id: undefined, name: '默认' }] : []),
        ...(reasoning.efforts || []).map(e => ({ id: e.id, name: e.name || e.id })),
      ]
      : []
    const effectiveEffort = current?.reasoningEffort ?? reasoning?.defaultEffort
    const activeEffortIdx = Math.max(0, efforts.findIndex(e => e.id === effectiveEffort))
    const activeEffort = efforts[activeEffortIdx]

    // In-place update for card view so the slider thumb & fill animate smoothly without DOM rebuild
    if (view === 'card' && modelMenu.cardRefs && modelMenu.cardRefs.effortCount === efforts.length) {
      const refs = modelMenu.cardRefs
      refs.currentChoice = currentChoice
      refs.reasoning = reasoning
      refs.efforts = efforts
      refs.effectiveEffort = effectiveEffort
      refs.activeEffortIdx = activeEffortIdx
      refs.boltBtn.disabled = efforts.length < 2 || !currentChoice
      refs.effortText.textContent = activeEffort ? activeEffort.name : (currentChoice ? '默认' : '未选择')
      refs.modelName.textContent = currentChoice ? currentChoice.model.name : '选择模型'
      if (refs.applyVisual && refs.slider?.dataset.dragging !== 'true') {
        refs.applyVisual(activeEffortIdx)
      }
      return
    }

    modelMenu.cardRefs = null
    el.innerHTML = ''
    el.className = `ut-model-popover ${view === 'list' ? 'ut-model-list' : 'ut-model-card'}`

    if (view === 'card') {
      const refs = {
        effortCount: efforts.length,
        currentChoice,
        reasoning,
        efforts,
        effectiveEffort,
        activeEffortIdx,
        applyVisual: null,
        slider: null,
      }
      const header = element('div', 'ut-mc-header')
      const boltBtn = element('button', 'ut-mc-icon-btn')
      boltBtn.type = 'button'
      boltBtn.title = '快速模式'
      boltBtn.setAttribute('aria-label', '快速模式')
      boltBtn.disabled = efforts.length < 2 || !currentChoice
      boltBtn.append(makeSvg('bolt'))
      boltBtn.addEventListener('click', () => {
        if (!refs.currentChoice || refs.efforts.length < 2) return
        const targetIdx = refs.activeEffortIdx === 0
          ? Math.min(modelMenu.prevEffortIdx ?? refs.efforts.length - 1, refs.efforts.length - 1)
          : 0
        if (refs.activeEffortIdx !== 0) modelMenu.prevEffortIdx = refs.activeEffortIdx
        const next = refs.efforts[targetIdx]
        refs.applyVisual?.(targetIdx)
        dir.select({
          provider: refs.currentChoice.group.id,
          model: refs.currentChoice.model.id,
          ...(next.id === undefined ? {} : { reasoningEffort: next.id }),
        })
      })

      const effortText = element('div', 'ut-mc-effort', activeEffort ? activeEffort.name : (currentChoice ? '默认' : '未选择'))

      const resetBtn = element('button', 'ut-mc-icon-btn')
      resetBtn.type = 'button'
      resetBtn.title = '恢复默认'
      resetBtn.setAttribute('aria-label', '恢复默认')
      resetBtn.append(makeSvg('reset'))
      resetBtn.addEventListener('click', () => {
        if (refs.currentChoice && refs.reasoning) {
          const defId = refs.reasoning.defaultEffort
          if (refs.effectiveEffort !== defId) {
            const defIdx = Math.max(0, refs.efforts.findIndex(e => e.id === defId))
            refs.applyVisual?.(defIdx)
            dir.select({
              provider: refs.currentChoice.group.id,
              model: refs.currentChoice.model.id,
              ...(defId === undefined ? {} : { reasoningEffort: defId }),
            })
            return
          }
        }
        dir.load().catch(() => {})
      })

      header.append(boltBtn, effortText, resetBtn)
      el.append(header)

      const modelRow = element('div', 'ut-mc-model-row')
      const modelBtn = element('button', 'ut-mc-model-btn')
      modelBtn.type = 'button'
      const modelName = element('span', 'ut-mc-model-name', currentChoice ? currentChoice.model.name : '选择模型')
      modelBtn.append(modelName, makeSvg('chevronRight'))
      modelBtn.addEventListener('click', () => {
        modelMenu.view = 'list'
        renderModelMenu()
      })
      modelRow.append(modelBtn)
      el.append(modelRow)

      refs.boltBtn = boltBtn
      refs.effortText = effortText
      refs.modelName = modelName
      modelMenu.cardRefs = refs

      if (efforts.length > 0) {
        const slider = element('div', 'ut-mc-slider')
        refs.slider = slider
        slider.setAttribute('role', 'slider')
        slider.setAttribute('aria-label', '推理强度')
        slider.setAttribute('aria-valuemin', '0')
        slider.setAttribute('aria-valuemax', String(Math.max(0, efforts.length - 1)))
        slider.setAttribute('aria-valuenow', String(activeEffortIdx))
        if (efforts.length === 1) slider.setAttribute('aria-disabled', 'true')

        const fill = element('div', 'ut-mc-fill')
        const dotsWrap = element('div', 'ut-mc-dots')
        const thumb = element('div', 'ut-mc-thumb')
        const dots = efforts.map(() => {
          const d = element('span', 'ut-mc-dot')
          dotsWrap.append(d)
          return d
        })
        slider.append(fill, dotsWrap, thumb)
        el.append(slider)

        const applyVisual = idx => {
          const count = refs.efforts.length
          const ratio = count <= 1 ? 1 : idx / (count - 1)
          const inset = 13
          const trackW = slider.clientWidth || 212
          const usable = Math.max(1, trackW - inset * 2)
          const centerX = inset + ratio * usable
          thumb.style.left = `${centerX}px`
          fill.style.width = `${Math.min(trackW, centerX + inset)}px`
          dots.forEach((dot, i) => {
            const r = count <= 1 ? 0.5 : i / (count - 1)
            dot.style.left = `${inset + r * usable}px`
            dot.dataset.active = String(i <= idx)
          })
          if (refs.efforts[idx]) effortText.textContent = refs.efforts[idx].name
          slider.setAttribute('aria-valuenow', String(idx))
        }
        refs.applyVisual = applyVisual

        const idxFromClientX = clientX => {
          const rect = slider.getBoundingClientRect()
          const inset = 13
          const usable = Math.max(1, rect.width - inset * 2)
          const t = Math.max(0, Math.min(1, (clientX - rect.left - inset) / usable))
          return refs.efforts.length <= 1 ? 0 : Math.round(t * (refs.efforts.length - 1))
        }

        applyVisual(activeEffortIdx)

        if (efforts.length > 1 && currentChoice) {
          let dragIdx = activeEffortIdx
          let moved = false
          slider.addEventListener('pointerdown', e => {
            e.preventDefault()
            slider.setPointerCapture(e.pointerId)
            dragIdx = idxFromClientX(e.clientX)
            moved = false
            applyVisual(dragIdx)
          })
          slider.addEventListener('pointermove', e => {
            if (!slider.hasPointerCapture(e.pointerId)) return
            if (!moved) {
              moved = true
              slider.dataset.dragging = 'true'
            }
            const nextIdx = idxFromClientX(e.clientX)
            if (nextIdx !== dragIdx) {
              dragIdx = nextIdx
              applyVisual(dragIdx)
            }
          })
          const finishDrag = e => {
            if (!slider.hasPointerCapture(e.pointerId) && slider.dataset.dragging !== 'true') return
            delete slider.dataset.dragging
            if (slider.hasPointerCapture(e.pointerId)) slider.releasePointerCapture(e.pointerId)
            const chosen = refs.efforts[dragIdx]
            if (chosen && chosen.id !== refs.effectiveEffort && refs.currentChoice) {
              dir.select({
                provider: refs.currentChoice.group.id,
                model: refs.currentChoice.model.id,
                ...(chosen.id === undefined ? {} : { reasoningEffort: chosen.id }),
              })
            }
          }
          slider.addEventListener('pointerup', finishDrag)
          slider.addEventListener('pointercancel', finishDrag)
        }
      } else {
        el.append(element('div', 'ut-mc-no-effort', state.status === 'loading' ? '加载中…' : '当前模型不支持推理强度调节'))
      }
    } else {
      el.append(element('div', 'ut-ml-title', '选择模型'))
      const nonEmptyGroups = groups.filter(g => (g.models || []).length > 0)
      if (nonEmptyGroups.length === 0) {
        el.append(element('div', 'ut-ml-empty', state.status === 'loading' ? '正在加载模型…' : '暂无可用模型'))
      } else {
        const showGroupHeaders = nonEmptyGroups.length > 1
        for (const group of nonEmptyGroups) {
          if (showGroupHeaders) {
            const label = group.id === 'deepseek-account' ? 'DeepSeek 账号' : group.name
            el.append(element('div', 'ut-ml-group-label', label))
          }
          for (const model of group.models) {
            const isSelected = Boolean(current && current.provider === group.id && current.model === model.id)
            const badgeText = resolveBadgeText(model.badge)
            const row = element('button', 'ut-ml-item')
            row.type = 'button'
            if (badgeText) row.dataset.hasSub = 'true'
            const textWrap = element('span', 'ut-ml-item-text')
            textWrap.append(element('span', 'ut-ml-item-name', model.name || model.id))
            if (badgeText) textWrap.append(element('span', 'ut-ml-item-sub', badgeText))
            row.append(textWrap)
            if (isSelected) row.append(makeSvg('check', 'ut-ml-check'))
            row.addEventListener('click', () => {
              const defEffort = model.reasoning?.defaultEffort
              dir.select({
                provider: group.id,
                model: model.id,
                ...(defEffort === undefined ? {} : { reasoningEffort: defEffort }),
              })
              modelMenu.view = 'card'
              renderModelMenu()
            })
            el.append(row)
          }
        }
      }
    }
    positionModelMenu()
  }

  function onDocMouseDown(e) {
    if (!modelMenu) return
    if (modelMenu.el.contains(e.target) || modelMenu.trigger.contains(e.target)) return
    closeModelMenu()
  }

  function onDocKeyDown(e) {
    if (!modelMenu) return
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      if (modelMenu.view === 'list') {
        modelMenu.view = 'card'
        renderModelMenu()
      } else {
        closeModelMenu()
      }
    }
  }

  function onDocClickCapture(e) {
    const trigger = e.target?.closest?.('[data-composer-card] button[aria-haspopup="menu"]:has([class*="_triggerLabel"])')
    if (!trigger) return
    if (modelMenu && modelMenu.trigger === trigger) {
      e.preventDefault()
      e.stopImmediatePropagation()
      closeModelMenu()
      return
    }
    const content = doc.querySelector(`${main} [data-conversation-content]`)
    const sessionId = content?.dataset.conversationSession
    const resolver = ctx.get('modelDirectories')
    if (!sessionId || !resolver) return
    let dir
    try { dir = resolver.directoryFor(sessionId) } catch { return }
    if (!dir) return

    e.preventDefault()
    e.stopImmediatePropagation()
    closeModelMenu()

    const el = element('div', 'ut-model-popover ut-model-card')
    el.dataset.ultraOwned = ''
    body.append(el)
    const snap = dir.store.getSnapshot()
    modelMenu = {
      trigger,
      dir,
      el,
      view: snap.current ? 'card' : 'list',
      prevEffortIdx: null,
      unsub: dir.store.subscribe(() => renderModelMenu()),
    }
    if (snap.status === 'idle' || !snap.groups?.length) dir.load().catch(() => {})
    doc.addEventListener('mousedown', onDocMouseDown, true)
    doc.addEventListener('keydown', onDocKeyDown, true)
    window.addEventListener('resize', positionModelMenu)
    renderModelMenu()
  }

  doc.addEventListener('click', onDocClickCapture, true)

  function syncThinking() {
    for (const host of doc.querySelectorAll('[data-chat-running] [class*="_runningContent"]')) {
      const raw = host.querySelector('[class*="_runningText"]')?.textContent || ''
      let secs = null
      const minMatch = raw.match(/(\d+)\s*(?:分|m)/i)
      const secMatch = raw.match(/(\d+)\s*(?:秒|s)/i)
      if (minMatch || secMatch) {
        secs = (minMatch ? Number(minMatch[1]) * 60 : 0) + (secMatch ? Number(secMatch[1]) : 0)
      }
      const label = secs != null ? `Thinking... ${secs} s` : 'Thinking...'
      let el = host.querySelector(':scope > .ut-thinking')
      if (!el) {
        el = element('span', 'ut-thinking', label)
        el.dataset.ultraOwned = ''
        host.append(el)
      } else if (el.textContent !== label) {
        el.textContent = label
      }
    }
  }
  const thinkingTimer = setInterval(syncThinking, 500)

  const structural = '[data-phase], [data-conversation-content], [data-conversation-header-leading], [data-conversation-tabs], [data-sidebar-toggle], [data-sidebar-workspace-header], [class*="_panelList"], [class*="_panelRow"], [class*="_heroWorkspaceRow"], [class*="_headline"], [class*="_brandIdentity"], [class*="_folder"], [data-chat-running]'
  const observer = new MutationObserver(records => {
    if (scheduled) return
    for (const record of records) {
      if (record.type === 'childList') {
        if (record.target.closest?.('[data-chat-flow], [contenteditable], [data-ultra-owned]')) continue
        const changes = [...record.addedNodes, ...record.removedNodes]
        if (!changes.some(n => n.nodeType === 1 && !n.hasAttribute('data-ultra-owned') &&
          (n.matches(structural) || n.querySelector(structural)))) continue
      }
      scheduled = requestAnimationFrame(() => { scheduled = 0; sync() })
      break
    }
  })
  observer.observe(body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-phase', 'data-conversation-session'] })
  sync()
  syncThinking()
  return () => {
    clearInterval(thinkingTimer)
    closeModelMenu()
    closeCtxPopover()
    closePinPopover()
    doc.removeEventListener('click', onDocClickCapture, true)
    observer.disconnect()
    cancelAnimationFrame(scheduled)
    for (const node of nodes.values()) node.remove()
    for (const el of doc.querySelectorAll('[data-ultra-owned]')) el.remove()
    for (const tab of doc.querySelectorAll('[data-ut-icon-tab]')) delete tab.dataset.utIconTab
    for (const el of doc.querySelectorAll('[data-ut-custom-icon]')) delete el.dataset.utCustomIcon
    for (const el of doc.querySelectorAll('[data-ut-folder]')) delete el.dataset.utFolder
    for (const el of doc.querySelectorAll('[data-ut-hidden]')) delete el.dataset.utHidden
    for (const el of doc.querySelectorAll('[data-ut-panel-key]')) delete el.dataset.utPanelKey
    style.remove()
    delete body.dataset.ultraTheme
    delete body.dataset.ultraMode
  }
}
