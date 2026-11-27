export interface XmlElement {
  name: string;
  attributes: Record<string, string>;
  children: XmlElement[];
}

const NAME = '[A-Za-z_][\\w.:-]*';
const TAG = new RegExp(`^<(/?)(${NAME})((?:\\s+${NAME}\\s*=\\s*"[^"<&]*")*)\\s*(/?)>`);
const ATTR = new RegExp(`(${NAME})\\s*=\\s*"([^"<&]*)"`, 'g');

/**
 * Strict parser for the generator's subset of XML (elements, double-quoted attributes, no text, comments or
 * entities). Throws on anything malformed: unbalanced or mismatched tags, duplicate attributes, stray text.
 */
export function parseXml(source: string): XmlElement {
  const stack: XmlElement[] = [];
  let root: XmlElement | undefined;
  let rest = source;
  while (rest.length > 0) {
    const match = TAG.exec(rest);
    if (!match) {
      throw new Error(`Malformed XML near: ${rest.slice(0, 40)}`);
    }
    const [whole, closing, name = '', attrText = '', selfClosing] = match;
    rest = rest.slice(whole.length);
    if (closing) {
      const open = stack.pop();
      if (!open || open.name !== name || attrText || selfClosing) {
        throw new Error(`Mismatched closing tag </${name}>`);
      }
      continue;
    }
    const attributes: Record<string, string> = {};
    for (const [, key = '', value = ''] of attrText.matchAll(ATTR)) {
      if (key in attributes) throw new Error(`Duplicate attribute ${key}`);
      attributes[key] = value;
    }
    const element: XmlElement = { name, attributes, children: [] };
    const parent = stack[stack.length - 1];
    if (parent) {
      parent.children.push(element);
    } else if (root) {
      throw new Error('More than one root element');
    } else {
      root = element;
    }
    if (!selfClosing) stack.push(element);
  }
  if (!root || stack.length > 0) {
    throw new Error('Unclosed elements');
  }
  return root;
}

export function allElements(element: XmlElement): XmlElement[] {
  return [element, ...element.children.flatMap(allElements)];
}
