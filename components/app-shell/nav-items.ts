import {
  Banknote,
  BookOpenText,
  ChartNoAxesCombined,
  Gem,
  LayoutGrid,
  NotebookPen,
  Users,
} from "lucide-react";

export const navItems = [
  {href: "/", label: "Home", icon: LayoutGrid},
  {href: "/cash/rokda", label: "Rokda", icon: BookOpenText},
  {href: "/cash/new-notes", label: "New notes", icon: Banknote},
  {href: "/trading-investment", label: "Trading", icon: ChartNoAxesCombined},
  {href: "/gold-wealth", label: "Gold", icon: Gem},
  {href: "/notebook", label: "Notebook", icon: NotebookPen},
] as const;

/** Opened less often, so on a phone it's in the menu at the top rather than in the tab bar. */
export const peopleItem = {href: "/people", label: "People", icon: Users} as const;
