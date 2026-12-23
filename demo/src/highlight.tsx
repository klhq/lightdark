import type { ReactNode } from "react";

type TokenKind =
  | "comment"
  | "string"
  | "keyword"
  | "tag"
  | "attr"
  | "fn"
  | "type"
  | "number"
  | "fence";

interface Token {
  kind: TokenKind | "plain";
  value: string;
}

const TOKEN_RE =
  /(<!--[\s\S]*?-->)|(\/\/[^\n]*)|(^---$)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(<\/?)([A-Za-z][\w-]*)|\b([a-zA-Z_][\w:-]*)(?==(?![=>]))|\b(import|from|export|default|function|return|const|let|var|as|void|new|type|interface|true|false|null|undefined)\b|\b([a-z_$][\w$]*)(?=\s*\()|\b(\d+(?:\.\d+)?)\b|\b([A-Z][\w$]*)\b/gm;

function tokenize(code: string): Token[] {
  const tokens: Token[] = [];
  let lastIndex = 0;

  for (const match of code.matchAll(TOKEN_RE)) {
    const index = match.index ?? 0;
    if (index > lastIndex) {
      tokens.push({ kind: "plain", value: code.slice(lastIndex, index) });
    }

    if (match[1]) {
      tokens.push({ kind: "comment", value: match[1] });
    } else if (match[2]) {
      tokens.push({ kind: "comment", value: match[2] });
    } else if (match[3]) {
      tokens.push({ kind: "fence", value: match[3] });
    } else if (match[4]) {
      tokens.push({ kind: "string", value: match[4] });
    } else if (match[5] && match[6]) {
      tokens.push({ kind: "plain", value: match[5] });
      const tagName = match[6];
      tokens.push({
        kind: /^[A-Z]/.test(tagName) ? "type" : "tag",
        value: tagName,
      });
    } else if (match[7]) {
      tokens.push({ kind: "attr", value: match[7] });
    } else if (match[8]) {
      tokens.push({ kind: "keyword", value: match[8] });
    } else if (match[9]) {
      tokens.push({ kind: "fn", value: match[9] });
    } else if (match[10]) {
      tokens.push({ kind: "number", value: match[10] });
    } else if (match[11]) {
      tokens.push({ kind: "type", value: match[11] });
    }

    lastIndex = index + match[0].length;
  }

  if (lastIndex < code.length) {
    tokens.push({ kind: "plain", value: code.slice(lastIndex) });
  }

  return tokens;
}

export function HighlightedCode({ code }: { code: string }): ReactNode {
  const tokens = tokenize(code);
  return (
    <>
      {tokens.map((token, idx) =>
        token.kind === "plain" ? (
          token.value
        ) : (
          <span key={idx} className={`tok-${token.kind}`}>
            {token.value}
          </span>
        ),
      )}
    </>
  );
}
