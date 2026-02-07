"use client";

import { JSX, useState } from "react";

interface PropsAlert {
  Icon?: JSX.Element | string;
  component: JSX.Element | null;
  isOpen?: boolean;
  onClose?: () => void;
  onOpen?: () => void;
}

export default function Alert({
  Icon,
  component,
  isOpen: externalIsOpen,
  onClose,
  onOpen,
}: PropsAlert) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = externalIsOpen !== undefined ? externalIsOpen : internalOpen;

  const toggleAlert = () => {
    // إذا كان هناك تحكم خارجي
    if (externalIsOpen !== undefined) {
      if (open) {
        // إذا مفتوح → أغلق
        onClose?.();
      } else {
        // إذا مغلق → افتح
        onOpen?.();
      }
    } else {
      // التحكم الداخلي
      setInternalOpen(!open);
    }
  };

  const handleClose = () => {
    if (onClose) {
      onClose();
    } else {
      setInternalOpen(false);
    }
  };

  return (
    <>
      <button
        onClick={toggleAlert}
        className="  p-1 rounded-2xl  backdrop-blur-2xl
                     bg-gradient-to-br from-[#0f1f44]/90 via-[#0d1a38]/95 to-[#0a1429]/90
                     border border-cyan-500/30 shadow-2xl
                     ring-2 ring-cyan-400/20
                     transition-all duration-500 hover:scale-110 hover:ring-cyan-400/50
                     hover:shadow-[0_0_40px_rgba(56,189,248,0.5)]"
      >
        <div
          className="absolute inset-0 bg-gradient-to-tr from-cyan-400/20 to-transparent 
        opacity-0 group-hover:opacity-100 transition-opacity duration-700"
        />

        <span className="text-white font-bold flex justify-center items-center h-full">
          {Icon}
        </span>
      </button>
      {/* الفورم */}
      {open && <div onClick={handleClose}>{component}</div>}
    </>
  );
}
