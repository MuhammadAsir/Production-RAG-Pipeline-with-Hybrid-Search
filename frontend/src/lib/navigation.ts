import {
  GitBranch,
  LayoutDashboard,
  MessageSquare,
  Search,
  FileText,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Documents", href: "/documents", icon: FileText },
  { label: "Chat", href: "/chat", icon: MessageSquare },
  { label: "Search", href: "/search", icon: Search },
  { label: "Pipeline", href: "/pipeline", icon: GitBranch },
];
