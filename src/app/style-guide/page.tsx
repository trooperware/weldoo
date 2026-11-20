import Link from "next/link";

import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Select,
  Textarea,
} from "@/components/ui";

import { StyleGuideExamples } from "./style-guide-examples";

const colorTokens = [
  ["Indigo", "var(--torch-indigo)", "var(--torch-indigo)"],
  ["Indigo dark", "var(--torch-indigo-d)", "var(--torch-indigo-d)"],
  ["Periwinkle", "var(--torch-peri)", "var(--torch-peri)"],
  ["Sky", "var(--torch-sky)", "var(--torch-sky)"],
  ["Mint", "var(--torch-mint)", "var(--torch-mint)"],
  ["Ink", "var(--torch-ink)", "var(--torch-ink)"],
  ["Slate", "var(--torch-slate)", "var(--torch-slate)"],
  ["Muted", "var(--torch-muted)", "var(--torch-muted)"],
  ["Border", "var(--torch-border)", "var(--torch-border)"],
  ["Background", "var(--torch-bg)", "var(--torch-bg)"],
];

const navItems = ["Feed", "Network", "Jobs", "Academy"];

export default function StyleGuidePage() {
  return (
    <main className="min-h-screen bg-weldoo-bg px-torch-24 py-torch-40 text-weldoo-ink">
      <div className="mx-auto flex max-w-6xl flex-col gap-torch-40">
        <header className="space-y-torch-12">
          <Link className="text-sm font-semibold text-weldoo-indigo" href="/">
            Back to project home
          </Link>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-weldoo-indigo">
              Sprint 0.1.3
            </p>
            <h1 className="mt-torch-8 text-4xl font-bold tracking-tight">
              Weldoo UI foundation
            </h1>
            <p className="mt-torch-12 max-w-2xl text-sm leading-torch-1-4 text-weldoo-muted">
              Design tokens and base UI components for building the Weldoo MVP
              sprint by sprint.
            </p>
          </div>
        </header>

        <Card>
          <CardHeader>
            <CardTitle>Color tokens</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-torch-16 torch-wide:grid-cols-2 torch-desktop:grid-cols-5">
              {colorTokens.map(([name, variable, hex]) => (
                <div
                  className="overflow-hidden rounded-weldoo-md border border-weldoo-border-light bg-white shadow-weldoo-sm"
                  key={name}
                >
                  <div
                    className="h-20"
                    style={{ backgroundColor: variable }}
                  />
                  <div className="space-y-torch-4 p-torch-12">
                    <p className="text-sm font-semibold">{name}</p>
                    <p className="font-mono text-xs text-weldoo-muted">
                      {hex}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <section className="grid gap-torch-24 torch-desktop:grid-cols-[1fr_360px]">
          <Card className="shadow-weldoo-md">
            <CardHeader>
              <CardTitle>Actions and forms</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-torch-12">
                <Button>Primary action</Button>
                <Button variant="secondary">Secondary action</Button>
                <Button variant="ghost">Neutral action</Button>
                <Button variant="danger">Danger action</Button>
              </div>

              <div className="mt-torch-32 grid gap-torch-16 torch-wide:grid-cols-2">
                <Input
                  label="Professional title"
                  placeholder="TIG Welder · Stainless Steel"
                />
                <Select label="Availability" defaultValue="">
                  <option value="" disabled>
                    Select availability
                  </option>
                  <option>Available</option>
                  <option>Open to opportunities</option>
                  <option>Not available</option>
                </Select>
                <div className="torch-wide:col-span-2">
                  <Textarea
                    label="Bio"
                    placeholder="Describe welding experience, processes, materials, and availability."
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden shadow-weldoo-md">
            <div className="h-20 bg-torch-gradient-ocean" />
            <CardContent className="pt-0">
              <Avatar className="-mt-torch-24 rounded-weldoo-md" initials="DW" />
              <h2 className="mt-torch-12 text-base font-bold">Demo Welder</h2>
              <p className="mt-torch-4 text-sm leading-torch-1-4 text-weldoo-slate">
                Senior TIG Welder · Pressure vessels
              </p>
              <div className="mt-torch-16 flex flex-wrap gap-torch-8">
                {["TIG", "316L", "6G", "EN ISO 9606-1"].map((tag) => (
                  <Badge key={tag} variant="neutral">
                    {tag}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        </section>

        <Card>
          <CardHeader>
            <CardTitle>Navigation states</CardTitle>
          </CardHeader>
          <CardContent>
            <nav className="flex flex-wrap gap-torch-8">
              {navItems.map((item, index) => (
                <button
                  className={
                    index === 0
                      ? "rounded-full bg-weldoo-indigo/10 px-torch-16 py-torch-8 text-sm font-semibold text-weldoo-indigo"
                      : "rounded-full px-torch-16 py-torch-8 text-sm font-medium text-weldoo-muted transition hover:bg-weldoo-bg-strong hover:text-weldoo-ink"
                  }
                  key={item}
                >
                  {item}
                </button>
              ))}
            </nav>
          </CardContent>
        </Card>

        <StyleGuideExamples />
      </div>
    </main>
  );
}
