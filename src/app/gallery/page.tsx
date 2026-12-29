"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  SiteHeader,
  SiteFooter,
  Card,
  Eyebrow,
} from "@/components";
import { ApprovedGate } from "@/components/auth/ApprovedGate";
import { BottomNav } from "@/components/layout/BottomNav";
import { GALLERY_ALBUMS } from "@/data/dummy";

export default function GalleryPage() {
  return (
    <ApprovedGate>
      <div className="flex min-h-screen flex-col bg-canvas">
        <SiteHeader badgeLabel="MEMBERS ONLY" />

        <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 sm:px-6 lg:px-8 py-10 space-y-8">
          <div className="space-y-1.5">
            <Eyebrow>Community life</Eyebrow>
            <h1 className="text-[34px] font-bold tracking-[-0.01em] text-ink">
              Event gallery
            </h1>
            <p className="text-[15px] text-muted">
              Member-only albums from recent Samaj gatherings.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {GALLERY_ALBUMS.map((album) => (
              <Link
                key={album.id}
                href={`/gallery/${album.slug}`}
                className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
              >
                <Card className="overflow-hidden h-full transition-colors group-hover:border-primary/40">
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EFEAE7]">
                    <Image
                      src={album.photoUrl}
                      alt={`${album.title} at ${album.venue}`}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      className="object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </div>
                  <div className="p-5 space-y-1.5">
                    <h2 className="text-[18px] font-bold text-ink">
                      {album.title}
                    </h2>
                    <p className="text-[14px] text-muted">
                      {album.date} · {album.photoCount} photos
                    </p>
                    <p className="pt-2 text-[14px] font-semibold text-primary group-hover:underline">
                      View album →
                    </p>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </main>

        <SiteFooter className="pb-24 lg:pb-5" />
        <BottomNav mode="member" />
      </div>
    </ApprovedGate>
  );
}
