import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2 } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { createChannel } from "@/store/slices/channelsSlice";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

const channelSchema = z.object({
  name: z
    .string()
    .min(1, "Channel name is required")
    .max(100, "Max 100 characters")
    .regex(/^[^#:@]+$/, "Invalid characters: #, :, @ not allowed")
    .refine((val) => val.trim().length > 0, "Cannot be empty"),
});

type CreateChannelFormData = z.infer<typeof channelSchema>;

interface CreateChannelDialogProps {
  open: boolean;
  onClose: () => void;
  serverId: string;
  type: "text" | "voice";
}

export const CreateChannelDialog = ({
  open,
  onClose,
  serverId,
  type,
}: CreateChannelDialogProps) => {
  const dispatch = useAppDispatch();
  const { loading: isLoading } = useAppSelector((state) => state.channels);
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<CreateChannelFormData>({
    resolver: zodResolver(channelSchema),
    mode: "onChange",
  });

  const channelTypeLabel = type === "text" ? "Text" : "Voice";

  const onSubmit = async (data: CreateChannelFormData) => {
    try {
      await dispatch(
        createChannel({
          name: data.name.trim(),
          type,
          serverId,
        })
      ).unwrap();

      toast({
        title: "Channel created!",
        description: `The ${type} channel "${data.name}" has been created.`,
      });

      handleClose();
    } catch (error: any) {
      toast({
        title: "Creation failed",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent
        className="sm:max-w-md w-[95vw] bg-[#2f3136] text-[#dcddde] border-none rounded-lg p-4 sm:p-6"
        aria-describedby="create-channel-desc"
      >
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-white flex items-center text-center justify-center gap-2">
            Create {channelTypeLabel} Channel
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-6">
          {/* Channel Name */}
          <div>
            <Input
              id="channel-name"
              placeholder={`Enter ${type} channel name`}
              {...register("name")}
              disabled={isLoading || isSubmitting}
              className={`mt-2 bg-[#202225] border-none text-[#dcddde] rounded-md p-3 focus:ring-2 focus:ring-[#5865f2] transition-all ${errors.name
                  ? "ring-2 ring-red-500 focus:ring-red-500"
                  : ""
                } ${isLoading || isSubmitting
                  ? "opacity-50 cursor-not-allowed"
                  : ""
                }`}
            />
            {errors.name && (
              <p className="text-red-400 text-xs mt-1">
                {errors.name.message}
              </p>
            )}
          </div>

          {/* Footer */}
          <DialogFooter className="flex flex-col sm:flex-row gap-3 sm:gap-0 sm:justify-end mt-8">
            <Button
              type="submit"
              disabled={isLoading || isSubmitting || !!errors.name}
              className="w-full sm:w-auto bg-[#5865f2] text-white hover:bg-[#4752c4] rounded-md disabled:opacity-50 flex items-center justify-center"
            >
              {(isLoading || isSubmitting) ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create Channel"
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