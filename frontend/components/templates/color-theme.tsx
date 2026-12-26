import type { ReactNode } from "react";
import type { PortfolioContent } from "@/lib/portfolio";
import {elementColorCss} from "@/lib/element-colors";
import { colorStyle } from "@/lib/template-colors";

/** Inline custom properties survive server rendering, custom-domain routing, and static export. */
export function ColorTheme({ content, children }: { content: PortfolioContent; children?: ReactNode }) {
  return <div data-template-theme={content.template_id} style={{ display: "contents", ...colorStyle(content.template_id, content.colors) }}><style data-element-colors>{elementColorCss(content.template_id,content.element_colors)}</style>{children}</div>;
}
