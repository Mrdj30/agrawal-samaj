"use client";

import * as React from "react";
import {
  BookOpen,
  Briefcase,
  CalendarHeart,
  Droplets,
  Heart,
  Home,
  User,
  Users,
} from "lucide-react";
import { WorkspaceShell, type SidebarItem } from "@/components";
import { ApprovedGate } from "@/components/auth/ApprovedGate";
import { useAuth } from "@/components/auth/AuthContext";

export const MEMBER_SIDEBAR_ITEMS: SidebarItem[] = [
  { label: "Community home", href: "/", icon: <Home className="h-4 w-4" /> },

  {
    group: "DIRECTORY",
    label: "Family directory",
    href: "/directory",
    icon: <BookOpen className="h-4 w-4" />,
  },
  {
    group: "DIRECTORY",
    label: "Business",
    href: "/business",
    icon: <Briefcase className="h-4 w-4" />,
  },
  {
    group: "DIRECTORY",
    label: "Matrimonial",
    href: "/matrimonial",
    icon: <Heart className="h-4 w-4" />,
  },

  {
    group: "SUPPORT",
    label: "Blood SOS",
    href: "/blood-sos",
    icon: <Droplets className="h-4 w-4" />,
  },
  {
    group: "SUPPORT",
    label: "Birthdays & anniversaries",
    href: "/birthdays",
    icon: <CalendarHeart className="h-4 w-4" />,
  },

  {
    group: "MY ACCOUNT",
    label: "My Family",
    href: "/my-family",
    icon: <Users className="h-4 w-4" />,
  },
  {
    group: "MY ACCOUNT",
    label: "Profile",
    href: "/profile",
    icon: <User className="h-4 w-4" />,
  },
];

export function MemberShell({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();

  return (
    <ApprovedGate>
      <WorkspaceShell
        workspaceLabel="Member Portal"
        sidebarEyebrow="Menu"
        sidebarItems={MEMBER_SIDEBAR_ITEMS}
        userName={user?.name ?? "Kavita Goyal"}
      >
        {children}
      </WorkspaceShell>
    </ApprovedGate>
  );
}
