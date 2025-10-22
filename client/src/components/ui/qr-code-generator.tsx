import React from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { QrCode } from "lucide-react";
import { AssetWithProductAPI } from "@shared/schema";
import { QRCodeSVG } from "qrcode.react";

interface QRCodeGeneratorProps {
  asset: AssetWithProductAPI;
}

export function QRCodeGenerator({ asset }: QRCodeGeneratorProps) {
  const [open, setOpen] = React.useState(false);

  const qrValue = JSON.stringify({
    id: asset.id,
    identificationNumber: asset.identificationNumber,
    product: asset.product ? {
      name: asset.product.name,
      brand: asset.product.brand,
      model: asset.product.model,
    } : null,
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon">
          <QrCode className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Asset QR Code</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col items-center justify-center p-4">
          <QRCodeSVG
            value={qrValue}
            size={256}
            level="H"
            includeMargin={true}
          />
          <p className="mt-4 text-sm text-muted-foreground">
            Scan this QR code to view asset details
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}