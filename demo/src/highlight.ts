const TOKEN_RE =
  /(<!--[\s\S]*?-->)|(\/\/[^\n]*)|(^---$)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(<\/?)([A-Za-z][\w-]*)|\b([a-zA-Z_][\w:-]*)(?==(?![=>]))|\b(import|from|export|default|function|return|const|let|var|as|void|new|type|interface|true|false|null|undefined)\b|\b([a-z_$][\w$]*)(?=\s*\()|\b(\d+(?:\.\d+)?)\b|\b([A-Z][\w$]*)\b/gm;

function appendSpan(frag: DocumentFragment, kind: string, text: string): void {
  const span = document.createElement("span");
  span.className = `tok-${kind}`;
  span.textContent = text;
  frag.appendChild(span);
}

export function highlightToFragment(code: string): DocumentFragment {
  const frag = document.createDocumentFragment();
  let lastIndex = 0;

  for (const match of code.matchAll(TOKEN_RE)) {
    const index = match.index ?? 0;
    if (index > lastIndex) {
      frag.appendChild(document.createTextNode(code.slice(lastIndex, index)));
    }

    if (match[1]) {
      appendSpan(frag, "comment", match[1]);
    } else if (match[2]) {
      appendSpan(frag, "comment", match[2]);
    } else if (match[3]) {
      appendSpan(frag, "fence", match[3]);
    } else if (match[4]) {
      appendSpan(frag, "string", match[4]);
    } else if (match[5] && match[6]) {
      frag.appendChild(document.createTextNode(match[5]));
      appendSpan(frag, /^[A-Z]/.test(match[6]) ? "type" : "tag", match[6]);
    } else if (match[7]) {
      appendSpan(frag, "attr", match[7]);
    } else if (match[8]) {
      appendSpan(frag, "keyword", match[8]);
    } else if (match[9]) {
      appendSpan(frag, "fn", match[9]);
    } else if (match[10]) {
      appendSpan(frag, "number", match[10]);
    } else if (match[11]) {
      appendSpan(frag, "type", match[11]);
    }

    lastIndex = index + match[0].length;
  }

  if (lastIndex < code.length) {
    frag.appendChild(document.createTextNode(code.slice(lastIndex)));
  }

  return frag;
}
