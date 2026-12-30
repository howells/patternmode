import type { Metadata } from "next";
import Link from "next/link";

import { CatalogueBento } from "@/components/catalogue-bento";
import { CopyCommand } from "@/components/copy-command";
import { HeroSheet } from "@/components/hero-sheet";
import { HomePane } from "@/components/home-pane";
import { SiteFooter } from "@/components/site-footer";
import { FLAGSHIP_TILES } from "@/lib/bento";
import { catalogue } from "@/lib/catalogue";
import { readTokenSwatches } from "@/lib/theme-tokens";
import type { TokenSwatch } from "@/lib/theme-tokens";

import "./home.css";

export const metadata: Metadata = {
  description:
    "A warm theme for shadcn, and the parts it doesn’t ship. Daniel Howells’s interface library: one theme and small React packages.",
  title: "Patternmode",
};

const THEME_COMMAND = "npx shadcn add https://patternmode.com/r/theme.json";

const FACES = [
  {
    className: "face-serif",
    glyph: "Aa",
    name: "Hedvig Letters Serif",
    note: "Marketing hero and display only. Never in UI.",
  },
  {
    className: "face-sans",
    glyph: "Aa",
    name: "Inter",
    note: "Everything you work in: titles, figures, rows and labels.",
  },
  {
    className: "face-mono",
    glyph: "01",
    name: "Geist Mono",
    note: "Modifiers for identifiers and code, x-height matched.",
  },
];

const TYPE_ROLES = [
  { role: "type-hero", sample: "Patternmode", spec: "Hedvig 44–64" },
  {
    role: "type-display",
    sample: "Sheets that stack and step back",
    spec: "Hedvig 32–40",
  },
  {
    role: "type-heading",
    sample: "The garden room",
    spec: "Inter 22 / 28, weight 550",
  },
  {
    role: "type-figure",
    sample: "£148,920",
    spec: "Inter 26 / 32, weight 500",
  },
  {
    role: "type-section",
    sample: "Install the theme",
    spec: "Inter 15 / 22, weight 500",
  },
  {
    role: "type-body",
    sample:
      "Paragraphs, descriptions and comments. Muted colour carries hierarchy after the role is chosen.",
    spec: "Inter 14 / 22, weight 450",
  },
  {
    role: "type-strong",
    sample: "View titles, group headers and actions",
    spec: "Inter 13 / 20, weight 500",
  },
  {
    role: "type-row",
    sample: "Rows, navigation and fields: the working size",
    spec: "Inter 13 / 20, weight 450",
  },
  {
    role: "type-label",
    sample: "Updated 14 minutes ago",
    spec: "Inter 12 / 16, weight 450",
  },
  {
    role: "type-row type-mono",
    sample: "#315C4B",
    spec: "Geist Mono modifier",
  },
];

const INSTALL_STEPS = [
  {
    command: THEME_COMMAND,
    description:
      "Warm paper light and cool graphite dark tokens, hairlines, nine type roles and three fonts, written into globals.css.",
    title: "Theme",
  },
  {
    command: "pnpm add @patternmode/stacksheet @patternmode/swatch",
    description: "Add the ones you need and pin them once in your workspace catalogue.",
    title: "Components",
  },
  {
    command: "npx shadcn add @patternmode/swatch",
    description: "Copies a component into your repo. A copy no longer gets fixes.",
    note: "Add the @patternmode registry to components.json first.",
    title: "Editable source",
  },
];

const TokenList = ({
  label,
  tokens,
  tone,
}: {
  label: string;
  tokens: TokenSwatch[];
  tone: "dark" | "light";
}) => (
  <ul aria-label={label} className={`token-list theme-${tone}`}>
    {tokens.map((token) => (
      <li className="token-row" key={token.name}>
        <span className="token-swatch" style={{ background: token.swatch }} />
        <span className="token-name">{token.name}</span>
        <span className="token-value">{token.value}</span>
      </li>
    ))}
  </ul>
);

