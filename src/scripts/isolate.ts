// Makes everything except `keep` inert, so focus and assistive technology stay inside it.
export function isolate(keep: Element): () => void {
  const inerted: Element[] = [];
  for (let node = keep; node !== document.body && node.parentElement; node = node.parentElement) {
    for (const sibling of node.parentElement.children) {
      if (sibling === node || sibling.tagName === 'SCRIPT' || sibling.hasAttribute('inert')) continue;
      sibling.setAttribute('inert', '');
      inerted.push(sibling);
    }
  }
  return () => inerted.forEach((element) => element.removeAttribute('inert'));
}
