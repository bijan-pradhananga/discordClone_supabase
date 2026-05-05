import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Upload, X } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useToast } from "@/hooks/use-toast";
import { updateProfile } from "@/store/slices/userSlice";
import { initializeAuth } from "@/store/middleware/authMiddleware";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

const profileSchema = z.object({
  username: z
    .string()
    .min(1, "Username is required")
    .max(32, "Max 32 characters")
    .regex(
      /^[a-zA-Z0-9_]+$/,
      "Only letters, numbers, and underscores allowed"
    )
    .refine((v) => v.trim().length > 0, "Cannot be empty"),
});

type ProfileFormData = z.infer<typeof profileSchema>;

interface EditProfileDialogProps {
  open: boolean;
  onClose: () => void;
}

export const EditProfileDialog = ({
  open,
  onClose,
}: EditProfileDialogProps) => {
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);
  const { updating: isLoading, error } = useAppSelector((state) => state.users);
  const { toast } = useToast();

  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [originalAvatar, setOriginalAvatar] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    watch,
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    mode: "onChange",
  });

  const watchedUsername = watch("username");

  // Sync with user state
  useEffect(() => {
    if (user) {
      reset({ username: user.username });
      setOriginalAvatar(user.avatar || null);
      setPreview(user.avatar || null);
    }
  }, [user, reset]);

  // Cleanup preview URL
  useEffect(() => {
    return () => {
      if (preview && preview.startsWith("blob:")) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast({
        title: "Invalid file",
        description: "Please upload an image.",
        variant: "destructive",
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "Too large",
        description: "Avatar must be under 5MB.",
        variant: "destructive",
      });
      return;
    }

    setAvatarFile(file);
    if (preview && preview.startsWith("blob:")) URL.revokeObjectURL(preview);
    setPreview(URL.createObjectURL(file));
  };

  const removeAvatar = () => {
    setAvatarFile(null);
    if (preview && preview.startsWith("blob:")) {
      URL.revokeObjectURL(preview);
    }
    setPreview(originalAvatar);
  };

  const onSubmit = async (data: ProfileFormData) => {
    try {
      const formData = new FormData();
      formData.append("username", data.username.trim());

      if (avatarFile) {
        formData.append("avatar", avatarFile);
      } else if (preview === null && originalAvatar !== null) {
        // User removed avatar
        formData.append("removeAvatar", "true");
      }

      await dispatch(updateProfile(formData)).unwrap();

      toast({
        title: "Profile updated!",
        description: "Your changes have been saved.",
      });

      await initializeAuth(dispatch);
      handleClose();
    } catch (err: any) {
      toast({
        title: "Update failed",
        description: err.message || "Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleClose = () => {
    reset({ username: user?.username || "" });
    setAvatarFile(null);
    if (preview && preview.startsWith("blob:")) {
      URL.revokeObjectURL(preview);
    }
    setPreview(user?.avatar || null);
    onClose();
  };

  const isDirty =
    avatarFile !== null ||
    watchedUsername !== user?.username ||
    (preview === null && originalAvatar !== null);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent
        className="sm:max-w-md w-[95vw] max-h-[90vh] overflow-y-auto bg-[#2f3136] text-[#dcddde] border-none rounded-lg p-4 sm:p-6"
        aria-describedby="edit-profile-desc"
      >
        <DialogHeader>
          <DialogTitle className="text-2xl text-center font-bold text-white">
            Edit Profile
          </DialogTitle>
          <p
            id="edit-profile-desc"
            className="text-sm text-center text-[#b9bbbe] mt-2"
          >
            Update your username or avatar. Changes apply immediately.
          </p>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-6">
          {/* Avatar */}
          <div className="flex justify-center">
            <div className="relative group">
              <label
                htmlFor="avatar-upload"
                className="cursor-pointer block w-24 h-24 sm:w-28 sm:h-28"
              >
                {preview ? (
                  <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden ring-4 ring-[#5865f2] transition-all group-hover:ring-[#4752c4]">
                    <img
                      src={preview}
                      alt="Avatar preview"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                      <Upload className="w-6 h-6 text-white" />
                    </div>
                  </div>
                ) : (
                  <div className="w-24 h-24 sm:w-28 sm:h-28 bg-[#202225] rounded-full flex flex-col items-center justify-center gap-1 hover:bg-[#2a2d31] transition-colors">
                    <Upload className="w-8 h-8 text-[#b9bbbe]" />
                    <span className="text-xs text-[#b9bbbe]">Upload</span>
                  </div>
                )}
              </label>

              {preview && (
                <button
                  type="button"
                  onClick={removeAvatar}
                  className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                  aria-label="Remove avatar"
                >
                  <X className="w-3 h-3" />
                </button>
              )}

              <input
                id="avatar-upload"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                disabled={isLoading || isSubmitting}
                className="sr-only"
              />
            </div>
          </div>

          {/* Username */}
          <div>
            <label
              htmlFor="username"
              className="text-xs font-semibold text-[#b9bbbe] uppercase"
            >
              Username
            </label>
            <Input
              id="username"
              placeholder="Enter username"
              {...register("username")}
              disabled={isLoading || isSubmitting}
              className={`mt-2 bg-[#202225] border-none text-[#dcddde] rounded-md p-3 focus:ring-2 focus:ring-[#5865f2] transition-all ${
                errors.username
                  ? "ring-2 ring-red-500 focus:ring-red-500"
                  : ""
              } ${
                isLoading || isSubmitting
                  ? "opacity-50 cursor-not-allowed"
                  : ""
              }`}
            />
            {errors.username && (
              <p className="text-red-400 text-xs mt-1">
                {errors.username.message}
              </p>
            )}
            {error && !errors.username && (
              <p className="text-red-400 text-xs mt-1">{error}</p>
            )}
          </div>

          {/* Footer */}
          <DialogFooter className="flex flex-col sm:flex-row gap-3 sm:gap-0 sm:justify-end mt-8">
            <Button
              type="submit"
              disabled={
                isLoading || isSubmitting || !!errors.username || !isDirty
              }
              className="w-full sm:w-auto bg-[#5865f2] text-white hover:bg-[#4752c4] rounded-md disabled:opacity-50 flex items-center justify-center"
            >
              {(isLoading || isSubmitting) ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                "Update Profile"
              )}
            </Button>
                      <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isLoading || isSubmitting}
              className="w-full sm:w-auto bg-transparent border-[#4f545c] text-[#dcddde] hover:bg-[#4f545c] hover:text-white rounded-md disabled:opacity-50"
            >
              Cancel
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};