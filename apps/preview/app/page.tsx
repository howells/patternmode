import { readdirSync } from "node:fs";
import path from "node:path";

import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

import {
  DeckPanel,
  StackSheetPanel,
  SwatchPanel,
  TagsPanel,
} from "@/components/patternmode-showcase";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

/** Literal paths keep Next's file tracing within the two synced directories. */
const componentCount = readdirSync(path.join(process.cwd(), "components/patternmode")).length;

const libCount = readdirSync(path.join(process.cwd(), "lib/patternmode")).length;

const buttonVariants = ["default", "secondary", "outline", "ghost", "destructive", "link"] as const;

/**
 * A titled section separated by a hairline rule with a small mono eyebrow —
 * the repeating rhythm the whole page hangs on.
 */
const Section = ({ children, eyebrow }: { children: ReactNode; eyebrow: string }) => (
  <section className="border-border border-t py-12">
    <p className="text-muted-foreground mb-8 text-xs leading-4 font-normal">{eyebrow}</p>
    {children}
  </section>
);

const Field = ({ children, label }: { children: ReactNode; label: string }) => (
  <label className="preview-control flex flex-col gap-2 font-normal">
    {label}
    {children}
  </label>
);

const RoleSelect = () => (
  <Select defaultValue="editor">
    <SelectTrigger className="w-full">
      <SelectValue placeholder="Select a role" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="viewer">Viewer</SelectItem>
      <SelectItem value="editor">Editor</SelectItem>
      <SelectItem value="admin">Admin</SelectItem>
    </SelectContent>
  </Select>
);

const ProjectTabs = () => (
  <Tabs defaultValue="overview">
    <TabsList>
      <TabsTrigger className="max-[360px]:px-1" value="overview">
        Overview
      </TabsTrigger>
      <TabsTrigger className="max-[360px]:px-1" value="activity">
        Activity
      </TabsTrigger>
      <TabsTrigger className="max-[360px]:px-1" value="members">
        Members
      </TabsTrigger>
    </TabsList>
    <TabsContent className="text-muted-foreground pt-4 text-sm" value="overview">
      A design system distributed as a shadcn registry, vendored into consumers.
    </TabsContent>
    <TabsContent className="text-muted-foreground pt-4 text-sm" value="activity">
      Registry rebuilt and re-synced on the last preview build.
    </TabsContent>
    <TabsContent className="text-muted-foreground pt-4 text-sm" value="members">
      Three maintainers with publish access to the registry.
    </TabsContent>
  </Tabs>
);

const SampleHeader = ({ children, title }: { children: ReactNode; title: string }) => (
  <CardHeader>
    <CardTitle className="text-sm leading-normal font-normal">{title}</CardTitle>
    <CardDescription className="leading-normal">{children}</CardDescription>
  </CardHeader>
);

