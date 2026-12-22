const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const source = fs.readFileSync(__dirname + "/main.js", "utf8");
function setup() {
  const mod = {};
  vm.runInNewContext(source, {
    module: mod,
    require: (id) =>
      id === "obsidian"
        ? { Plugin: class {}, MarkdownRenderChild: class {} }
        : require(id),
  });
  const plugin = new mod.exports();
  const processors = {};
  plugin.app = { workspace: { on() {} } };
  plugin.registerEvent = () => {};
  plugin.registerMarkdownCodeBlockProcessor = (id, fn) => (processors[id] = fn);
  plugin.addCommand = (c) => (plugin.insert = c.editorCallback);
  plugin.onload();
  return { processors, plugin };
}
test("only preview fences register and static HTML renders directly", () => {
  const { processors } = setup();
  assert.deepEqual(Object.keys(processors).sort(), [
    "html-pre",
    "html-preview",
  ]);
  processors["html-pre"](
    "<b>OK</b>",
    {},
    { addChild: (c) => assert.equal(c.constructor.name, "Preview") },
  );
});
test("interactive previews require a real click per source, path and session", () => {
  const { processors } = setup();
  const render = (html, path = "a.md") => {
    const controls = [];
    let count = 0;
    processors["html-pre"](
      html,
      {
        createEl() {
          const el = { remove() {} };
          controls.push(el);
          return el;
        },
      },
      {
        sourcePath: path,
        addChild() {
          count++;
        },
      },
    );
    return { controls, count: () => count };
  };
  const html = '<button onclick="go()">Run</button>';
  const r = render(html);
  assert.equal(r.count(), 0);
  for (const trusted of [false, true]) {
    r.controls[0].onclick({ isTrusted: trusted, stopPropagation() {} });
    assert.equal(r.count(), Number(trusted));
  }
  assert.equal(render(html).count(), 1);
  assert.equal(render(html, "b.md").count(), 0);
  assert.equal(render("<script>go()</script>").count(), 0);
  assert.equal(render(html + " ").count(), 0);
});
test("wraps existing html fences without nesting", () => {
  let result;
  setup().plugin.insert({
    getSelection: () => "```html\n<b>hi</b>\n```",
    getCursor: () => ({ line: 0, ch: 0 }),
    getLine: () => "",
    replaceSelection: (s) => (result = s),
    setCursor() {},
  });
  assert.equal(result, "```html-pre\n<b>hi</b>\n```\n");
});
