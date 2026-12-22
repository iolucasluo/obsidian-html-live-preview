# HTML Live Preview examples

## Expand a status card

```html-pre
<details style="border-left:4px solid teal;padding:12px">
  <summary>Release checklist · 2/3</summary>
  <progress value="2" max="3"></progress>
  <p>Documentation and tests complete. Publish next.</p>
</details>
```

## Adjust an SVG chart

```html-pre
<label>Progress <input type="range" min="0" max="100" value="65"></label>
<output></output>
<svg viewBox="0 0 400 24" width="100%">
  <rect width="400" height="24" rx="6" fill="#8796aa33"/>
  <rect id="bar" height="24" rx="6" fill="#14887c"/>
</svg>
<script>
  const input = document.querySelector('input');
  input.value = localStorage.getItem('value') ?? '65';
  function update() {
    document.querySelector('output').textContent = input.value + '%';
    document.querySelector('#bar').setAttribute('width', input.value * 4);
    localStorage.setItem('value', input.value);
  }
  input.oninput = update;
  update();
</script>
```
