import { Check, Copy, ExternalLink, type IconNode, Monitor, Moon, Sun } from "lucide";
import { siGithub, siNpm } from "simple-icons";

const SVG_NS = "http://www.w3.org/2000/svg";

function createLucideIcon(nodes: IconNode, className: string): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.9");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", className);

  for (const [tag, attrs] of nodes) {
    const child = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attrs)) {
      child.setAttribute(key, String(value));
    }
    svg.appendChild(child);
  }
  return svg;
}

function createBrandIcon(pathData: string, className: string): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "currentColor");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", className);

  const path = document.createElementNS(SVG_NS, "path");
  path.setAttribute("d", pathData);
  svg.appendChild(path);
  return svg;
}

export const icons = {
  sun: (cls = "icon-sm") => createLucideIcon(Sun, cls),
  moon: (cls = "icon-sm") => createLucideIcon(Moon, cls),
  monitor: (cls = "icon-sm") => createLucideIcon(Monitor, cls),
  check: (cls = "icon-xs") => createLucideIcon(Check, cls),
  copy: (cls = "icon-xs") => createLucideIcon(Copy, cls),
  externalLink: (cls = "icon-xs") => createLucideIcon(ExternalLink, cls),
  github: (cls = "icon-md") => createBrandIcon(siGithub.path, cls),
  npm: (cls = "icon-lg") => createBrandIcon(siNpm.path, cls),
};
