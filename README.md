# HTML Live Preview for Obsidian

Render HTML, CSS, SVG and interactive JavaScript **inside a Markdown note**. Drag to resize a diagram, open it fullscreen, then return to your notes without restarting the page.

[Download for desktop](https://github.com/iolucasluo/obsidian-html-live-preview/releases/latest) · [中文说明](#中文说明) · [Examples](examples.md)

## Try it

Paste this into a note in Live Preview, then move the cursor outside the block. In Reading view the same block renders in place. Choose **Run JavaScript** for this example.

````markdown
```html-pre
<button id="count">Clicked 0 times</button>
<script>
  const button = document.getElementById('count');
  let clicks = 0;
  button.onclick = () => button.textContent = 'Clicked ' + (++clicks) + ' times';
</script>
```
````

- **Insert HTML preview** in the command palette or editor context menu wraps a selection or inserts a sample. Ordinary `html` fences remain source code. The older `html-preview` alias also works.
- **Drag the bottom bar** horizontally or vertically. The size is saved locally by note path and trimmed block content. Identical blocks in one note share a size. Renaming the note or editing the HTML can reset it.
- **Wide** uses the available pane. **Auto fit** or a double-click on the handle returns to note width and automatic height.
- **Fullscreen** fills the Obsidian window. Use **Esc** or the exit button to return.

## Install

Download `main.js` and `manifest.json` from the same [release](https://github.com/iolucasluo/obsidian-html-live-preview/releases/latest). Put both in `.obsidian/plugins/inline-html-preview/` inside your vault. Reload Obsidian and enable **HTML Live Preview** under **Settings → Community plugins**. Desktop only. No build step or external dependencies.

## Security and limits

Static previews disable scripts. Interactive blocks require a user click once per note path and exact source per plugin session. Review the source first. The sandbox uses an opaque origin and restricts external resources, forms and navigation. It cannot prevent resource exhaustion. Do not run untrusted code.

Use self-contained inline scripts and styles. Remote libraries, network requests and vault-relative assets are unsupported. Interactive previews provide a small Storage-like API (`getItem`, `setItem`, `removeItem`, `clear`, `key`, `length`). Local values are saved on this device per note path and source. Session values disappear when the frame reloads. The limit is 65,536 serialized characters per store. Avoid storing secrets. No telemetry.

## 中文说明

在 Obsidian 的 Markdown 笔记中直接预览 HTML、CSS、SVG 和 JavaScript。下载同一版本的 `main.js` 与 `manifest.json`，放进仓库的 `.obsidian/plugins/inline-html-preview/` 目录，重载后在第三方插件中启用 **HTML Live Preview**。

使用 `html-pre` 代码块，或选中内容后右键选择「插入 HTML 预览」。普通 `html` 仍显示源码。含 JavaScript 的代码块需点击「运行交互」，请先确认代码可信。

拖动底栏调整宽高，双击底栏恢复自适应。尺寸按笔记路径和代码内容在本机保存。点击「全屏」放大，按 Esc 返回。仅支持桌面版，外部脚本和联网请求受限。

## Development

Run `npm ci` and `npm run build` from the repository root. The dependency-free build checks the syntax and version, then copies `src/main.js` to `main.js` without minification. Run `npm test` to check fence registration, script consent and insertion. Test both view modes with [examples.md](examples.md) before releasing. Licensed under MIT.

## Verify a release

This plugin ships readable source directly. The [provenance workflow](.github/workflows/attest.yml) builds and tests the tagged source, attests the generated files and checks published downloads against the build. After downloading the files, use the GitHub CLI in their directory.

```sh
gh attestation verify main.js --repo iolucasluo/obsidian-html-live-preview
gh attestation verify manifest.json --repo iolucasluo/obsidian-html-live-preview
```

For 1.3.0 the workflow runs from the default branch because the original tag predates the workflow. Later published releases run from their release tag.
