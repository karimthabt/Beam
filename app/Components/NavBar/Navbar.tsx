"use client";
import { menuSections } from "@/Types/globals-data";
import Link from "next/link";
import { useState } from "react";

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);

  const toggleMenu = () => setIsOpen((prev) => !prev);
  const closeMenu = () => setIsOpen(false);

  return (
    <nav className="w-full bg-gradient-to-r from-yellow-600 to-amber-500 shadow-lg">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          {/* الشعار */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center">
              <span className="text-yellow-600 font-bold text-xl">⚡</span>
            </div>
            <div>
              <span className="text-white font-bold text-xl block">شعاع</span>
              <span className="text-yellow-100 text-sm block">
                نظام مراقبة الطاقة
              </span>
            </div>
          </div>

          {/* روابط القائمة - تظهر على الشاشات الكبيرة فقط */}
          <div className="hidden md:flex items-center space-x-6">
            {menuSections.map((section, index) => {
              const Icon = section.icon;
              return (
                <Link
                  key={index}
                  href={section.path}
                  className="flex items-center space-x-2 text-white hover:text-yellow-200 transition-colors duration-300 px-3 py-2 rounded-lg hover:bg-white/10"
                >
                  {Icon && <Icon size={20} />}
                  <span>{section.label}</span>
                </Link>
              );
            })}
          </div>

          {/* زر القائمة للموبايل */}
          <div className="md:hidden">
            <button
              onClick={toggleMenu}
              className="text-white p-2 focus:outline-none"
              aria-label="فتح القائمة"
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                {isOpen ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* القائمة المنسدلة للموبايل */}
        {isOpen && (
          <div className="md:hidden mt-4 bg-white shadow-xl rounded-lg border border-yellow-100 animate-in slide-in-from-top-4 duration-300">
            <div className="px-4 py-3">
              {menuSections.map((section, index) => {
                const Icon = section.icon;
                return (
                  <Link
                    key={index}
                    href={section.path}
                    onClick={closeMenu}
                    className="flex items-center space-x-3 px-4 py-3.5 text-gray-700 hover:bg-yellow-50 rounded-lg transition-colors border-b border-gray-100 last:border-b-0"
                  >
                    {Icon && <Icon size={22} className="text-yellow-600" />}
                    <span className="font-medium">{section.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
