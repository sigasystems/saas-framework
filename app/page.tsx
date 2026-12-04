import Image from "next/image";
import Link from "next/link";

import {
  Activity,
  ArrowRight,
  BarChart3,
  Bell,
  Check,
  KeyRound,
  Layers,
  ShieldCheck,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

const TRUSTED_LOGOS = ["Northstar", "Kinemaster", "Teams", "Supabase", "Dnb"] as const;

const FEATURES = [
  {
    icon: Layers,
    title: "Unified Workspaces",
    description:
      "Organize teams, projects, and client accounts in isolated workspaces with instant switching.",
  },
  {
    icon: Users,
    title: "Granular Team Roles",
    description:
      "Invite teammates in seconds and control access across owners, admins, and members.",
  },
  {
    icon: ShieldCheck,
    title: "Enterprise-Grade Security",
    description:
      "Protected sessions, verified accounts, and automatic safeguards keep customer data safe.",
  },
  {
    icon: Activity,
    title: "Live Activity Insights",
    description:
      "Monitor key metrics, team actions, and workspace health from a single clear view.",
  },
  {
    icon: Bell,
    title: "Smart Notifications",
    description:
      "Deliver timely verification, security alerts, and team invites straight to every inbox.",
  },
  {
    icon: Zap,
    title: "Built for Speed",
    description:
      "Responsive navigation and streamlined flows help your team move without friction.",
  },
] as const;

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Create your account",
    description: "Sign up with your work email or Google and verify your workspace in seconds.",
  },
  {
    step: "02",
    title: "Invite your team",
    description: "Bring collaborators onboard with role-based permissions tailored to their work.",
  },
  {
    step: "03",
    title: "Manage & scale",
    description: "Track progress, review security settings, and run daily operations from one hub.",
  },
] as const;

const PRICING_PLANS = [
  {
    name: "Starter",
    price: "$0",
    period: "forever",
    description: "Everything individuals and small teams need to get up and running.",
    cta: "Start for free",
    href: "/register",
    highlighted: false,
    features: [
      "Up to 3 team members",
      "Core workspace dashboard",
      "Email & Google sign-in",
      "Standard security controls",
    ],
  },
  {
    name: "Pro",
    price: "$29",
    period: "per month",
    description: "Advanced collaboration, permissions, and priority support for growing teams.",
    cta: "Start 14-day free trial",
    href: "/register",
    highlighted: true,
    features: [
      "Unlimited team members",
      "Role-based access control",
      "Full activity & audit history",
      "Priority email & onboarding support",
    ],
  },
] as const;

const PREVIEW_METRICS = [
  { label: "Active Members", value: "1,284", change: "+12.4%" },
  { label: "Weekly Tasks", value: "94.2%", change: "+4.1%" },
  { label: "Avg. Response", value: "140ms", change: "-18ms" },
] as const;

const PREVIEW_ACTIVITY = [
  { name: "Workspace billing updated", team: "Finance", time: "2m ago" },
  { name: "New member invited", team: "Engineering", time: "18m ago" },
  { name: "Security policy verified", team: "Operations", time: "1h ago" },
] as const;

