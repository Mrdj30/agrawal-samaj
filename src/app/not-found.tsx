import Link from "next/link";
import { Card, Eyebrow } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <SiteHeader badgeLabel="MEMBERS ONLY" />
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <Card className="w-full max-w-[440px] p-8 text-center">
          <Eyebrow className="text-muted">404</Eyebrow>
          <h1 className="mt-2 text-[26px] font-bold tracking-[-0.01em] text-ink">
            Page not found
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-muted">
            The page you are looking for does not exist or may have moved.
          </p>
          <div className="mt-6">
            <Link href="/" className="block">
              <Button fullWidth>Return to Community home</Button>
            </Link>
          </div>
        </Card>
      </main>
      <SiteFooter />
    </div>
  );
}
