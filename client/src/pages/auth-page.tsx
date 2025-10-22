import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginFormSchema } from "@shared/schema";
import { useLocation } from "wouter";
import { Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { z } from "zod";
import { RecoveryPasswordPopup } from "@/components/popup/recovery-password-popup";
import { useEffect } from "react";

type LoginFormData = z.infer<typeof loginFormSchema>;

export default function AuthPage() {
  const { user, loginMutation, showRecoveryPopup, setShowRecoveryPopup, recoveryPassword } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  // Debug popup state
  useEffect(() => {
    console.log("Auth page state:", {
      showRecoveryPopup,
      recoveryPassword,
      user
    });
  }, [showRecoveryPopup, recoveryPassword, user]);

  // Only redirect if authenticated and not showing recovery popup
  useEffect(() => {
    if (user && !showRecoveryPopup) {
      setLocation("/");
    }
  }, [user, showRecoveryPopup, setLocation]);

  const handleLogin = async (data: LoginFormData) => {
    try {
      await loginMutation.mutateAsync(data);
    } catch (error) {
      console.error("Login error:", error);
      toast({
        title: "Login failed",
        description: error instanceof Error ? error.message : "An error occurred during login",
        variant: "destructive",
      });
    }
  };

  return (
    <>
      <div className="min-h-screen flex">
        <div className="flex-1 flex items-center justify-center p-4 lg:p-8">
          <div className="w-full max-w-md">
            <Card>
            <CardHeader>
              <CardTitle>WasserDB - Admin Login</CardTitle>
            </CardHeader>
            <CardContent>
              <LoginForm onSubmit={handleLogin} isLoading={loginMutation.isPending} />
            </CardContent>
          </Card>
          </div>
        </div>

        <div className="hidden lg:flex flex-1 bg-muted items-center justify-center p-8">
          <div className="max-w-md">
            <h1 className="text-4xl font-bold mb-4">Welcome to WasserDB</h1>
            <p className="text-lg text-muted-foreground">
              Manage your inventory efficiently with our powerful inventory management system.
              Track stock levels, manage categories, and monitor inventory with ease.
            </p>
          </div>
        </div>
      </div>

      {recoveryPassword && (
        <RecoveryPasswordPopup 
          open={showRecoveryPopup} 
          onOpenChange={(open) => {
            console.log("Popup open state changing to:", open);
            setShowRecoveryPopup(open);
            if (!open) {
              setLocation("/");
            }
          }} 
        />
      )}
    </>
  );
}

function LoginForm({ onSubmit, isLoading }: { onSubmit: (_data: LoginFormData) => void, isLoading: boolean }) {
  const { register, handleSubmit, formState: { errors } } = useForm<LoginFormData>({
    resolver: zodResolver(loginFormSchema),
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <Label htmlFor="username">Username</Label>
        <Input id="username" {...register("username")} />
        {errors.username && <p className="text-sm text-destructive">{errors.username.message?.toString()}</p>}
      </div>

      <div>
        <Label htmlFor="password">Password</Label>
        <Input type="password" id="password" {...register("password")} />
        {errors.password && <p className="text-sm text-destructive">{errors.password.message?.toString()}</p>}
      </div>

      <Button type="submit" className="w-full" disabled={isLoading}>
        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Login
      </Button>
    </form>
  );
}