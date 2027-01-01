export function findPart(container: Element, selector: string): Element {
  const part = container.querySelector(selector)
  if (!part) {
    throw new Error(`Nothing on the pitch matches ${selector}`)
  }
  return part
}
