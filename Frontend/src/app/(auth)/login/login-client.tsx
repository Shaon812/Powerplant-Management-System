"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Activity, ArrowRight, Eye, EyeOff, Gauge, ShieldCheck, Zap } from "lucide-react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/field";

const DEMO_ACCOUNTS = [
  { role: "Super Admin", email: "admin@powerplant360.local" },
  { role: "Plant Manager", email: "plant.manager@powerplant360.local" },
  { role: "Operations", email: "ops.manager@powerplant360.local" },
  { role: "Maintenance", email: "maintenance.manager@powerplant360.local" },
  { role: "Inventory", email: "inventory.manager@powerplant360.local" },
  { role: "Procurement", email: "procurement.officer@powerplant360.local" },
  { role: "Safety", email: "safety.officer@powerplant360.local" },
  { role: "HR", email: "hr.officer@powerplant360.local" },
  { role: "Auditor", email: "auditor@powerplant360.local" },
];

const DEMO_PASSWORD = "PowerPlant360!Demo";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = React.useState("admin@powerplant360.local");
  const [password, setPassword] = React.useState(DEMO_PASSWORD);
  const [showPassword, setShowPassword] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await login(email.trim(), password);
      toast.success("Welcome back");
      router.replace("/dashboard");
    } catch (caught) {
      if (caught instanceof ApiError) {
        setError(caught.message);
      } else {
        setError("Sign in failed. Check that the API is running.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-sidebar p-10 text-sidebar-foreground lg:flex">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,oklch(0.55_0.13_162/0.22),transparent_45%),radial-gradient(circle_at_80%_70%,oklch(0.72_0.15_70/0.14),transparent_45%)]" />
        <div className="relative">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary/20 text-primary">
              <Zap className="size-5" />
            </div>
            <div>
              <p className="text-sm font-semibold tracking-tight">PowerPlant360</p>
              <p className="text-[10px] uppercase tracking-wider text-sidebar-muted">
                Integrated plant operations
              </p>
            </div>
          </div>

          <h1 className="mt-16 max-w-md text-3xl font-semibold leading-tight tracking-tight">
            Run the plant with one source of operational truth.
          </h1>
          <p className="mt-3 max-w-md text-sm text-sidebar-muted">
            Shift handovers, generation verification, maintenance lifecycle, stock movements,
            permits and compliance — scoped to the plants your role can access.
          </p>

          <div className="mt-10 grid max-w-md grid-cols-3 gap-3">
            {[
              { icon: Gauge, label: "Live KPIs" },
              { icon: ShieldCheck, label: "RBAC + audit" },
              { icon: Activity, label: "Lifecycle flows" },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="rounded-lg border border-sidebar-border bg-white/[0.03] p-3">
                <Icon className="size-4 text-primary" />
                <p className="mt-2 text-[11px] font-medium">{label}</p>
              </div>
            ))}
          </div>
        </div>
        <p className="relative text-[10px] text-sidebar-muted">
          Seeded demo environment · API {process.env.NEXT_PUBLIC_API_BASE ?? "/api/v1"}
        </p>
      </div>

      <div className="flex items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary/15 text-primary">
              <Zap className="size-5" />
            </div>
            <p className="text-base font-semibold">PowerPlant360</p>
          </div>

          <h2 className="text-2xl font-semibold tracking-tight">Sign in</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Use a pre-provisioned account. Social sign-in never creates users automatically.
          </p>

          <form onSubmit={submit} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Work email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                placeholder="you@powerplant360.local"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  className="pr-9"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            {error ? (
              <div className="rounded-md border border-destructive/25 bg-destructive/8 px-3 py-2 text-xs text-destructive">
                {error}
              </div>
            ) : null}

            <Button type="submit" className="w-full" loading={submitting}>
              Sign in <ArrowRight className="size-4" />
            </Button>
          </form>

          <div className="mt-8 rounded-lg border border-border bg-card p-3">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              Demo accounts · password {DEMO_PASSWORD}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  onClick={() => {
                    setEmail(account.email);
                    setPassword(DEMO_PASSWORD);
                  }}
                  className="rounded-full border border-border bg-background px-2.5 py-1 text-[10px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
                >
                  {account.role}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
