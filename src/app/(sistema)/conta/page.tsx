"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// "Minha conta" agora fica em Ajustes.
export default function AccountPage() {
  const router = useRouter();
  useEffect(() => router.replace("/ajustes/"), [router]);
  return null;
}
