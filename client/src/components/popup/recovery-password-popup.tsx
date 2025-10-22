import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useAuth } from "@/hooks/use-auth";
import { useEffect, useState } from "react";
import { Copy, Check } from "lucide-react";

interface RecoveryPasswordPopupProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RecoveryPasswordPopup({ open, onOpenChange }: RecoveryPasswordPopupProps) {
  const { recoveryPassword } = useAuth();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (copied) {
      const timer = setTimeout(() => setCopied(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [copied]);

  const handleCopy = async () => {
    if (recoveryPassword) {
      await navigator.clipboard.writeText(recoveryPassword);
      setCopied(true);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>First-time Login Successful</DialogTitle>
          <DialogDescription>
            Please save your recovery password. You will need this for future logins.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/50">
            <code className="text-lg font-mono">{recoveryPassword}</code>
            <Button
              variant="outline"
              size="icon"
              onClick={handleCopy}
              className="h-8 w-8"
            >
              {copied ? (
                <Check className="h-4 w-4 text-green-500" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </Button>
          </div>

          <div className="text-sm text-muted-foreground">
            <p className="font-semibold mb-2">Important:</p>
            <ul className="list-disc list-inside space-y-1">
              <li>Save this password in a secure location</li>
              <li>You will need it for future logins</li>
              <li>This password <b>cannot be recovered</b> if lost</li>
              <li>This password cannot be used to change your password, it can only be used to login</li>
            </ul>
          </div>

          <Button 
            className="w-full" 
            onClick={() => onOpenChange(false)}
          >
            I have saved my recovery password
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
