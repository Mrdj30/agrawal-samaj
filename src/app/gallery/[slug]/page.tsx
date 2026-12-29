"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import {
  SiteHeader,
  SiteFooter,
  Card,
  Eyebrow,
  Button,
} from "@/components";
import { ApprovedGate } from "@/components/auth/ApprovedGate";
import { BottomNav } from "@/components/layout/BottomNav";
import { GALLERY_ALBUMS } from "@/data/dummy";

interface AlbumPhoto {
  src: string;
  caption: string;
  alt: string;
}

const ALBUM_PHOTOS: Record<string, AlbumPhoto[]> = {
  "diwali-milan": [
    {
      src: "/images/gallery-diwali.jpg",
      caption: "Families gather for the evening lamp-lighting ceremony.",
      alt: "Families seated around glowing diyas at Diwali Milan",
    },
    {
      src: "/images/hero-gathering.jpg",
      caption: "Elders and children lighting the brass samai together.",
      alt: "Multigenerational family lighting a brass diya",
    },
    {
      src: "/images/gallery-lunch.jpg",
      caption: "Community dinner shared after the Diwali Milan programme.",
      alt: "Community meal shared at Samaj Bhavan",
    },
  ],
  "community-lunch": [
    {
      src: "/images/gallery-lunch.jpg",
      caption: "Volunteers serving traditional vegetarian meals at Samaj Bhavan.",
      alt: "Community lunch gathering at Samaj Bhavan",
    },
    {
      src: "/images/gallery-diwali.jpg",
      caption: "Families greeting one another before the afternoon gathering.",
      alt: "Samaj families gathered in the hall",
    },
  ],
};

export default function AlbumViewerPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug ?? "diwali-milan";
  const album =
    GALLERY_ALBUMS.find((a) => a.slug === slug) ?? GALLERY_ALBUMS[0];
  const photos = ALBUM_PHOTOS[album.slug] ?? [
    {
      src: album.photoUrl,
      caption: `${album.title} at ${album.venue}.`,
      alt: album.title,
    },
  ];

  const [index, setIndex] = React.useState(0);
  const current = photos[index] ?? photos[0];

  const goPrev = React.useCallback(() => {
    setIndex((i) => (i > 0 ? i - 1 : photos.length - 1));
  }, [photos.length]);

  const goNext = React.useCallback(() => {
    setIndex((i) => (i < photos.length - 1 ? i + 1 : 0));
  }, [photos.length]);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === "ArrowRight") goNext();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goPrev, goNext]);

  return (
    <ApprovedGate>
      <div className="flex min-h-screen flex-col bg-canvas">
        <SiteHeader badgeLabel="MEMBERS ONLY" />

        <main className="mx-auto w-full max-w-[1100px] flex-1 px-4 sm:px-6 lg:px-8 py-10 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div className="space-y-1">
              <Eyebrow>
                <Link href="/gallery" className="hover:underline">
                  Gallery
                </Link>{" "}
                / {album.title}
              </Eyebrow>
              <h1 className="text-[34px] font-bold tracking-[-0.01em] leading-[1.2] text-ink">
                {album.title}
              </h1>
              <p className="text-[14px] text-muted">
                {album.date} · {album.venue}
              </p>
            </div>
            <Link
              href="/gallery"
              className="text-[14px] font-semibold text-primary hover:underline"
            >
              ← Back to gallery
            </Link>
          </div>

          <Card className="overflow-hidden p-4 sm:p-5 space-y-4">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-neutral-tint">
              <Image
                src={current.src}
                alt={current.alt}
                fill
                sizes="(max-width: 1024px) 100vw, 900px"
                className="object-cover object-center"
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Button variant="outline" size="sm" onClick={goPrev}>
                  Previous
                </Button>
                <span className="text-[14px] font-semibold text-muted tabular-nums">
                  {index + 1} / {photos.length}
                </span>
              </div>

              <Button variant="primary" size="md" onClick={goNext}>
                Next photo
              </Button>
            </div>

            <p className="text-[14px] text-muted border-t border-border pt-3">
              {current.caption}
            </p>
          </Card>
        </main>

        <SiteFooter className="pb-24 lg:pb-5" />
        <BottomNav mode="member" />
      </div>
    </ApprovedGate>
  );
}
