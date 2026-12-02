export function createTextElement<K extends keyof HTMLElementTagNameMap>(
  tagName: K,
  value: string,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tagName);
  element.textContent = value;
  return element;
}