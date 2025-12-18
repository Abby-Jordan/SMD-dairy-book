import { useState } from "react";
import { useLocation } from "wouter";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowRight, Lock, Mail } from "lucide-react";
import logoUrl from '@assets/generated_images/minimalist_dairy_ledger_logo.png';
import bgUrl from '@assets/generated_images/serene_dairy_farm_landscape.png';
import { useMutation } from "@tanstack/react-query";
import { login } from "@/lib/api";
import { toast } from "sonner";

export default function LoginPage() {
  const [, setLocation] = useLocation();
  const loginToStore = useStore((state) => state.login);
  const [email, setEmail] = useState("owner@dairybook.com");
  const [password, setPassword] = useState("password");

  const loginMutation = useMutation({
    mutationFn: () => login({ email, password }),
    onSuccess: ({ user }) => {
      loginToStore(user);
      setLocation("/shops");
    },
    onError: (err: Error) => {
      toast.error(err.message || "Unable to login");
    },
  });

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    loginMutation.mutate();
  };

  return (
    <div className="min-h-screen flex w-full">
      {/* Left Side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center space-y-2">
            <img src={logoUrl} alt="Logo" className="h-12 w-12 mx-auto rounded-lg shadow-sm mb-4" />
            <h1 className="text-3xl font-heading font-bold tracking-tight text-foreground">Welcome back</h1>
            <p className="text-muted-foreground">Enter your credentials to access your business dashboard</p>
          </div>

          <Card className="border-border shadow-lg">
            <CardHeader>
              <CardTitle>Sign In</CardTitle>
              <CardDescription>Use 'owner@dairybook.com' to login</CardDescription>
            </CardHeader>
            <form onSubmit={handleLogin}>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input 
                      id="email" 
                      type="email" 
                      placeholder="name@example.com" 
                      className="pl-9"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input 
                      id="password" 
                      type="password" 
                      placeholder="••••••••" 
                      className="pl-9"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <Button 
                  type="submit" 
                  className="w-full font-medium" 
                  size="lg"
                  disabled={loginMutation.isPending}
                >
                  {loginMutation.isPending ? "Signing in..." : "Sign In"}
                  {!loginMutation.isPending && <ArrowRight className="ml-2 h-4 w-4" />}
                </Button>
              </CardFooter>
            </form>
          </Card>

          <p className="text-center text-sm text-muted-foreground">
            Don't have an account? <a href="#" className="text-primary hover:underline font-medium">Contact Support</a>
          </p>
        </div>
      </div>

      {/* Right Side - Image */}
      <div className="hidden lg:block w-1/2 relative bg-black">
        <div className="absolute inset-0 bg-cover bg-center opacity-60" style={{ backgroundImage: `url(${bgUrl})` }}></div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex flex-col justify-end p-12 text-white">
          <blockquote className="space-y-4 max-w-lg">
            <p className="text-2xl font-serif italic">"Manage your dairy business with precision. Track every litre, every rupee, every day."</p>
            <footer className="text-sm font-medium text-white/80">— DairyBook Platform</footer>
          </blockquote>
        </div>
      </div>
    </div>
  );
}
