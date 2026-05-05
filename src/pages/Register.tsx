"use client";

import { useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Hash, Loader2 } from "lucide-react";
import { useAppDispatch } from "@/store/hooks";
import { signup } from "@/store/middleware/authMiddleware";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

// Zod Schema
const registerSchema = z.object({
  email: z
    .string()
    .min(1, "Email is required")
    .email("Invalid email address"),
  username: z
    .string()
    .min(2, "Username must be at least 2 characters")
    .max(32, "Username too long")
    .regex(/^[a-zA-Z0-9_]+$/, "Only letters, numbers, and _ allowed"),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters"),
});

type RegisterFormData = z.infer<typeof registerSchema>;

const Register = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const dispatch = useAppDispatch();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (data: RegisterFormData) => {
    try {
      await signup(dispatch, data.username, data.email, data.password);
      
      toast({
        title: "Account created!",
        description: "Welcome to Discord Clone!",
      });
      navigate("/channels/@me");
    } catch (error: any) {
      toast({
        title: "Registration failed",
        description: error.message || "Could not create account",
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
          <h1 className="text-2xl font-bold text-foreground mb-2">Create an account</h1>
          <p className="text-muted-foreground">Join the conversation today!</p>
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
                type="email"
                {...register("email")}
                className="mt-2 bg-secondary border-none text-foreground"
                placeholder="Enter your email"
              />
              {errors.email && (
                <p className="text-xs text-destructive mt-1">{errors.email.message}</p>
              )}
            </div>

            {/* Username */}
            <div>
              <Label htmlFor="username" className="text-muted-foreground uppercase text-xs font-bold">
                Username
              </Label>
              <Input
                id="username"
                type="text"
                {...register("username")}
                className="mt-2 bg-secondary border-none text-foreground"
                placeholder="Choose a username"
              />
              {errors.username && (
                <p className="text-xs text-destructive mt-1">{errors.username.message}</p>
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
                  Creating account...
                </>
              ) : (
                "Continue"
              )}
            </Button>
          </form>

          {/* Login Link */}
          <div className="mt-4 text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link to="/login" className="text-primary hover:underline">
              Log In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;