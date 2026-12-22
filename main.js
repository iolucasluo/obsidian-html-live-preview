const { Plugin, MarkdownRenderChild } = require("obsidian");

const zh = /^zh/i.test(
  typeof navigator === "undefined" ? "en" : navigator.language,
);
const t = (en, cn) => (zh ? cn : en);
const example = `<section style="border:1px solid #14887c55;border-left:4px solid #14887c;padding:14px 18px;border-radius:9px">
  <strong style="color:#14887c">Progress · 75%</strong>
  <div style="margin:10px 0;background:#84949930;border-radius:5px">
    <div style="height:7px;width:75%;background:#14887c;border-radius:5px"></div>
  </div>
  <details><summary>Details</summary>3 of 4 tasks complete.</details>
</section>`;

function wrap(editor) {
  const selection = editor.getSelection();
  const fenced = selection
    .trim()
    .match(/^(`{3,}|~{3,})html(?:-pre(?:view)?)?\s*\n([\s\S]*?)\n\1$/i);
  const body = fenced ? fenced[2] : selection.trim() || example;
  const fence = "`".repeat(
    Math.max(3, ...(body.match(/`+/g) || []).map((s) => s.length + 1)),
  );
  const from = editor.getCursor("from"),
    to = editor.getCursor("to");
  const before = from.ch ? "\n\n" : "";
  const after = to.ch < editor.getLine(to.line).length ? "\n\n" : "\n";
  const output = before + fence + "html-pre\n" + body + "\n" + fence + after;
  editor.replaceSelection(output);
  editor.setCursor({ line: from.line + output.split("\n").length - 1, ch: 0 });
}

function panel(child, frame) {
  const el = child.containerEl,
    doc = el.ownerDocument,
    win = doc.defaultView;
  const box = doc.createElement("div"),
    bar = doc.createElement("div"),
    grip = doc.createElement("div");
  const holder = doc.createElement("div");
  const base =
    "box-sizing:border-box;display:flex;flex-direction:column;min-width:0;padding:0;color:var(--text-normal);background:var(--background-primary);border:1px solid var(--background-modifier-border);border-radius:8px;overflow:hidden;";
  const normal = base + "position:relative;width:100%;margin:0;";
  box.style.cssText = normal;
  bar.style.cssText =
    "display:flex;align-items:center;gap:6px;padding:4px 36px 4px 10px;background:var(--background-secondary);font:12px var(--font-interface);color:var(--text-muted);flex:none;user-select:none";
  const label = doc.createElement("span");
  label.textContent = "HTML";
  label.style.marginRight = "auto";
  bar.append(label);
  function button(name, action) {
    const b = doc.createElement("button");
    b.type = "button";
    b.textContent = name;
    b.style.cssText =
      "font-size:12px;height:25px;padding:0 9px;cursor:pointer;box-shadow:none";
    b.onclick = (e) => {
      e.preventDefault();
      action();
    };
    bar.append(b);
    return b;
  }
  let full = false,
    manual = 0,
    width = /<(?:!doctype html|html\b)/i.test(child.source) ? 10000 : 0,
    auto = 320,
    drag = null;
  const sizeKey =
    "inline-html-size:" +
    require("crypto")
      .createHash("sha256")
      .update(JSON.stringify([child.path, child.source.trim()]))
      .digest("hex");
  try {
    const raw = child.app.loadLocalStorage(sizeKey);
    const size = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (size && Number.isFinite(size.width) && Number.isFinite(size.height)) {
      width = Math.max(0, Math.min(10000, size.width));
      manual = size.height ? Math.min(3000, Math.max(90, size.height)) : 0;
    }
  } catch {}
  function remember() {
    try {
      child.app.saveLocalStorage(
        sizeKey,
        JSON.stringify({ width, height: manual }),
      );
    } catch {
      label.textContent = t("HTML · Size not saved", "HTML · 尺寸未保存");
    }
  }
  // Obsidian applies paint containment after mounting code block widgets.
  const changed = new Map();
  function restore() {
    for (const [node, properties] of changed) {
      for (const [key, value, priority] of properties)
        node.style.setProperty(key, value, priority);
    }
    changed.clear();
  }
  child.register(restore);
  const bounds = () =>
    el
      .closest(".cm-scroller,.markdown-preview-view,.view-content")
      ?.getBoundingClientRect() || { left: 0, right: win.innerWidth };
  function fit() {
    if (full) return;
    if (width) {
      for (
        let n = el;
        n &&
        !n.matches(".cm-scroller,.markdown-preview-view,.view-content,body");
        n = n.parentElement
      ) {
        const style = win.getComputedStyle(n);
        if (
          style.overflowX === "visible" &&
          !/paint|strict|content/.test(style.contain)
        )
          continue;
        if (!changed.has(n))
          changed.set(
            n,
            ["overflow-x", "overflow-y", "contain"].map((k) => [
              k,
              n.style.getPropertyValue(k),
              n.style.getPropertyPriority(k),
            ]),
          );
        n.style.setProperty("overflow", "visible", "important");
        n.style.setProperty("contain", "none", "important");
      }
    } else restore();
    wide.textContent = width ? t("Note width", "正文宽度") : t("Wide", "宽屏");
    const r = holder.getBoundingClientRect(),
      b = bounds();
    const max = Math.max(
      r.width,
      2 *
        Math.min(
          r.left + r.width / 2 - b.left,
          b.right - r.left - r.width / 2,
        ) -
        48,
    );
    const w = width
      ? Math.min(max, Math.max(Math.min(280, r.width), width))
      : r.width;
    box.style.width = width ? w + "px" : "100%";
    box.style.marginLeft = width ? (r.width - w) / 2 + "px" : "0";
    frame.style.height =
      (manual ||
        Math.min(auto, Math.max(260, Math.round(win.innerHeight * 0.63)))) +
      "px";
  }
  const wide = button(t("Wide", "宽屏"), () => {
    width = width ? 0 : 10000;
    fit();
    remember();
  });
  const reset = button(t("Auto fit", "自适应"), () => {
    width = manual = 0;
    fit();
    remember();
  });
  const toggle = button(t("⛶ Fullscreen", "⛶ 全屏"), () => switchMode(!full));
  function switchMode(next) {
    if (full === next) return;
    full = next;
    if (full) {
      holder.style.height = box.offsetHeight + "px";
      box.setAttribute("popover", "manual");
      box.style.cssText =
        base +
        "position:fixed;inset:0;margin:0;width:100vw;height:100vh;max-width:none;max-height:none;border:0;border-radius:0;";
      frame.style.height = "0";
      frame.style.flex = "1 1 0";
      frame.style.minHeight = "0";
      box.showPopover();
    } else {
      box.hidePopover();
      box.removeAttribute("popover");
      box.style.cssText = normal;
      holder.style.height = "";
      frame.style.flex = "none";
      fit();
    }
    toggle.textContent = full
      ? t("Exit fullscreen  Esc", "退出全屏  Esc")
      : t("⛶ Fullscreen", "⛶ 全屏");
    wide.style.display =
      reset.style.display =
      grip.style.display =
        full ? "none" : "flex";
  }
  grip.textContent = "━  ━  ━";
  grip.title = t(
    "Drag to resize. Double-click to reset.",
    "上下拖动调整高度，左右拖动调整宽度，双击恢复自适应",
  );
  grip.style.cssText =
    "display:flex;align-items:center;justify-content:center;height:18px;flex:none;cursor:nwse-resize;touch-action:none;user-select:none;font:10px monospace;color:var(--text-muted);background:var(--background-secondary)";
  grip.onpointerdown = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    grip.setPointerCapture(e.pointerId);
    drag = {
      x: e.clientX,
      y: e.clientY,
      w: box.offsetWidth,
      h: frame.offsetHeight,
    };
    frame.style.pointerEvents = "none";
  };
  let saveTimer;
  child.register(() => {
    if (saveTimer) {
      win.clearTimeout(saveTimer);
      remember();
    }
  });
  grip.onpointermove = (e) => {
    if (!drag) return;
    if (Math.abs(e.clientX - drag.x) > 3)
      width = Math.max(280, drag.w + 2 * (e.clientX - drag.x));
    manual = Math.min(3000, Math.max(90, drag.h + e.clientY - drag.y));
    fit();
    win.clearTimeout(saveTimer);
    saveTimer = win.setTimeout(() => {
      saveTimer = null;
      remember();
    }, 150);
  };
  grip.onpointerup = (e) => {
    grip.onpointermove(e);
    remember();
  };
  grip.onlostpointercapture = () => {
    if (drag) remember();
    drag = null;
    frame.style.pointerEvents = "";
  };
  grip.ondblclick = () => {
    manual = width = 0;
    fit();
    remember();
  };
  for (const event of ["pointerdown", "mousedown", "click", "dblclick"])
    box.addEventListener(event, (e) => e.stopPropagation());
  const esc = (e) => {
    if (full && e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      switchMode(false);
    }
  };
  child.registerDomEvent(win, "keydown", esc, true);
  child.registerDomEvent(win, "message", (e) => {
    if (e.source === frame.contentWindow && e.data?.previewEscape)
      switchMode(false);
  });
  child.registerDomEvent(win, "resize", fit);
  const observer = new win.ResizeObserver(fit);
  observer.observe(holder);
  for (const delay of [50, 300, 1000]) {
    const t = win.setTimeout(fit, delay);
    child.register(() => win.clearTimeout(t));
  }
  const pane = el.closest(".cm-scroller,.markdown-preview-view");
  if (pane) observer.observe(pane);
  box.append(bar, frame, grip);
  holder.append(box);
  el.append(holder);
  child.register(() => {
    observer.disconnect();
    holder.remove();
  });
  fit();
  return (h) => {
    auto = Math.max(32, h);
    fit();
  };
}

class Preview extends MarkdownRenderChild {
  constructor(el, source, app, path) {
    super(el);
    this.source = source;
    this.app = app;
    this.path = path;
  }
  onload() {
    const el = this.containerEl,
      doc = el.ownerDocument,
      win = doc.defaultView;
    const frame = doc.createElement("iframe");
    frame.setAttribute("sandbox", "allow-same-origin");
    frame.referrerPolicy = "no-referrer";
    frame.title = t("HTML preview", "HTML 预览");
    frame.style.cssText =
      "display:block;width:100%;height:40px;border:0;margin:0;background:transparent;";
    const policy =
      "default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; connect-src 'none'";
    const template = doc.createElement("template");
    template.innerHTML = this.source;
    const fragment = template.content;
    fragment
      .querySelectorAll(
        "script,iframe,frame,frameset,object,embed,applet,base,link,meta,title,portal,webview,template,animate,animateMotion,animateTransform,set,foreignObject",
      )
      .forEach((x) => x.remove());
    for (const node of fragment.querySelectorAll("*")) {
      for (const a of Array.from(node.attributes)) {
        const k = a.localName.toLowerCase();
        if (
          k.startsWith("on") ||
          [
            "srcset",
            "action",
            "formaction",
            "autofocus",
            "ping",
            "target",
            "download",
          ].includes(k) ||
          (k === "href" && !a.value.startsWith("#")) ||
          (k === "src" && !/^data:image\//i.test(a.value))
        )
          node.removeAttributeNode(a);
      }
    }
    let observer,
      raf,
      disposed = false;
    const theme = () => {
      const root = frame.contentDocument?.documentElement;
      if (!root) return;
      const css = win.getComputedStyle(el);
      root.style.color = css.color;
      root.style.fontFamily = css.fontFamily;
      root.style.fontSize = css.fontSize;
      root.style.colorScheme = doc.body.classList.contains("theme-dark")
        ? "dark"
        : "light";
    };
    const resize = () => {
      if (disposed) return;
      win.cancelAnimationFrame(raf);
      raf = win.requestAnimationFrame(() => {
        const body = frame.contentDocument?.body;
        if (!body || disposed) return;
        const height = Math.min(
          1600,
          Math.max(
            32,
            Math.ceil(body.getBoundingClientRect().height),
            body.scrollHeight,
          ) + 2,
        );
        setHeight(height);
      });
    };
    frame.onload = () => {
      if (disposed) return;
      const inner = frame.contentDocument;
      if (!inner?.body) return;
      theme();
      observer?.disconnect();
      observer = new win.ResizeObserver(resize);
      observer.observe(inner.body);
      inner.addEventListener("load", resize, true);
      inner.addEventListener(
        "click",
        (e) => {
          if (e.target.closest?.("a,area")) e.preventDefault();
        },
        true,
      );
      resize();
    };
    const changes = new win.MutationObserver(() => {
      theme();
      resize();
    });
    changes.observe(doc.body, { attributes: true, attributeFilter: ["class"] });
    this.register(() => {
      disposed = true;
      changes.disconnect();
      observer?.disconnect();
      win.cancelAnimationFrame(raf);
      frame.onload = null;
      frame.remove();
    });
    frame.srcdoc =
      '<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' +
      policy +
      '"><style>html,body{margin:0;padding:0;background:transparent}body{display:flow-root;line-height:1.55;overflow-wrap:anywhere}*{box-sizing:border-box}img,svg{max-width:100%}summary{cursor:pointer}body>:first-child{margin-top:0}body>:last-child{margin-bottom:0}</style></head><body>' +
      template.innerHTML +
      "</body></html>";
    const setHeight = panel(this, frame);
    frame.addEventListener("load", () =>
      frame.contentDocument?.addEventListener("keydown", (e) => {
        if (e.key === "Escape")
          win.dispatchEvent(
            new win.KeyboardEvent("keydown", { key: "Escape" }),
          );
      }),
    );
  }
}

function bridge(initial) {
  const send = (data) => parent.postMessage(data, "*");
  function storage(entries, persist) {
    const values = new Map(entries);
    function commit(next) {
      const data = JSON.stringify([...next]);
      if (data.length > 65536)
        throw new DOMException("Preview storage limit", "QuotaExceededError");
      values.clear();
      for (const [k, v] of next) values.set(k, v);
      if (persist) send({ previewStorage: data });
    }
    return {
      get length() {
        return values.size;
      },
      key(i) {
        return [...values.keys()][Number(i) >>> 0] ?? null;
      },
      getItem(k) {
        return values.get(String(k)) ?? null;
      },
      setItem(k, v) {
        commit(new Map(values).set(String(k), String(v)));
      },
      removeItem(k) {
        const next = new Map(values);
        if (next.delete(String(k))) commit(next);
      },
      clear() {
        commit(new Map());
      },
    };
  }
  Object.defineProperty(window, "localStorage", {
    value: storage(initial, true),
  });
  Object.defineProperty(window, "sessionStorage", {
    value: storage([], false),
  });
  window.navigation?.addEventListener("navigate", (e) => {
    if (e.cancelable && !e.hashChange) e.preventDefault();
  });
  addEventListener(
    "click",
    (e) => {
      const a = e.target.closest?.("a,area");
      if (!a) return;
      const href = a.getAttribute("href");
      if (!href) return;
      e.preventDefault();
      if (!href.startsWith("#")) return;
      let id = href.slice(1);
      try {
        id = decodeURIComponent(id);
      } catch {}
      const target =
        document.getElementById(id) || document.getElementsByName(id)[0];
      if (!id || (id === "top" && !target)) {
        window.scrollTo(0, 0);
        return;
      }
      if (!target) return;
      const top = [
        ...document.querySelectorAll('header,nav,[role="banner"]'),
      ].reduce((h, node) => {
        const style = getComputedStyle(node);
        return /sticky|fixed/.test(style.position) && style.top !== "auto"
          ? Math.max(h, node.offsetHeight)
          : h;
      }, 0);
      window.scrollTo({
        top: target.getBoundingClientRect().top + scrollY - top - 8,
        behavior: "instant",
      });
    },
    true,
  );
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") send({ previewEscape: true });
  });
  addEventListener("error", (e) => {
    if (e.message) send({ error: e.message });
  });
  addEventListener("unhandledrejection", (e) =>
    send({ error: String(e.reason) }),
  );
  addEventListener("DOMContentLoaded", () => {
    const fit = () =>
      send({
        height: Math.ceil(
          Math.max(
            document.body.getBoundingClientRect().height,
            document.body.scrollHeight,
          ),
        ),
      });
    new ResizeObserver(fit).observe(document.body);
    fit();
  });
}
class Interactive extends MarkdownRenderChild {
  constructor(el, source, app, path) {
    super(el);
    this.source = source;
    this.app = app;
    this.path = path;
  }
  onload() {
    this.disposed = false;
    this.register(() => {
      this.disposed = true;
    });
    this.render().catch((err) => {
      if (!this.disposed) this.containerEl.textContent = String(err);
    });
  }
  async render() {
    const bytes = new TextEncoder().encode(
      JSON.stringify([this.path, this.source]),
    );
    const hash = await crypto.subtle.digest("SHA-256", bytes);
    if (this.disposed) return;
    const key =
      "inline-html-preview:" +
      Array.from(new Uint8Array(hash), (b) =>
        b.toString(16).padStart(2, "0"),
      ).join("");
    function valid(s) {
      if (typeof s !== "string" || s.length > 65536) return false;
      try {
        const entries = JSON.parse(s);
        return (
          Array.isArray(entries) &&
          entries.every(
            (p) =>
              Array.isArray(p) &&
              p.length === 2 &&
              p.every((v) => typeof v === "string"),
          )
        );
      } catch {
        return false;
      }
    }
    let saved;
    try {
      saved = this.app.loadLocalStorage(key);
    } catch {}
    const initial = valid(saved)
      ? JSON.stringify(JSON.parse(saved)).replace(/</g, "\\u003c")
      : "[]";
    const el = this.containerEl,
      doc = el.ownerDocument,
      win = doc.defaultView;
    const frame = doc.createElement("iframe"),
      error = doc.createElement("small");
    frame.setAttribute("sandbox", "allow-scripts");
    frame.referrerPolicy = "no-referrer";
    frame.title = t("Interactive HTML preview", "HTML 交互预览");
    frame.style.cssText =
      "display:block;width:100%;height:320px;border:0;margin:0;background:transparent";
    const scheme = doc.body.classList.contains("theme-dark") ? "dark" : "light";
    const policy =
      "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; base-uri 'none'; form-action 'none'; frame-src 'none'; worker-src 'none'; connect-src 'none'; object-src 'none'";
    const css =
      "html{color-scheme:" +
      scheme +
      ";color:" +
      win.getComputedStyle(el).color +
      ";font:16px system-ui}body{margin:0;display:flow-root;line-height:1.55;overflow-wrap:anywhere}*{box-sizing:border-box}img,svg{max-width:100%}button,summary{cursor:pointer}";
    const receive = (e) => {
      if (e.source !== frame.contentWindow || e.origin !== "null") return;
      if (valid(e.data?.previewStorage)) {
        try {
          this.app.saveLocalStorage(key, e.data.previewStorage);
        } catch {
          error.textContent = t(
            "Could not save preview data",
            "预览数据无法保存",
          );
        }
        return;
      }
      if (Number.isFinite(e.data?.height)) {
        const h = Math.max(32, Math.min(1600, e.data.height));
        setHeight(h);
      }
      if (typeof e.data?.error === "string") {
        error.style.color = "var(--text-error)";
        error.textContent = "JavaScript · " + e.data.error.slice(0, 240);
      }
    };
    this.registerDomEvent(win, "message", receive);
    this.register(() => {
      frame.remove();
      error.remove();
    });
    const head =
      '<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' +
      policy +
      '"><meta name="referrer" content="no-referrer"><style>' +
      css +
      "</style><script>(" +
      bridge.toString() +
      ")(" +
      initial +
      ")</script>";
    frame.srcdoc =
      "<!doctype html>" +
      head +
      this.source.replace(/^\s*<!doctype html>/i, "");
    const setHeight = panel(this, frame);
    el.append(error);
  }
}
module.exports = class InlineHTML extends Plugin {
  onload() {
    const trusted = new Set();
    for (const lang of ["html-preview", "html-pre"]) {
      this.registerMarkdownCodeBlockProcessor(lang, (source, el, ctx) => {
        const Renderer = /<script\b|\son[\w-]+\s*=/i.test(source)
          ? Interactive
          : Preview;
        const render = () =>
          ctx.addChild(new Renderer(el, source, this.app, ctx.sourcePath));
        if (Renderer === Preview) {
          render();
          return;
        }
        const id = require("crypto")
          .createHash("sha256")
          .update(JSON.stringify([ctx.sourcePath, source]))
          .digest("hex");
        if (trusted.has(id)) {
          render();
          return;
        }
        const run = el.createEl("button", {
          text: t("Run JavaScript", "运行交互"),
        });
        const hint = el.createEl("small", {
          text: t(" Only run code you trust.", " 仅运行你信任的代码。"),
        });
        run.onclick = (e) => {
          e.stopPropagation();
          if (!e.isTrusted) return;
          trusted.add(id);
          run.remove();
          hint.remove();
          render();
        };
      });
    }
    this.addCommand({
      id: "insert",
      name: t("Insert HTML preview", "插入 HTML 预览"),
      editorCallback: wrap,
    });
    this.registerEvent(
      this.app.workspace.on("editor-menu", (menu, editor) => {
        menu.addItem((item) =>
          item
            .setTitle(t("Insert HTML preview", "插入 HTML 预览"))
            .setIcon("code-xml")
            .onClick(() => wrap(editor)),
        );
      }),
    );
  }
};
