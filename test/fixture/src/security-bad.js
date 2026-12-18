export function render(element, html) {
  element.innerHTML = html;
  return eval(html);
}
