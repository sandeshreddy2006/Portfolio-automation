import { createElement, type ComponentType } from "react";
import type { PortfolioContent } from "@/lib/portfolio";
import { NeonBoulevard } from "./neon-boulevard";
import { ElasticPersona } from "./elastic-persona";
import { SpiralStudio } from "./spiral-studio";
import { EmberDragon } from "./ember-dragon";
import { Aurora } from "./aurora";
import { Arsenal } from "./arsenal";
import { AstralNexus } from "./astral-nexus";
import { Bento } from "./bento";
import { Blocky } from "./blocky";
import { Cinema } from "./cinema";
import { Brutalist } from "./brutalist";
import { Desktop } from "./desktop";
import { Editorial } from "./editorial";
import { templateInfo, type TemplateInfo } from "./meta";
import { Storefront } from "./storefront";
import { TrainerJournal } from "./trainer-journal";
import { Terminal } from "./terminal";
import { ColorTheme } from "./color-theme";

export type TemplateMeta = TemplateInfo & {
  Component: ComponentType<{ content: PortfolioContent; resumeHref?: string; portfolioKey?: string }>;
};

const components: Record<string, TemplateMeta["Component"]> = {
  "neon-boulevard": NeonBoulevard,
  "elastic-persona": ElasticPersona,
  "spiral-studio": SpiralStudio,
  "ember-dragon": EmberDragon,
  arsenal: Arsenal,
  editorial: Editorial,
  terminal: Terminal,
  bento: Bento,
  brutalist: Brutalist,
  blocky: Blocky,
  aurora: Aurora,
  "astral-nexus": AstralNexus,
  storefront: Storefront,
  cinema: Cinema,
  desktop: Desktop,
  "trainer-journal": TrainerJournal,
};

const allTemplates: TemplateMeta[] = templateInfo.map((info) => {
  const Component = components[info.id];
  return {
    ...info,
    Component: function ThemedTemplate(props) {
      return createElement(ColorTheme, { content: props.content }, createElement(Component, props));
    },
  };
});

export const templates = allTemplates.filter((template) => !template.adminOnly);

export function getTemplate(id: string): TemplateMeta | undefined {
  return allTemplates.find((template) => template.id === id);
}
