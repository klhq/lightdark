<script>
  // Legacy syntax on purpose: the same file has to compile in Svelte 4 and 5.
  import { label, next, record } from "./shared.js";
  export let theme;
  $: resolvedMode = $theme.resolvedMode;
  $: record(resolvedMode);
</script>

<button type="button" title={$theme.mode} on:click={() => theme.setMode(next(resolvedMode))}>{label($theme.mode, resolvedMode, $theme.theme)}</button>
