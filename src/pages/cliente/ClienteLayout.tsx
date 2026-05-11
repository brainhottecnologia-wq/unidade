import { Outlet, useNavigate } from "react-router-dom";
import { PartyPopper, Calendar, User, LogOut, Home } from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { useAuth } from "@/contexts/AuthContext";

const navItems = [
  { title: "Início", url: "/cliente/dashboard", icon: Home },
  { title: "Eventos", url: "/cliente/eventos", icon: Calendar },
  { title: "Perfil", url: "/cliente/perfil", icon: User },
];

export default function ClienteLayout() {
  const navigate = useNavigate();
  const { signOut } = useAuth();

  const handleLogout = async () => {
    await signOut();
    navigate("/cliente/login");
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="h-14 flex items-center justify-between border-b border-border px-4 bg-card/80 backdrop-blur-sm sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
            <PartyPopper className="w-4 h-4 text-primary-foreground" />
          </div>
          <span className="font-display font-bold text-sm">unidade</span>
        </div>
        <button
          onClick={handleLogout}
          className="text-muted-foreground hover:text-foreground transition-colors"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </header>

      {/* Content */}
      <main className="flex-1 p-4 md:p-6 pb-20 max-w-2xl mx-auto w-full">
        <Outlet />
      </main>

      {/* Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border">
        <div className="flex items-center justify-around h-16 px-1 max-w-2xl mx-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.title}
              to={item.url}
              className="flex flex-col items-center gap-0.5 px-3 py-1 text-muted-foreground transition-colors rounded-lg"
              activeClassName="text-primary"
            >
              <item.icon className="w-5 h-5" />
              <span className="text-[10px] font-medium">{item.title}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
