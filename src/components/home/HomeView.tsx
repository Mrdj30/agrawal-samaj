"use client";

import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import { ArrowRight, Lock, Mail, MapPin, Phone } from "lucide-react";
import { SiteHeader, SiteFooter, Eyebrow } from "@/components";
import { BottomNav } from "@/components/layout/BottomNav";
import { useAuth } from "@/components/auth/AuthContext";
import { useCommunityPostsStore } from "@/lib/data/communityPosts";
import {
  HomeMotionProvider,
  HeroEntranceItem,
  HeroParallaxImage,
  PhotoRevealCard,
  HoverZoomPhoto,
} from "@/components/home/MotionPrimitives";

const UpcomingEventsSection = dynamic(
  () =>
    import("@/components/home/UpcomingEventsSection").then(
      (mod) => mod.UpcomingEventsSection
    ),
  {
    loading: () => (
      <section className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-10 lg:py-16">
        <div className="h-[360px] rounded-2xl border border-border bg-surface animate-pulse" />
      </section>
    ),
  }
);
import {
  COMMITTEE_MEMBERS,
  GALLERY_ALBUMS,
  LATEST_SHOK_SANDESH,
  SITE_META,
  TODAY_CELEBRATIONS_HIGHLIGHT,
  UPCOMING_EVENTS,
} from "@/data/dummy";

