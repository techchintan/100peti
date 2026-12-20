"use client";

import type {LucideIcon, LucideProps} from "lucide-react";
import {Code2, ExternalLink, Home, Image, Receipt, Settings, Users} from "lucide-react";

export function sanityIcon(Icon: LucideIcon, size = 18) {
  function SanityLucideIcon(props: LucideProps) {
    return <Icon size={size} strokeWidth={1.75} {...props} />;
  }

  SanityLucideIcon.displayName = `Sanity${Icon.displayName ?? Icon.name ?? "Icon"}`;
  return SanityLucideIcon;
}

export const StudioIcons = {
  receipt: sanityIcon(Receipt),
  people: sanityIcon(Users),
  home: sanityIcon(Home),
  settings: sanityIcon(Settings),
  openDashboard: sanityIcon(ExternalLink),
  image: sanityIcon(Image),
  code: sanityIcon(Code2),
};
