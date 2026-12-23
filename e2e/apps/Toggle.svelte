<script>
  import { label, next, record } from "./shared.js";
  const { theme } = $props();
  const resolvedMode = $derived($theme.resolvedMode);
  $effect(() => record(resolvedMode));
</script>

<button type="button" title={$theme.mode} onclick={() => theme.setMode(next(resolvedMode))}>{label($theme.mode, resolvedMode, $theme.theme)}</button>
