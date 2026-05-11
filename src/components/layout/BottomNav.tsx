import { LayoutDashboard, Calendar, PartyPopper } from "lucide-react";
import { NavLink } from "@/components/NavLink";

const items = [
  { title: "Início", url: "/admin", icon: LayoutDashboard },
  { title: "Agenda", url: "/admin/agenda", icon: Calendar },
  { title: "Eventos", url: "/admin/eventos", icon: PartyPopper },
];

export function BottomNav() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border md:hidden">
      <div className="flex items-center justify-around h-16 px-1">
        {items.map((item) => (
          <NavLink
            key={item.title}
            to={item.url}
            end={item.url === "/admin"}
            className="flex flex-col items-center gap-0.5 px-2 py-1 text-muted-foreground transition-colors rounded-lg min-w-0"
            activeClassName="text-primary"
          >
            <item.icon className="w-5 h-5" />
            <span className="text-[10px] font-medium truncate">{item.title}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}