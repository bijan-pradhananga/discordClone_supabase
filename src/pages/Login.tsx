"use client";

import { useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Hash, Loader2 } from "lucide-react";
import { useAppDispatch } from "@/store/hooks";
import { login } from "@/store/middleware/authMiddleware";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

// Zod schema
const loginSchema = z.object({
  email: z.string().min(1, "Email is required").email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

type LoginFormData = z.infer<typeof loginSchema>;

const Login = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const dispatch = useAppDispatch();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormData) => {
    try {
      await login(dispatch, data.email, data.password);
      toast({ title: "Welcome back!", description: "Logged in successfully." });
      navigate("/channels/@me");
    } catch (error: any) {
      toast({
        title: "Login failed",
        description: error.message || "Invalid email or password",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary rounded-2xl mb-4">
            <Hash className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-2">Welcome back!</h1>
          <p className="text-muted-foreground">We're so excited to see you again!</p>
        </div>

        {/* Form Card */}
        <div className="bg-card rounded-lg p-6 sm:p-8 shadow-xl">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Email */}
            <div>
              <Label htmlFor="email" className="text-muted-foreground uppercase text-xs font-bold">
                Email
              </Label>
              <Input
                id="email"
                type="text"
                {...register("email")}
                className="mt-2 bg-secondary border-none text-foreground"
                placeholder="Enter your email"
              />
              {errors.email && (
                <p className="text-xs text-destructive mt-1">{errors.email.message}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <Label htmlFor="password" className="text-muted-foreground uppercase text-xs font-bold">
                Password
              </Label>
              <Input
                id="password"
                type="password"
                {...register("password")}
                className="mt-2 bg-secondary border-none text-foreground"
                placeholder="Enter your password"
              />
              {errors.password && (
                <p className="text-xs text-destructive mt-1">{errors.password.message}</p>
              )}
            </div>

            {/* Submit */}
            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-primary hover:bg-primary/90 text-white"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Logging in...
                </>
              ) : (
                "Log In"
              )}
            </Button>
          </form>

          {/* Register Link */}
          <div className="mt-4 text-center text-sm text-muted-foreground">
            Need an account?{" "}
            <Link to="/register" className="text-primary hover:underline">
              Register
            </Link>
          </div>

       
        </div>
           {/* Test Credentials */}
          <div className="mt-6 pt-6">
            <p className="text-xs text-muted-foreground text-center font-semibold mb-3">Test Credentials</p>
            <div className="bg-secondary rounded p-3 space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="text-muted-foreground">Email:</span>
                <code className="text-foreground font-mono">test@gmail.com</code>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-muted-foreground">Password:</span>
                <code className="text-foreground font-mono">Password@123</code>
              </div>
            </div>
          </div>
      </div>
    </div>
  );
};

export default Login;