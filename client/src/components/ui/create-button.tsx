import { Button } from "@/components/ui/button";
import React from "react";

interface CreateButtonProps {
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  children: React.ReactNode;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
}

export function CreateButton({ onClick, children, type = "button", disabled }: CreateButtonProps) {
  return (
    <Button
      className="w-full"
      onClick={onClick}
      type={type}
      disabled={disabled}
    >
      {children}
    </Button>
  );
} 