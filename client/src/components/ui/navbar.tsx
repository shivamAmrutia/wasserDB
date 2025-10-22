import { Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { ChangePasswordForm } from "@/components/forms/change-password-form";
import { LayoutDashboard, Box, Users, LogOut, Lock, Package } from "lucide-react";

export function NavBar() {
  const { logoutMutation } = useAuth();

  return (
    <header className="border-b bg-gradient-to-b from-background to-muted/20">
      <div className="container mx-auto px-4 py-3 flex justify-between items-center">
        <div className="flex items-center gap-8">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            WasserDB
          </h1>
          <nav className="flex gap-6">
            <Link href="/" className="flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors">
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </Link>
            <Link href="/products" className="flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors">
              <Package className="h-4 w-4" />
              Products
            </Link>
            <Link href="/assets" className="flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors">
              <Box className="h-4 w-4" />
              Assets
            </Link>
            <Link href="/staff" className="flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors">
              <Users className="h-4 w-4" />
              Staff
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-4">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="sm" className="flex items-center gap-2">
                <Lock className="h-4 w-4" />
                Change Password
              </Button>
            </SheetTrigger>
            <SheetContent>
              <ChangePasswordForm />
            </SheetContent>
          </Sheet>
          <Button 
            variant="outline" 
            size="sm"
            className="flex items-center gap-2 text-destructive hover:text-destructive" 
            onClick={() => logoutMutation.mutate()}
          >
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </div>
      </div>
    </header>
  );
}