export function HomeView({
  initialApproved = false,
}: {
  initialApproved?: boolean;
}) {
  const { user, hydrated } = useAuth();
  const { activePosts } = useCommunityPostsStore();
  const isApproved = hydrated ? user?.status === "approved" : initialApproved;
  const activeAnnouncements = activePosts.filter(
    (p) => p.postType === "announcement"
  );
  const activeShokSandesh = activePosts.filter(
    (p) => p.postType === "shok_sandesh"
  );
  const [featuredAlbum, ...secondaryAlbums] = GALLERY_ALBUMS;

  return (
    <HomeMotionProvider>
      <div className="flex min-h-screen flex-col bg-canvas text-ink">
        <SiteHeader badgeLabel="MEMBERS ONLY" />

        <main className="flex-1">
          {/* 1. HERO — Public & Member */}
          <section className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 overflow-hidden rounded-2xl border border-border bg-dark-maroon text-white">
              <div className="lg:col-span-6 flex flex-col justify-between gap-10 p-6 sm:p-10 lg:p-14">
                <div className="space-y-6">
                  <HeroEntranceItem delay={0}>
                    <p className="inline-flex items-center rounded-full border border-white/25 px-4 py-1.5 text-[14px] font-semibold uppercase tracking-normal text-white/90">
                      Akola · Maharashtra
                    </p>
                  </HeroEntranceItem>
                  <HeroEntranceItem delay={0.1}>
                    <h1 className="text-[36px] sm:text-[48px] lg:text-[52px] font-bold tracking-[-0.01em] leading-[1.2] text-white">
                      Rooted in Akola.
                      <br />
                      Connected as one.
                    </h1>
                  </HeroEntranceItem>
                  <HeroEntranceItem delay={0.2}>
                    <p className="max-w-md text-[16px] leading-[1.6] text-white/85">
                      {SITE_META.name} brings verified families together through
                      celebrations, service and everyday support.
                    </p>
                  </HeroEntranceItem>
                </div>

                <HeroEntranceItem delay={0.3}>
                  <div className="flex flex-wrap items-center gap-4">
                    {isApproved ? (
                      <Link
                        href="/directory"
                        className="inline-flex h-12 items-center justify-center gap-2 rounded-[10px] bg-surface px-6 text-[14px] font-semibold text-primary transition-colors hover:bg-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-dark-maroon"
                      >
                        Explore family directory
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    ) : (
                      <>
                        <Link
                          href="/auth"
                          className="inline-flex h-12 items-center justify-center gap-2 rounded-[10px] bg-surface px-6 text-[14px] font-semibold text-primary transition-colors hover:bg-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-dark-maroon"
                        >
                          Sign in to enter
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                        <Link
                          href="/request-membership"
                          className="inline-flex h-12 items-center px-2 text-[14px] font-semibold text-white/90 underline underline-offset-4 decoration-white/40 transition-colors hover:text-white hover:decoration-white rounded-lg"
                        >
                          Request membership
                        </Link>
                      </>
                    )}
                  </div>
                </HeroEntranceItem>
              </div>

              <div className="lg:col-span-6">
                <HeroParallaxImage
                  src="/images/hero-gathering.jpg"
                  alt="Multigenerational Agrawal family lighting a brass diya together during a Samaj celebration in Akola"
                />
              </div>
            </div>
          </section>

          {/* 1b. IMPORTANT ANNOUNCEMENTS — Public & Member (top) */}
          {activeAnnouncements.length > 0 ? (
            <section className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 pt-6">
              <div className="space-y-3">
                {activeAnnouncements.map((ann) => (
                  <div
                    key={ann.id}
                    className="rounded-2xl border border-[#EBD5DC] bg-tint px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="text-[13px] font-semibold uppercase text-primary">
                        Important announcement
                      </p>
                      <h2 className="text-[17px] font-bold text-ink">
                        {ann.title}
                      </h2>
                      <p className="text-[14px] text-ink/85 leading-[1.5]">
                        {ann.description}
                      </p>
                    </div>
                    <p className="shrink-0 text-[13px] font-medium text-muted">
                      {ann.date} · {ann.time}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {/* 2. SHORT SAMAJ INTRODUCTION — Public & Member */}
          <section className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 border-b border-border pb-12 sm:pb-16 lg:pb-20">
              <div className="lg:col-span-4 space-y-2">
                <Eyebrow>About our Samaj</Eyebrow>
                <p className="text-[14px] leading-[1.6] text-muted">
                  A private space for verified families across Akola.
                </p>
              </div>
              <div className="lg:col-span-8 space-y-6">
                <h2 className="text-[26px] sm:text-[32px] font-semibold tracking-[-0.01em] leading-[1.2] text-ink max-w-2xl">
                  From festive gatherings at Samaj Bhavan to quiet support in
                  times of need, this portal keeps our community close,
                  respectful and connected.
                </h2>
                <p className="text-[16px] leading-[1.6] text-muted max-w-2xl">
                  Private member details stay protected behind approval. Only
                  designated family-head and business contacts are shared with
                  verified Samaj members, so every generation can use the
                  directory with confidence.
                </p>

                {!isApproved ? (
                  <div className="rounded-2xl border border-[#EBD5DC] bg-tint p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <Lock
                        className="mt-1 h-4 w-4 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <p className="text-[14px] leading-[1.6] text-ink">
                        Birthdays, anniversaries, gallery and the family
                        directory are available to approved members after
                        sign-in.
                      </p>
                    </div>
                    <Link
                      href="/auth"
                      className="inline-flex h-12 shrink-0 items-center justify-center rounded-[10px] bg-primary px-6 text-[14px] font-semibold text-white hover:bg-dark-maroon transition-colors whitespace-nowrap"
                    >
                      Sign in
                    </Link>
                  </div>
                ) : null}
              </div>
            </div>
          </section>

          {/* 3. UPCOMING EVENTS — Public & Member */}
          <UpcomingEventsSection
            events={UPCOMING_EVENTS}
            isApproved={isApproved}
          />

          {/* 4 & 5. SHOK SANDESH (static, NO animation — Public & Member) & BIRTHDAYS (Member only) */}
          <section className="border-y border-border bg-surface">
            <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
              <div
                className={`grid grid-cols-1 gap-12 lg:gap-16 ${
                  isApproved ? "lg:grid-cols-12" : "max-w-2xl"
                }`}
              >
                <div
                  className={`${
                    isApproved ? "lg:col-span-6" : ""
                  } space-y-4 border-l-2 border-primary/40 pl-6 sm:pl-8 py-1`}
                >
                  <p className="text-[14px] font-semibold uppercase text-muted">
                    Latest Shok Sandesh
                  </p>
                  {activeShokSandesh.length > 0 ? (
                    activeShokSandesh.map((item) => (
                      <div key={item.id} className="space-y-2">
                        <h2 className="text-[24px] sm:text-[26px] font-semibold tracking-[-0.01em] leading-[1.2] text-ink">
                          {item.title}
                        </h2>
                        <p className="text-[16px] leading-[1.6] text-ink/85 max-w-lg">
                          {item.description}
                        </p>
                        <p className="text-[13px] font-medium text-muted">
                          {item.date}
                          {item.time ? ` · ${item.time}` : ""}
                          {item.venue ? ` · ${item.venue}` : ""}
                        </p>
                      </div>
                    ))
                  ) : (
                    <>
                      <h2 className="text-[24px] sm:text-[26px] font-semibold tracking-[-0.01em] leading-[1.2] text-ink">
                        {LATEST_SHOK_SANDESH.title}
                      </h2>
                      <p className="text-[16px] leading-[1.6] text-ink/85 max-w-lg">
                        {LATEST_SHOK_SANDESH.body}
                      </p>
                    </>
                  )}
                  <p className="pt-2 text-[14px] leading-[1.6] text-muted">
                    Shared respectfully with all Samaj families.
                  </p>
                </div>

                {isApproved ? (
                  <div className="lg:col-span-6 space-y-5">
                    <div className="space-y-1">
                      <p className="text-[14px] font-semibold uppercase text-primary">
                        Today · 28 December
                      </p>
                      <h2 className="text-[24px] sm:text-[26px] font-semibold tracking-[-0.01em] leading-[1.2] text-ink">
                        Birthdays & anniversaries
                      </h2>
                    </div>
                    <ul className="divide-y divide-border border-t border-b border-border">
                      {TODAY_CELEBRATIONS_HIGHLIGHT.map((item) => {
                        const [label, name] = item.split(" · ");
                        return (
                          <li
                            key={item}
                            className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 py-4"
                          >
                            <span className="text-[16px] font-semibold text-ink">
                              {name}
                            </span>
                            <span className="text-[14px] font-semibold uppercase text-muted">
                              {label}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                    <p className="text-[14px] leading-[1.6] text-muted">
                      Opted-in families receive automated wishes from the Samaj
                      office.
                    </p>
                  </div>
                ) : null}
              </div>
            </div>
          </section>

          {/* 6. TRUST / COMMITTEE MEMBERS — Public & Member (with portraits) */}
          <section className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-10 lg:py-16">
            <div className="mx-auto max-w-[828px] space-y-6">
              <div className="space-y-1 text-left">
                <Eyebrow>Trust & Leadership</Eyebrow>
                <h2 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.01em] leading-[1.2] text-ink">
                  Meet the trust & committee
                </h2>
                <p className="text-[16px] font-normal leading-[1.6] text-muted">
                  The members who serve and support our Samaj.
                </p>
              </div>

              {/* Mobile compact rows (< md): 80px photo left, details right */}
              <div className="md:hidden flex flex-col gap-3">
                {COMMITTEE_MEMBERS.map((member) => (
                  <article
                    key={member.id}
                    className="flex items-center gap-4 rounded-2xl border border-border bg-surface p-3"
                  >
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-neutral-tint">
                      <Image
                        src={member.photoUrl}
                        alt={`${member.name}, ${member.role} of Akola Agrawal Samaj`}
                        fill
                        sizes="80px"
                        className="object-cover object-top"
                      />
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <h3 className="text-[16px] font-semibold leading-[1.2] text-ink truncate">
                        {member.name}
                      </h3>
                      <p className="text-[14px] font-semibold uppercase text-primary leading-[1.3]">
                        {member.role}
                      </p>
                      <p className="text-[14px] font-normal text-muted truncate">
                        {member.profession}
                      </p>
                    </div>
                  </article>
                ))}
              </div>

              {/* Desktop/Tablet centered 4:5 cards (max 260px, 24px gap) */}
              <div className="hidden md:grid md:grid-cols-3 justify-center gap-6">
                {COMMITTEE_MEMBERS.map((member, idx) => (
                  <PhotoRevealCard
                    key={member.id}
                    delay={idx * 0.08}
                    className="mx-auto w-full max-w-[260px]"
                  >
                    <article className="space-y-3">
                      <HoverZoomPhoto
                        src={member.photoUrl}
                        alt={`${member.name}, ${member.role} of Akola Agrawal Samaj`}
                        aspectClass="aspect-[4/5]"
                        objectPosition="object-top"
                      />
                      <div className="space-y-0.5">
                        <p className="text-[14px] font-semibold uppercase text-primary leading-[1.3]">
                          {member.role}
                        </p>
                        <h3 className="text-[18px] font-semibold tracking-[-0.01em] leading-[1.2] text-ink">
                          {member.name}
                        </h3>
                        <p className="text-[14px] font-normal leading-[1.6] text-muted">
                          {member.profession}
                        </p>
                      </div>
                    </article>
                  </PhotoRevealCard>
                ))}
              </div>
            </div>
          </section>

          {/* PRIVATE MEMBER-ONLY HOME SECTIONS */}
          {isApproved ? (
            <>
              {/* 7. RECENT GALLERY PHOTOS — Explicit aspect-[4/3] + eager load so never blank */}
              <section className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 pb-12 sm:pb-16 lg:pb-24 space-y-10">
                <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                  <div className="space-y-2">
                    <Eyebrow>Community life</Eyebrow>
                    <h2 className="text-[32px] font-bold tracking-[-0.01em] leading-[1.2] text-ink">
                      Recent gallery photos
                    </h2>
                  </div>
                  <Link
                    href="/gallery"
                    className="text-[14px] font-semibold text-primary hover:underline"
                  >
                    View all albums →
                  </Link>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <PhotoRevealCard className="lg:col-span-7">
                    <figure className="flex flex-col gap-3">
                      <HoverZoomPhoto
                        src={featuredAlbum.photoUrl}
                        alt={`${featuredAlbum.title} at ${featuredAlbum.venue}`}
                        aspectClass="aspect-[4/3]"
                      />
                      <figcaption className="flex flex-wrap items-baseline justify-between gap-2 px-1">
                        <div>
                          <span className="text-[18px] font-bold text-ink">
                            {featuredAlbum.title}
                          </span>
                          <span className="ml-3 text-[14px] text-muted">
                            {featuredAlbum.date} · {featuredAlbum.venue}
                          </span>
                        </div>
                        <span className="text-[14px] font-medium text-muted whitespace-nowrap">
                          {featuredAlbum.photoCount} photos
                        </span>
                      </figcaption>
                    </figure>
                  </PhotoRevealCard>

                  <div className="lg:col-span-5">
                    {secondaryAlbums.map((album, idx) => (
                      <PhotoRevealCard
                        key={album.id}
                        delay={0.1 * (idx + 1)}
                      >
                        <figure className="flex flex-col gap-3">
                          <HoverZoomPhoto
                            src={album.photoUrl}
                            alt={`${album.title} at ${album.venue}`}
                            aspectClass="aspect-[4/3]"
                          />
                          <figcaption className="flex flex-wrap items-baseline justify-between gap-2 px-1">
                            <div>
                              <span className="text-[18px] font-bold text-ink">
                                {album.title}
                              </span>
                              <span className="ml-2 text-[14px] text-muted">
                                {album.date} · {album.venue}
                              </span>
                            </div>
                            <span className="text-[14px] font-medium text-muted whitespace-nowrap">
                              {album.photoCount} photos
                            </span>
                          </figcaption>
                        </figure>
                      </PhotoRevealCard>
                    ))}
                  </div>
                </div>
              </section>
            </>
          ) : null}

          {/* 8. CONTACT STRIP — Public & Member */}
          <section className="bg-dark-maroon text-white">
            <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-4 space-y-2">
                  <p className="text-[14px] font-semibold uppercase text-white/75">
                    Samaj office
                  </p>
                  <h2 className="text-[24px] font-bold tracking-[-0.01em] leading-[1.2] text-white">
                    Speak with the office
                  </h2>
                </div>

                <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-6 text-[14px]">
                  <div className="flex items-start gap-3">
                    <Phone
                      className="mt-1 h-4 w-4 shrink-0 text-white/75"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-semibold text-white">
                        {SITE_META.officePhone}
                      </p>
                      <p className="text-white/75 flex items-center gap-1.5 mt-1">
                        <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                        {SITE_META.officeEmail}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <MapPin
                      className="mt-1 h-4 w-4 shrink-0 text-white/75"
                      aria-hidden="true"
                    />
                    <p className="text-white/85 leading-[1.6]">
                      {SITE_META.address}
                    </p>
                  </div>
                </div>

                <div className="lg:col-span-2 flex lg:justify-end">
                  <Link
                    href={isApproved ? "/contact" : "/auth"}
                    className="inline-flex h-12 items-center justify-center rounded-[10px] bg-surface px-6 text-[14px] font-semibold text-primary transition-colors hover:bg-tint whitespace-nowrap"
                  >
                    {isApproved ? "Contact us" : "Sign in"}
                  </Link>
                </div>
              </div>
            </div>
          </section>
        </main>

        <SiteFooter className="pb-24 lg:pb-6" />
        <BottomNav mode="member" />
      </div>
    </HomeMotionProvider>
  );
}