const Hero = () => (
  <section aria-labelledby="hero-title" className="hero">
    <div className="hero-copy">
      <h1 className="hero-title" id="hero-title">
        A warm theme for shadcn, and the parts it doesn’t ship.
      </h1>
      <p className="hero-lead">
        Patternmode is Daniel Howells’s interface library. A shadcn theme sets the type and colour.
        Small React packages handle the behaviour registries leave to you.
      </p>
      <div className="hero-actions">
        <CopyCommand command={THEME_COMMAND} />
        <Link className="hero-browse" href="/components">
          Browse components
        </Link>
      </div>
    </div>
    <HeroSheet />
  </section>
);

const ThemeSection = () => (
  <section aria-labelledby="theme-title" className="home-section home-section--theme" id="theme">
    <div className="section-intro">
      <h2 className="section-title" id="theme-title">
        Theme
      </h2>
      <p className="section-lead">
        Warm paper in light, cool graphite in dark, hairline borders and one emerald accent.
      </p>
    </div>
    <div className="theme-content">
      <ul aria-label="Typefaces" className="faces">
        {FACES.map((face) => (
          <li className="face" key={face.name}>
            <span aria-hidden="true" className={`face-glyph ${face.className}`}>
              {face.glyph}
            </span>
            <span className="face-caption">
              <span className="face-name">{face.name}</span>
              <span className="face-note">{face.note}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="token-lists">
        <TokenList
          label="Light theme colours, in OKLCH"
          tokens={readTokenSwatches("light")}
          tone="light"
        />
        <TokenList
          label="Dark theme colours, in OKLCH"
          tokens={readTokenSwatches("dark")}
          tone="dark"
        />
      </div>
    </div>
  </section>
);

const TypeSection = () => (
  <section aria-labelledby="type-title" className="home-section" id="type">
    <div className="section-intro">
      <h2 className="section-title" id="type-title">
        Nine type roles
      </h2>
      <p className="section-lead">
        Hedvig only at hero and display size on marketing pages; Inter carries everything you work
        in, and <code>type-mono</code> composes onto any role. Reach for a role, not a size:{" "}
        <code>type-row</code> rather than <code>text-sm</code>.
      </p>
    </div>
    <dl className="type-roles">
      {TYPE_ROLES.map((item) => (
        <div className="type-role" data-role={item.role} key={item.role}>
          <dt className="type-role-name">{item.role}</dt>
          <dd className={`type-role-sample ${item.role}`}>{item.sample}</dd>
          <dd className="type-role-spec">{item.spec}</dd>
        </div>
      ))}
    </dl>
  </section>
);

const ComponentsSection = () => (
  <section
    aria-labelledby="components-title"
    className="home-section home-section--components"
    id="components"
  >
    <div className="components-intro">
      <h2 className="section-title" id="components-title">
        Components
      </h2>
      <p className="section-lead">
        Each component is named for what it does. Components read your shadcn tokens and take on the
        theme your app already has. MIT licensed.
      </p>
    </div>
    <div className="components-flagships">
      <CatalogueBento tiles={FLAGSHIP_TILES} />
      <Link className="components-more" href="/components">
        <span className="components-more-name">All {catalogue.length} components</span>
        <span className="components-more-line">
          Filters, Swatch, Status, ScrollFrame and {catalogue.length - 6} more
        </span>
      </Link>
    </div>
  </section>
);

const InstallSection = () => (
  <section aria-labelledby="install-title" className="install-band theme-dark" id="install">
    <div className="install-inner">
      <div className="section-intro">
        <h2 className="section-title" id="install-title">
          Install
        </h2>
        <p className="section-lead">
          The theme goes in through shadcn because it has to land in your own CSS. Components come
          from npm, so fixes arrive as upgrades.
        </p>
      </div>
      <ol className="install-steps">
        {INSTALL_STEPS.map((step) => (
          <li className="install-step" key={step.title}>
            <div className="install-step-copy">
              <h3 className="install-step-title">{step.title}</h3>
              <p className="install-step-description">{step.description}</p>
            </div>
            <div className="install-step-command">
              <CopyCommand command={step.command} />
              {step.note === undefined ? null : <p className="install-step-note">{step.note}</p>}
            </div>
          </li>
        ))}
      </ol>
    </div>
  </section>
);

const Home = () => (
  <HomePane>
    <div className="home">
      <Hero />

      <ThemeSection />

      <TypeSection />

      <ComponentsSection />

      <InstallSection />

      <SiteFooter />
    </div>
  </HomePane>
);

export default Home;