export default function Home() {
  return (
    <div className="bg-background text-foreground flex min-h-svh flex-col font-sans antialiased">
      {/* Header */}
      <header className="border-border bg-background/95 sticky top-0 z-20 border-b backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
            <Image
              src="/siga-logo.png"
              alt="Siga Systems"
              width={32}
              height={32}
              className="size-8 rounded-md object-contain"
            />
            <span className="text-base">Siga</span>
          </Link>

          <nav className="text-muted-foreground hidden items-center gap-7 text-sm font-medium md:flex">
            <a href="#features" className="hover:text-foreground transition-colors">
              Features
            </a>
            <a href="#workflow" className="hover:text-foreground transition-colors">
              How it works
            </a>
            <a href="#pricing" className="hover:text-foreground transition-colors">
              Pricing
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <Link href="/login" className={buttonVariants({ variant: "ghost", size: "sm" })}>
              Sign in
            </Link>
            <Link href="/register" className={buttonVariants({ size: "sm" })}>
              Get started
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto flex max-w-6xl flex-col items-center px-4 pt-16 pb-16 text-center sm:px-6 sm:pt-24 sm:pb-20">
          <Badge variant="secondary" className="mb-6 gap-1.5 px-3 py-1 text-xs font-medium">
            <span className="bg-primary size-1.5 rounded-full" />
            Workspace 2.0 is now available
          </Badge>

          <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-6xl sm:leading-[1.08]">
            Run your team operations from one calm, unified workspace.
          </h1>

          <p className="text-muted-foreground mt-5 max-w-xl text-base leading-relaxed text-balance sm:text-lg">
            Manage workspaces, permissions, and customer workflows in one place — built to help
            modern teams ship faster with confidence.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/register" className={buttonVariants({ size: "lg" })}>
              Start free trial
              <ArrowRight data-icon="inline-end" />
            </Link>
            <Link href="/login" className={buttonVariants({ variant: "outline", size: "lg" })}>
              Sign in to account
            </Link>
          </div>

          <p className="text-muted-foreground mt-4 text-xs">
            Free 14-day trial · No credit card required · Cancel anytime
          </p>

          {/* Product Preview */}
          <Card className="mt-14 w-full max-w-4xl gap-0 py-0 text-left shadow-lg">
            <div className="border-border bg-muted/50 flex items-center justify-between border-b px-5 py-3">
              <div className="flex items-center gap-1.5">
                <span className="bg-muted-foreground/30 size-2.5 rounded-full" />
                <span className="bg-muted-foreground/30 size-2.5 rounded-full" />
                <span className="bg-muted-foreground/30 size-2.5 rounded-full" />
              </div>
              <div className="bg-background text-muted-foreground border-border rounded-full border px-4 py-1 text-[11px] font-medium">
                app.Siga.io/dashboard
              </div>
              <Badge variant="outline" className="text-[11px]">
                Live
              </Badge>
            </div>

            <div className="grid gap-6 p-5 sm:p-7 md:grid-cols-[200px_1fr]">
              <div className="border-border hidden flex-col justify-between border-r pr-5 md:flex">
                <div className="flex flex-col gap-1">
                  <div className="bg-primary text-primary-foreground flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium">
                    <BarChart3 className="size-3.5" />
                    Overview
                  </div>
                  <div className="text-muted-foreground flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium">
                    <Users className="size-3.5" />
                    Team Members
                  </div>
                  <div className="text-muted-foreground flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium">
                    <KeyRound className="size-3.5" />
                    Security
                  </div>
                </div>
                <div className="bg-muted rounded-xl p-3">
                  <p className="text-xs font-medium">Acme Workspace</p>
                  <p className="text-muted-foreground mt-0.5 text-[11px]">Pro Plan · 18 seats</p>
                </div>
              </div>

              <div className="flex flex-col gap-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold">Workspace Overview</p>
                    <p className="text-muted-foreground text-xs">
                      Performance across your active teams this week
                    </p>
                  </div>
                  <Badge variant="secondary" className="gap-1">
                    <TrendingUp className="size-3" />
                    All systems healthy
                  </Badge>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  {PREVIEW_METRICS.map((metric) => (
                    <div
                      key={metric.label}
                      className="border-border bg-muted/30 rounded-xl border p-3.5"
                    >
                      <p className="text-muted-foreground text-[11px] font-medium">
                        {metric.label}
                      </p>
                      <div className="mt-1.5 flex items-baseline justify-between gap-2">
                        <span className="text-xl font-semibold tracking-tight">{metric.value}</span>
                        <span className="text-muted-foreground text-[11px] font-medium">
                          {metric.change}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-border bg-muted/30 rounded-xl border p-3.5">
                  <p className="text-muted-foreground mb-2.5 text-[11px] font-medium uppercase">
                    Recent Activity
                  </p>
                  <div className="divide-border divide-y">
                    {PREVIEW_ACTIVITY.map((item) => (
                      <div
                        key={item.name}
                        className="flex items-center justify-between py-2 first:pt-0 last:pb-0"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="bg-primary size-1.5 rounded-full" />
                          <span className="text-xs font-medium">{item.name}</span>
                        </div>
                        <div className="text-muted-foreground flex items-center gap-3 text-[11px]">
                          <span>{item.team}</span>
                          <span>{item.time}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </section>

        {/* Social Proof */}
        <section className="border-border border-y py-8">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
            <p className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
              Trusted by fast-growing teams
            </p>
            <div className="text-muted-foreground flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-sm font-semibold tracking-tight">
              {TRUSTED_LOGOS.map((logo) => (
                <span key={logo}>{logo}</span>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="outline" className="mb-3">
              Features
            </Badge>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Everything your team needs to stay aligned
            </h2>
            <p className="text-muted-foreground mt-3 text-sm leading-relaxed sm:text-base">
              Designed with thoughtful defaults so teams spend less time configuring tools and more
              time delivering results.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card key={feature.title} size="sm">
                  <CardHeader>
                    <span className="bg-primary/10 text-primary mb-1 flex size-9 items-center justify-center rounded-lg">
                      <Icon className="size-4" />
                    </span>
                    <CardTitle>{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription>{feature.description}</CardDescription>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Workflow */}
        <section id="workflow" className="border-border bg-muted/40 border-y py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-xl">
              <Badge variant="outline" className="mb-3">
                How it works
              </Badge>
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                Up and running in minutes
              </h2>
              <p className="text-muted-foreground mt-3 text-sm leading-relaxed sm:text-base">
                Three straightforward steps from sign-up to full team collaboration.
              </p>
            </div>

            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {WORKFLOW_STEPS.map((item) => (
                <Card key={item.step} size="sm">
                  <CardHeader>
                    <span className="text-muted-foreground font-mono text-xs font-semibold">
                      {item.step}
                    </span>
                    <CardTitle>{item.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription>{item.description}</CardDescription>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="mx-auto max-w-xl text-center">
            <Badge variant="outline" className="mb-3">
              Pricing
            </Badge>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Simple, transparent plans
            </h2>
            <p className="text-muted-foreground mt-3 text-sm leading-relaxed sm:text-base">
              Start free and upgrade when your team is ready to scale.
            </p>
          </div>

          <div className="mx-auto mt-12 grid max-w-3xl gap-6 sm:grid-cols-2">
            {PRICING_PLANS.map((plan) => (
              <Card
                key={plan.name}
                className={plan.highlighted ? "ring-primary/40 shadow-md" : undefined}
              >
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-lg">{plan.name}</CardTitle>
                    {plan.highlighted && <Badge>Popular</Badge>}
                  </div>
                  <div className="mt-2 flex items-baseline gap-1.5">
                    <span className="text-4xl font-semibold tracking-tight">{plan.price}</span>
                    <span className="text-muted-foreground text-xs">/ {plan.period}</span>
                  </div>
                  <CardDescription className="pt-1">{plan.description}</CardDescription>
                </CardHeader>

                <CardContent className="flex-1">
                  <Separator className="mb-5" />
                  <ul className="flex flex-col gap-2.5 text-sm">
                    {plan.features.map((item) => (
                      <li key={item} className="flex items-center gap-2.5">
                        <span className="bg-muted text-foreground flex size-5 shrink-0 items-center justify-center rounded-full">
                          <Check className="size-3" />
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>

                <CardFooter>
                  <Link
                    href={plan.href}
                    className={buttonVariants({
                      variant: plan.highlighted ? "default" : "outline",
                      size: "lg",
                      className: "w-full",
                    })}
                  >
                    {plan.cta}
                  </Link>
                </CardFooter>
              </Card>
            ))}
          </div>
        </section>

        {/* Final CTA */}
        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <Card className="bg-primary text-primary-foreground">
            <CardContent className="flex flex-col items-start justify-between gap-6 py-4 sm:flex-row sm:items-center sm:py-6">
              <div className="max-w-lg">
                <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                  Ready to simplify how your team works?
                </h2>
                <p className="text-primary-foreground/80 mt-2 text-sm sm:text-base">
                  Create your workspace in under a minute and invite your team right away.
                </p>
              </div>
              <Link
                href="/register"
                className={buttonVariants({
                  variant: "secondary",
                  size: "lg",
                })}
              >
                Get started free
                <ArrowRight data-icon="inline-end" />
              </Link>
            </CardContent>
          </Card>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-border border-t py-8">
        <div className="text-muted-foreground mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <span className="text-foreground font-semibold">Siga</span>
            <span>·</span>
            <span>All rights reserved.</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/login" className="hover:text-foreground transition-colors">
              Sign in
            </Link>
            <Link href="/register" className="hover:text-foreground transition-colors">
              Register
            </Link>
            <Link href="/dashboard" className="hover:text-foreground transition-colors">
              Dashboard
            </Link>
            <Link href="/settings/account" className="hover:text-foreground transition-colors">
              Settings
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
