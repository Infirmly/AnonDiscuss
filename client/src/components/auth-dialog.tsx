import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { generateAnonymousId } from "@/lib/anonymous";
import { KeyRound, Eye, EyeOff } from "lucide-react";

interface AuthDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AuthDialog({ open, onOpenChange }: AuthDialogProps) {
  const { login, register, loginLoading, registerLoading, loginError, registerError } = useAuth();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [loginData, setLoginData] = useState({
    anonymousName: "",
    password: "",
  });
  const [registerData, setRegisterData] = useState({
    anonymousName: generateAnonymousId(),
    email: "",
    password: "",
  });

  const handleLogin = () => {
    if (!loginData.anonymousName.trim() || !loginData.password.trim()) {
      toast({ title: "Please fill in all fields", variant: "destructive" });
      return;
    }

    login(loginData, {
      onSuccess: () => {
        toast({ title: "Logged in successfully!" });
        onOpenChange(false);
        setLoginData({ anonymousName: "", password: "" });
      },
      onError: (error: any) => {
        toast({ 
          title: "Login failed", 
          description: error?.message || "Invalid credentials",
          variant: "destructive" 
        });
      },
    });
  };

  const handleRegister = () => {
    if (!registerData.anonymousName.trim() || !registerData.password.trim()) {
      toast({ title: "Please fill in all required fields", variant: "destructive" });
      return;
    }

    if (registerData.password.length < 6) {
      toast({ title: "Password must be at least 6 characters", variant: "destructive" });
      return;
    }

    register(registerData, {
      onSuccess: () => {
        toast({ title: "Account created successfully!" });
        onOpenChange(false);
        setRegisterData({ 
          anonymousName: generateAnonymousId(), 
          email: "", 
          password: "" 
        });
      },
      onError: (error: any) => {
        toast({ 
          title: "Registration failed", 
          description: error?.message || "Failed to create account",
          variant: "destructive" 
        });
      },
    });
  };

  const generateNewAnonymousName = () => {
    setRegisterData({ ...registerData, anonymousName: generateAnonymousId() });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <KeyRound className="h-5 w-5" />
            <span>Join AnonForum</span>
          </DialogTitle>
        </DialogHeader>
        
        <Tabs defaultValue="register" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="register">Create Account</TabsTrigger>
            <TabsTrigger value="login">Sign In</TabsTrigger>
          </TabsList>
          
          <TabsContent value="register" className="space-y-4">
            <div className="space-y-4">
              <div>
                <Label htmlFor="register-anonymous-name">Anonymous Name</Label>
                <div className="flex space-x-2 mt-1">
                  <Input
                    id="register-anonymous-name"
                    value={registerData.anonymousName}
                    onChange={(e) => setRegisterData({ ...registerData, anonymousName: e.target.value })}
                    placeholder="Anonymous_1234"
                  />
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm"
                    onClick={generateNewAnonymousName}
                    className="whitespace-nowrap"
                  >
                    Generate
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  This will be your identity on the forum (visible to others)
                </p>
              </div>
              
              <div>
                <Label htmlFor="register-email">Email (Optional)</Label>
                <Input
                  id="register-email"
                  type="email"
                  value={registerData.email}
                  onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })}
                  placeholder="your.email@example.com"
                />
                <p className="text-sm text-muted-foreground mt-1">
                  For account recovery only - never shared publicly
                </p>
              </div>
              
              <div>
                <Label htmlFor="register-password">Password</Label>
                <div className="relative">
                  <Input
                    id="register-password"
                    type={showPassword ? "text" : "password"}
                    value={registerData.password}
                    onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
                    placeholder="At least 6 characters"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
              
              <Button 
                onClick={handleRegister} 
                disabled={registerLoading}
                className="w-full"
              >
                {registerLoading ? "Creating Account..." : "Create Account"}
              </Button>
              
              {registerError && (
                <p className="text-sm text-destructive">
                  {registerError.message || "Failed to create account"}
                </p>
              )}
            </div>
          </TabsContent>
          
          <TabsContent value="login" className="space-y-4">
            <div className="space-y-4">
              <div>
                <Label htmlFor="login-anonymous-name">Anonymous Name</Label>
                <Input
                  id="login-anonymous-name"
                  value={loginData.anonymousName}
                  onChange={(e) => setLoginData({ ...loginData, anonymousName: e.target.value })}
                  placeholder="Anonymous_1234"
                />
              </div>
              
              <div>
                <Label htmlFor="login-password">Password</Label>
                <div className="relative">
                  <Input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    value={loginData.password}
                    onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                    placeholder="Your password"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
              
              <Button 
                onClick={handleLogin} 
                disabled={loginLoading}
                className="w-full"
              >
                {loginLoading ? "Signing In..." : "Sign In"}
              </Button>
              
              {loginError && (
                <p className="text-sm text-destructive">
                  {loginError.message || "Invalid credentials"}
                </p>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}