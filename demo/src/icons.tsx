import type { SVGProps } from "react";
import { siGithub, siNpm } from "simple-icons";

export {
  Check as CheckIcon,
  Copy as CopyIcon,
  ExternalLink as ExternalLinkIcon,
  Monitor as MonitorIcon,
  Moon as MoonIcon,
  Sun as SunIcon,
} from "lucide-react";

type IconProps = SVGProps<SVGSVGElement>;

export function GitHubIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d={siGithub.path} />
    </svg>
  );
}

export function NpmIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d={siNpm.path} />
    </svg>
  );
}
