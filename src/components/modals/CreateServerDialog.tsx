import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Upload, X } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { createServer } from "@/store/slices/serversSlice";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

// Zod Schema
const createServerSchema = z.object({
  name: z
    .string()
    .min(1, "Server name is required")
    .max(100, "Server name must be 100 characters or less")
    .refine((val) => val.trim().length > 0, {
      message: "Server name cannot be just whitespace",
    }),
});

type CreateServerFormData = z.infer<typeof createServerSchema>;

interface CreateServerDialogProps {
  open: boolean;
  onClose: () => void;
}

export const CreateServerDialog = ({ open, onClose }: CreateServerDialogProps) => {
  const dispatch = useAppDispatch();
  const { loading: isLoading } = useAppSelector((state) => state.servers);
  const { toast } = useToast();

  const [iconFile, setIconFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<CreateServerFormData>({
    resolver: zodResolver(createServerSchema),
    mode: "onChange",
  });

  // Cleanup preview URL on unmount or new file
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;

    if (file) {
      if (!file.type.startsWith("image/")) {
        toast({
          title: "Invalid file type",
          description: "Please upload an image file.",
          variant: "destructive",
        });
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Image must be under 5MB.",
          variant: "destructive",
        });
        return;
      }

      setIconFile(file);
      if (preview) URL.revokeObjectURL(preview);
      setPreview(URL.createObjectURL(file));
    }
  };

  const removeIcon = () => {
    setIconFile(null);
    if (preview) {
      URL.revokeObjectURL(preview);
      setPreview(null);
    }
  };

  const onSubmit = async (data: CreateServerFormData) => {
    try {
      await dispatch(createServer({ name: data.name, iconFile: iconFile || undefined })).unwrap();

      toast({
        title: "Server created!",
        description: "Your new server is ready to use.",
      });

      handleClose();
    } catch (error: any) {
      toast({
        title: "Server creation failed",
        description: error.message || "Failed to create server",
        variant: "destructive",
      });
    }
  };

  const handleClose = () => {
    reset();
    setIconFile(null);
    if (preview) {
      URL.revokeObjectURL(preview);
      setPreview(null);
    }
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent
        className="sm:max-w-md w-[95vw] max-h-[90vh] overflow-y-auto bg-[#2f3136] text-[#dcddde] border-none rounded-lg p-4 sm:p-6"
        aria-describedby="create-server-description"
      >
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-center text-white">Create Your Server</DialogTitle>
          <p id="create-server-description" className="text-sm text-center text-[#b9bbbe] mt-2">
            Give your new server a personality with a name and an icon. You can always change it later.
          </p>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-6">
          {/* Icon Upload */}
          <div className="flex justify-center">
            <div className="relative group">
              <label
                htmlFor="icon-upload"
                className="cursor-pointer block w-24 h-24 sm:w-28 sm:h-28"
              >
                {preview ? (
                  <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden ring-4 ring-[#5865f2] transition-all group-hover:ring-[#4752c4]">
                    <img
                      src={preview}
                      alt="Server icon preview"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black bg-opacity-50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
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
                  onClick={removeIcon}
                  className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                  aria-label="Remove icon"
                >
                  <X className="w-3 h-3" />
                </button>
              )}

              <input
                id="icon-upload"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                disabled={isLoading || isSubmitting}
                className="sr-only"
              />
            </div>
          </div>

          {/* Server Name Input */}
          <div>
            <label htmlFor="server-name" className="text-xs font-semibold text-[#b9bbbe] uppercase">
              Server Name
            </label>
            <Input
              id="server-name"
              placeholder="Enter server name"
              {...register("name")}
              disabled={isLoading || isSubmitting}
              className={`mt-2 bg-[#202225] border-none text-[#dcddde] rounded-md p-3 focus:ring-2 focus:ring-[#5865f2] transition-all ${
                errors.name
                  ? "ring-2 ring-red-500 focus:ring-red-500"
                  : ""
              } ${isLoading || isSubmitting ? "opacity-50 cursor-not-allowed" : ""}`}
            />
            {errors.name && (
              <p className="text-red-400 text-xs mt-1">{errors.name.message}</p>
            )}
          </div>

          {/* Footer Buttons */}
          <DialogFooter className="flex flex-col sm:flex-row gap-3 sm:gap-0 sm:justify-end mt-8"> 
            <Button
              type="submit"
              disabled={isLoading || isSubmitting || !!errors.name}
              className="w-full sm:w-auto bg-[#5865f2] text-white hover:bg-[#4752c4] rounded-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {(isLoading || isSubmitting) ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create Server"
              )}
            </Button>
                   <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isLoading || isSubmitting}
              className="w-full sm:w-auto bg-transparent border-[#4f545c] text-[#dcddde] hover:bg-[#4f545c] hover:text-white rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};