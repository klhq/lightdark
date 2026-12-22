import { createElement, type ReactElement } from "react";
import { getThemeScript, type ThemeScriptOptions } from "../core/script.js";

export interface ThemeScriptProps extends ThemeScriptOptions {
  /** Nonce for inline script CSP. */
  nonce?: string;
}

/**
 * React component that renders a `<script>` tag with the FOUC prevention
 * script using `dangerouslySetInnerHTML`.
 */
export function ThemeScript(props: ThemeScriptProps): ReactElement {
  const { nonce, ...scriptProps } = props;

  return createElement("script", {
    nonce,
    dangerouslySetInnerHTML: {
      __html: getThemeScript(scriptProps),
    },
  });
}
