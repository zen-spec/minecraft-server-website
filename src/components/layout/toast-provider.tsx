"use client";

import { Toaster } from "sonner";

export function ToastProvider() {
  return (
    <Toaster
      theme="dark"
      position="bottom-right"
      toastOptions={{
        style: {
          background: "#171a26",
          border: "1px solid #384161",
          color: "#f1f3f9",
        },
      }}
    />
  );
}