const Controls = () => (
  <Section eyebrow="controls">
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <Card>
        <SampleHeader title="Buttons">Every variant and size, one shared token set.</SampleHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-wrap gap-2">
            {buttonVariants.map((variant) => (
              <Button className="preview-control font-normal" key={variant} variant={variant}>
                {variant.charAt(0).toUpperCase() + variant.slice(1)}
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button className="preview-control font-normal" size="sm">
              Small
            </Button>
            <Button className="preview-control font-normal" size="default">
              Default
            </Button>
            <Button className="preview-control font-normal" size="lg">
              Large
            </Button>
            <Button
              className="preview-control font-normal"
              aria-label="Expand"
              size="icon"
              variant="outline"
            >
              <ChevronDown aria-hidden />
            </Button>
            <Button className="preview-control font-normal" disabled>
              Disabled
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <SampleHeader title="Workspace settings">
          Inputs, select, switch, and checkbox.
        </SampleHeader>
        <CardContent className="flex flex-col gap-5">
          <Field label="Workspace name">
            <Input defaultValue="Patternmode" name="workspace" />
          </Field>
          <Field label="Default role">
            <RoleSelect />
          </Field>
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Weekly digest</span>
            <Switch defaultChecked />
          </div>
          <label
            className="text-muted-foreground flex items-center gap-2 text-sm"
            htmlFor="notify-breaking-changes"
          >
            <Checkbox defaultChecked id="notify-breaking-changes" /> Notify me about breaking
            changes
          </label>
        </CardContent>
      </Card>
    </div>
  </Section>
);

const Surfaces = () => (
  <Section eyebrow="surfaces">
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <Card>
        <SampleHeader title="Registry status">
          Resynced from the local registry on every build.
        </SampleHeader>
        <CardContent className="grid grid-cols-2 gap-4">
          {[
            { label: "Components", value: componentCount },
            { label: "Libs", value: libCount },
          ].map((stat) => (
            <div className="flex flex-col gap-1" key={stat.label}>
              <span className="text-xl leading-7 font-normal">{stat.value}</span>
              <span className="text-muted-foreground text-xs leading-4 font-normal">
                {stat.label}
              </span>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <SampleHeader title="Project">Tabbed detail surface.</SampleHeader>
        <CardContent>
          <ProjectTabs />
        </CardContent>
      </Card>
    </div>
  </Section>
);

const Overlays = () => (
  <Section eyebrow="overlays">
    <div className="flex flex-wrap gap-3">
      <Dialog>
        <DialogTrigger asChild>
          <Button className="preview-control font-normal">Invite team</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-sm leading-normal font-normal">
              Invite a teammate
            </DialogTitle>
            <DialogDescription>
              Send an invitation to collaborate on this workspace.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-2">
            <Field label="Email address">
              <Input name="email" placeholder="teammate@example.com" type="email" />
            </Field>
            <Field label="Role">
              <RoleSelect />
            </Field>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button className="preview-control font-normal" variant="outline">
                Cancel
              </Button>
            </DialogClose>
            <DialogClose asChild>
              <Button className="preview-control font-normal">Send invite</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button className="preview-control font-normal" variant="outline">
            Account
            <ChevronDown aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuLabel>My account</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem>Profile</DropdownMenuItem>
          <DropdownMenuItem>Billing</DropdownMenuItem>
          <DropdownMenuItem>Settings</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive">Log out</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  </Section>
);

const Feedback = () => (
  <Section eyebrow="feedback">
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <Card>
        <SampleHeader title="Badges">Status tokens across variants.</SampleHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Badge>Stable</Badge>
          <Badge variant="secondary">Preview</Badge>
          <Badge variant="outline">Draft</Badge>
          <Badge variant="destructive">Deprecated</Badge>
        </CardContent>
      </Card>

      <Card>
        <SampleHeader title="Loading">Skeleton placeholders.</SampleHeader>
        <CardContent className="flex items-center gap-4">
          <Skeleton className="size-12 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        </CardContent>
      </Card>
    </div>
  </Section>
);

const PatternmodeComponents = () => (
  <Section eyebrow="patternmode">
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <Card>
        <SampleHeader title="Swatch">Finish picker and weighted distribution.</SampleHeader>
        <CardContent>
          <SwatchPanel />
        </CardContent>
      </Card>

      <Card>
        <SampleHeader title="Deck">Cyclic card stack with drag and keyboard.</SampleHeader>
        <CardContent>
          <DeckPanel />
        </CardContent>
      </Card>

      <Card>
        <SampleHeader title="Tags">Command-driven tag selector.</SampleHeader>
        <CardContent>
          <TagsPanel />
        </CardContent>
      </Card>

      <Card>
        <SampleHeader title="StackSheet">Typed, nestable sheet stack.</SampleHeader>
        <CardFooter>
          <StackSheetPanel />
        </CardFooter>
      </Card>
    </div>
  </Section>
);

export default function Home() {
  return (
    <>
      <header className="border-border bg-background/80 sticky top-0 z-40 border-b backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3">
          <span className="preview-control">patternmode</span>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 pb-24">
        <section className="flex flex-col items-start gap-4 py-16">
          <h1 className="text-sm leading-normal font-normal tracking-normal">
            Patternmode preview
          </h1>
          <p className="text-muted-foreground max-w-2xl text-sm leading-relaxed">
            Stock shadcn components and vendored patternmode components under{" "}
            <span className="text-foreground">@patternmode/theme</span>.
          </p>
          <code className="border-border bg-muted text-muted-foreground w-fit rounded-md border px-3 py-1.5 font-mono text-sm">
            npx shadcn add @patternmode/theme
          </code>
        </section>

        <Controls />

        <Surfaces />

        <Overlays />

        <Feedback />

        <PatternmodeComponents />
      </main>
    </>
  );
}
