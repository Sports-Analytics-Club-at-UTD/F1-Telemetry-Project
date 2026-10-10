"use client";

import Link from "next/link";

/* ==================== Navbar ==================== */
export default function Navbar() {
  return (
    <nav className="bg-blue-600 text-white p-4 space-x-4">
      <Link href="/" className="hover:text-gray-900">
        Home
      </Link>
      <Link href="/about" className="hover:text-gray-900">
        About
      </Link>
    </nav>
  );
}
