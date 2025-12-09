import { Link, useLocation } from "wouter";
import { Home, Calendar, CreditCard, LogIn, Menu, X, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";

export default function Navbar() {
  const [location, setLocation] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    setLocation("/");
  };

  const navLinks = [
    { href: "/", label: "Home", icon: Home },
    ...(user?.role === 'owner' ? [{ href: "/add-room", label: "Add Room", icon: Plus }] : []),
    ...(user?.role === 'admin' ? [{ href: "/admin/dashboard", label: "Admin Dashboard", icon: Plus }] : []),
    ...(user && user?.role !== 'admin' ? [{ href: "/my-bookings", label: "My Bookings", icon: Calendar }] : []),
    { href: "/subscription", label: "Subscription", icon: CreditCard },
  ];

  return (
    <nav className="sticky top-0 z-50 bg-card border-b border-border shadow-sm">
      <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-6">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="flex items-center gap-2 hover-elevate active-elevate-2 px-1 py-1 rounded-md transition-all ml-[-0.5rem]">
            <img
              src="/generated_images/Baseraa logo.png" 
              alt="Baseraa Logo"
              style={{ height: '4rem' }
            
            }
              className="w-auto"
            />
          </Link>

          <div className="hidden md:flex items-center gap-6 mr-4">
            {navLinks.map((link) => (
              <Link key={link.href} href={link.href}>
                <Button
                  variant={location === link.href ? "default" : "ghost"}
                  size="sm"
                  className="gap-2"
                  data-testid={`link-${link.label.toLowerCase().replace(" ", "-")}`}
                >
                  <link.icon className="w-4 h-4" />
                  {link.label}
                </Button>
              </Link>
            ))}
            {user ? (
              <div className="flex items-center gap-3">
                <span className="text-sm text-muted-foreground">Hi, {user.name}</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLogout}
                  data-testid="button-logout"
                >
                  Logout
                </Button>
              </div>
            ) : (
              <Link href="/login">
                <Button
                  size="sm"
                  className="gap-2"
                  data-testid="button-login"
                >
                  <LogIn className="w-4 h-4" />
                  Login
                </Button>
              </Link>
            )}
          </div>

          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            data-testid="button-mobile-menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </Button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-border bg-card">
          <div className="px-4 py-3 space-y-2">
            {navLinks.map((link) => (
              <Link key={link.href} href={link.href}>
                <Button
                  variant={location === link.href ? "default" : "ghost"}
                  className="w-full justify-start gap-2"
                  onClick={() => setMobileMenuOpen(false)}
                  data-testid={`mobile-link-${link.label.toLowerCase().replace(" ", "-")}`}
                >
                  <link.icon className="w-4 h-4" />
                  {link.label}
                </Button>
              </Link>
            ))}
            {user ? (
              <>
                <div className="px-3 py-2 text-sm text-muted-foreground">Hi, {user.name}</div>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    handleLogout();
                    setMobileMenuOpen(false);
                  }}
                  data-testid="mobile-button-logout"
                >
                  Logout
                </Button>
              </>
            ) : (
              <Link href="/login">
                <Button
                  className="w-full gap-2"
                  onClick={() => setMobileMenuOpen(false)}
                  data-testid="mobile-button-login"
                >
                  <LogIn className="w-4 h-4" />
                  Login
                </Button>
              </Link>
            )}
          </div>
        </div>
      )}


    </nav>
  );
}
